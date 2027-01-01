import "server-only";

import { list, put } from "@vercel/blob";

/**
 * Homepage button timings, in the same private Vercel Blob store as the leads.
 * Each record's numbers are in its file name, so the results page only has to
 * list names, never open files:
 *
 *   cta-visits/<day>/<id>_<device>_<seen>_<clicked>_<stayed>.json   (ms, x = none)
 *
 * No personal data: the id is random per page view and never stored in the
 * browser. Without a token (local development) records live in memory.
 *
 * Every record is one Blob write, which Vercel meters. That suits staging;
 * on a busy site use the GA4 events instead (see useCtaTiming).
 */

export type Device = "phone" | "desktop";
export interface CtaVisit {
  day: string;
  id: string;
  device: Device;
  seen: number | null;
  clicked: number | null;
  stayed: number;
}

const PREFIX = "cta-visits/";
const g = globalThis as typeof globalThis & { __ckCtaMemory?: Set<string> };
const memory = (g.__ckCtaMemory ??= new Set());
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export async function saveVisit(v: CtaVisit): Promise<void> {
  const n = (x: number | null) => (x === null ? "x" : String(x));
  const path = `${PREFIX}${v.day}/${v.id}_${v.device}_${n(v.seen)}_${n(v.clicked)}_${v.stayed}.json`;
  if (!useBlob()) {
    if (process.env.NODE_ENV !== "production") memory.add(path);
    return;
  }
  await put(path, "{}", { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true });
}

function parse(path: string): CtaVisit | null {
  const m = path.match(/^cta-visits\/(\d{4}-\d{2}-\d{2})\/([a-z0-9]+)_(phone|desktop)_(\d+|x)_(\d+|x)_(\d+)\.json$/);
  if (!m) return null;
  const n = (s: string) => (s === "x" ? null : Number(s));
  return { day: m[1], id: m[2], device: m[3] as Device, seen: n(m[4]), clicked: n(m[5]), stayed: Number(m[6]) };
}

/** One entry per page view since `from` (YYYY-MM-DD). Server-only: for the admin page. */
export async function listVisits(from: string): Promise<CtaVisit[]> {
  const paths: string[] = [];
  if (!useBlob()) paths.push(...memory);
  else {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
      paths.push(...page.blobs.map((b) => b.pathname));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
  // Someone who switched away and came back to click has two records: keep the click.
  const byId = new Map<string, CtaVisit>();
  for (const p of paths) {
    const v = parse(p);
    if (!v || v.day < from) continue;
    const old = byId.get(v.id);
    if (!old || (old.clicked === null && v.clicked !== null)) byId.set(v.id, v);
  }
  return [...byId.values()];
}
