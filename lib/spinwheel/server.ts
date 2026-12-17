import "server-only";

import { createHash, randomInt } from "node:crypto";
import { get, list, put } from "@vercel/blob";
import { PRIZES, releasedUnits, SECTORS, SPIN_CAMPAIGN, type PrizeId } from "./config";

/**
 * Spin records, in the same private Vercel Blob store as the leads.
 *
 *   spins/email/<hash>.json  one per email: spins used, the prize if any
 *   spins/ip/<hash>.json     one per IP: spins used, whether it has won
 *
 * Writes are conditional on the version that was read (ETag), so two spins
 * fired at once cannot both count as the last one. IP addresses are stored
 * only as salted hashes.
 */

export interface SpinWin {
  prize: PrizeId;
  title: string;
  icon: string;
  code: string | null;
  sector: number;
  at: string;
}

export interface EmailRecord {
  email: string;
  used: number;
  win: SpinWin | null;
  spins: { at: string; sector: number }[];
  firstAt: string;
  updatedAt: string;
}

interface IpRecord {
  used: number;
  won: boolean;
}

const hash = (v: string) => createHash("sha256").update(v).digest("hex").slice(0, 40);
const emailPath = (email: string) => `spins/email/${hash(email)}.json`;
const ipPath = (ip: string) => `spins/ip/${hash(`${process.env.SPIN_IP_SALT ?? "ck-spinwheel"}:${ip}`)}.json`;

/* ── Storage: Vercel Blob, or memory when developing without a token ── */

// Shared through globalThis: in development each route is its own module instance.
const g = globalThis as typeof globalThis & { __ckSpinMemory?: Map<string, { data: string; etag: string }> };
const memory = (g.__ckSpinMemory ??= new Map());
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export function isSpinStoreConfigured(): boolean {
  return useBlob() || process.env.NODE_ENV !== "production";
}

class Conflict extends Error {}

async function read<T>(path: string): Promise<{ value: T; etag: string } | null> {
  if (!useBlob()) {
    const hit = memory.get(path);
    return hit ? { value: JSON.parse(hit.data), etag: hit.etag } : null;
  }
  try {
    const res = await get(path, { access: "private", useCache: false });
    if (!res || res.statusCode !== 200) return null;
    return { value: JSON.parse(await new Response(res.stream).text()), etag: res.blob.etag };
  } catch {
    return null;
  }
}

async function write(path: string, value: unknown, etag: string | null): Promise<void> {
  const data = JSON.stringify(value);
  if (!useBlob()) {
    const hit = memory.get(path);
    if ((hit?.etag ?? null) !== etag) throw new Conflict();
    memory.set(path, { data, etag: String(Date.now() + Math.random()) });
    return;
  }
  try {
    await put(path, data, {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
    });
  } catch (error) {
    // Someone else wrote first (precondition failed / already exists): retry from a fresh read.
    if (/precondition|already exists|exist/i.test(String((error as Error)?.message ?? error))) throw new Conflict();
    throw error;
  }
}

/* ── Limited stock: spins/stock/<prize>.json counts the units awarded ── */

interface StockRecord {
  awarded: number;
}
const stockPath = (prize: PrizeId) => `spins/stock/${prize}.json`;

/** Claims one unit if one has been released and not yet won. Conditional write, so no unit is given twice. */
async function claimUnit(prize: PrizeId): Promise<boolean> {
  const stock = PRIZES[prize].stock;
  if (stock === null) return true;
  for (let attempt = 0; attempt < 5; attempt++) {
    const cur = await read<StockRecord>(stockPath(prize));
    const awarded = cur?.value.awarded ?? 0;
    if (awarded >= releasedUnits(stock)) return false;
    try {
      await write(stockPath(prize), { awarded: awarded + 1 }, cur?.etag ?? null);
      return true;
    } catch (error) {
      if (!(error instanceof Conflict)) throw error;
    }
  }
  return false;
}

/** Gives a claimed unit back, when the spin that claimed it could not be saved. */
async function releaseUnit(prize: PrizeId): Promise<void> {
  if (PRIZES[prize].stock === null) return;
  for (let attempt = 0; attempt < 5; attempt++) {
    const cur = await read<StockRecord>(stockPath(prize));
    if (!cur || cur.value.awarded <= 0) return;
    try {
      await write(stockPath(prize), { awarded: cur.value.awarded - 1 }, cur.etag);
      return;
    } catch (error) {
      if (!(error instanceof Conflict)) throw error;
    }
  }
}

/** Awarded and released units of each limited prize, for the admin page. */
export async function stockReport(): Promise<{ prize: PrizeId; stock: number; released: number; awarded: number }[]> {
  const limited = Object.values(PRIZES).filter((p) => p.stock !== null);
  return Promise.all(
    limited.map(async (p) => ({
      prize: p.id,
      stock: p.stock!,
      released: releasedUnits(p.stock!),
      awarded: (await read<StockRecord>(stockPath(p.id)))?.value.awarded ?? 0,
    }))
  );
}

function blankSector(): number {
  const blanks = SECTORS.flatMap((p, i) => (p === null ? [i] : []));
  return blanks[randomInt(0, blanks.length)];
}

