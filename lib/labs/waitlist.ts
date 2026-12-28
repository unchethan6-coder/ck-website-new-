import "server-only";

import { createHash } from "node:crypto";
import { get, list, put } from "@vercel/blob";

/**
 * CK Labs waitlist, in the same private Vercel Blob store as the leads:
 * one file per address, labs-waitlist/<hash>.json. Written with
 * allowOverwrite:false, so a repeat sign-up keeps the original entry.
 * Without a token (local development) entries live in memory.
 */

export interface WaitlistEntry {
  email: string;
  joinedAt: string;
  locale: string | null;
  country: string | null;
  source: string | null;
}

const path = (email: string) => `labs-waitlist/${createHash("sha256").update(email).digest("hex").slice(0, 40)}.json`;

const g = globalThis as typeof globalThis & { __ckLabsMemory?: Map<string, WaitlistEntry> };
const memory = (g.__ckLabsMemory ??= new Map());
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export function isWaitlistConfigured(): boolean {
  return useBlob() || process.env.NODE_ENV !== "production";
}

/** Adds the address; `duplicate` is true when it was already on the list. */
export async function joinWaitlist(entry: WaitlistEntry): Promise<{ duplicate: boolean }> {
  const key = path(entry.email);
  if (!useBlob()) {
    if (memory.has(key)) return { duplicate: true };
    memory.set(key, entry);
    return { duplicate: false };
  }
  try {
    await put(key, JSON.stringify(entry), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    return { duplicate: false };
  } catch (error) {
    if (/already exists|exist/i.test(String((error as Error)?.message ?? error))) return { duplicate: true };
    throw error;
  }
}

/** Every entry, newest first. Server-only: for the admin page. */
export async function listWaitlist(): Promise<WaitlistEntry[]> {
  if (!useBlob()) return [...memory.values()].sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
  const paths: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: "labs-waitlist/", cursor, limit: 1000 });
    paths.push(...page.blobs.map((b) => b.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const out: WaitlistEntry[] = [];
  for (let i = 0; i < paths.length; i += 20) {
    const batch = await Promise.all(
      paths.slice(i, i + 20).map(async (p) => {
        try {
          const res = await get(p, { access: "private", useCache: false });
          if (!res || res.statusCode !== 200) return null;
          return JSON.parse(await new Response(res.stream).text()) as WaitlistEntry;
        } catch {
          return null;
        }
      })
    );
    for (const e of batch) if (e) out.push(e);
  }
  return out.sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
}
