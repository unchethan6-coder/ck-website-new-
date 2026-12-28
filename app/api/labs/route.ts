import { NextResponse } from "next/server";
import { isWaitlistConfigured, joinWaitlist } from "@/lib/labs/waitlist";

/** POST { email, locale?, source? } → adds the address to the CK Labs waitlist. */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Per-instance throttle against scripted sign-ups.
const hits = new Map<string, number[]>();
function throttled(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 10;
}

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export async function POST(request: Request) {
  const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (throttled(ip)) return json({ ok: false, error: "Too many attempts. Please wait a few minutes and try again." }, 429);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }
  // Honeypot: a field people never see. Bots that fill it get a quiet success.
  if (str(body.website, 200)) return json({ ok: true, duplicate: false });

  const email = str(body.email, 254)?.toLowerCase() ?? "";
  if (!EMAIL.test(email)) return json({ ok: false, error: "Enter a valid email address." }, 422);
  if (!isWaitlistConfigured()) return json({ ok: false, error: "The waitlist is unavailable right now. Please try again later." }, 503);

  try {
    const { duplicate } = await joinWaitlist({
      email,
      joinedAt: new Date().toISOString(),
      locale: str(body.locale, 8),
      country: (request.headers.get("x-vercel-ip-country") || "").toUpperCase() || null,
      source: str(body.source, 40),
    });
    return json({ ok: true, duplicate });
  } catch (error) {
    console.error("[labs] waitlist save failed", error);
    return json({ ok: false, error: "We couldn't save your email right now. Please try again." }, 502);
  }
}