/* ── Rules ── */

export type SpinError = "limit" | "ip-limit" | "won" | "ip-won";

export interface SpinStatus {
  left: number;
  win: SpinWin | null;
  blocked: SpinError | null;
}

function status(e: EmailRecord | null, ip: IpRecord | null): SpinStatus {
  const win = e?.win ?? null;
  const emailLeft = SPIN_CAMPAIGN.maxSpins - (e?.used ?? 0);
  const ipLeft = SPIN_CAMPAIGN.maxSpins - (ip?.used ?? 0);
  if (win) return { left: 0, win, blocked: "won" };
  if (ip?.won) return { left: 0, win: null, blocked: "ip-won" };
  if (emailLeft <= 0) return { left: 0, win: null, blocked: "limit" };
  if (ipLeft <= 0) return { left: 0, win: null, blocked: "ip-limit" };
  return { left: Math.min(emailLeft, ipLeft), win: null, blocked: null };
}

export async function lookup(email: string, ip: string): Promise<SpinStatus> {
  const [e, i] = await Promise.all([read<EmailRecord>(emailPath(email)), read<IpRecord>(ipPath(ip))]);
  return status(e?.value ?? null, i?.value ?? null);
}

/** One draw: a prize by its chance, else a "Try again" wedge. Uses a CSPRNG. */
function draw(): { sector: number; prize: PrizeId | null } {
  const roll = randomInt(0, 1_000_000) / 10_000; // 0–99.9999, in percent
  let edge = 0;
  for (const prize of Object.values(PRIZES)) {
    edge += prize.chance;
    if (roll < edge) {
      const options = SECTORS.flatMap((p, i) => (p === prize.id ? [i] : []));
      return { sector: options[randomInt(0, options.length)], prize: prize.id };
    }
  }
  return { sector: blankSector(), prize: null };
}

export async function spin(
  email: string,
  ip: string
): Promise<{ ok: true; sector: number; status: SpinStatus } | { ok: false; status: SpinStatus }> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const [eRead, iRead] = await Promise.all([read<EmailRecord>(emailPath(email)), read<IpRecord>(ipPath(ip))]);
    const before = status(eRead?.value ?? null, iRead?.value ?? null);
    if (before.blocked) return { ok: false, status: before };

    const now = new Date().toISOString();
    const outcome = draw();
    // A limited prize needs a released, unclaimed unit; without one the spin is a "Try again".
    let claimed: PrizeId | null = null;
    if (outcome.prize && PRIZES[outcome.prize].stock !== null) {
      if (await claimUnit(outcome.prize)) claimed = outcome.prize;
      else {
        outcome.prize = null;
        outcome.sector = blankSector();
      }
    }
    const prize = outcome.prize ? PRIZES[outcome.prize] : null;
    const win: SpinWin | null = prize
      ? { prize: prize.id, title: prize.title, icon: prize.icon, code: prize.code, sector: outcome.sector, at: now }
      : null;

    const prev = eRead?.value;
    const nextEmail: EmailRecord = {
      email,
      used: (prev?.used ?? 0) + 1,
      win,
      spins: [...(prev?.spins ?? []), { at: now, sector: outcome.sector }],
      firstAt: prev?.firstAt ?? now,
      updatedAt: now,
    };

    try {
      // The email record is the authority: it is written first, conditionally.
      await write(emailPath(email), nextEmail, eRead?.etag ?? null);
    } catch (error) {
      // The spin was not saved, so a unit it claimed goes back into stock.
      if (claimed) await releaseUnit(claimed);
      if (error instanceof Conflict) continue;
      throw error;
    }

    // Then the IP record, retried on its own; a lost race here can only undercount by one.
    let ipAfter: IpRecord = { used: (iRead?.value.used ?? 0) + 1, won: Boolean(iRead?.value.won || win) };
    for (let j = 0; j < 4; j++) {
      const cur = await read<IpRecord>(ipPath(ip));
      ipAfter = { used: (cur?.value.used ?? 0) + 1, won: Boolean(cur?.value.won || win) };
      try {
        await write(ipPath(ip), ipAfter, cur?.etag ?? null);
        break;
      } catch (error) {
        if (!(error instanceof Conflict)) throw error;
      }
    }

    // A win ends the round, so a spin that wins reports the prize, not "no spins left".
    const after = status(nextEmail, win ? { used: ipAfter.used, won: false } : ipAfter);
    return { ok: true, sector: outcome.sector, status: after };
  }
  throw new Error("Too much contention on this entry");
}

/** Every entry, newest first. Server-only: for the admin page. */
export async function listEntries(): Promise<EmailRecord[]> {
  if (!useBlob()) return [...memory.entries()].filter(([k]) => k.startsWith("spins/email/")).map(([, v]) => JSON.parse(v.data));
  const paths: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: "spins/email/", cursor, limit: 1000 });
    paths.push(...page.blobs.map((b) => b.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const out: EmailRecord[] = [];
  for (let i = 0; i < paths.length; i += 20) {
    const batch = await Promise.all(paths.slice(i, i + 20).map((p) => read<EmailRecord>(p)));
    for (const r of batch) if (r) out.push(r.value);
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
