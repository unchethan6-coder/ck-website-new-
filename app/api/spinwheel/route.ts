import { NextResponse } from "next/server";
import { campaignState, SPIN_CAMPAIGN } from "@/lib/spinwheel/config";
import { isSpinStoreConfigured, lookup, spin, type SpinStatus } from "@/lib/spinwheel/server";

/**
 * The spin wheel's game server.
 *   POST { action: "enter", email }  → the entry's spins left (and prize, if any)
 *   POST { action: "spin",  email }  → the wedge this spin lands on, chosen here
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Per-instance throttle against scripted hammering.
const hits = new Map<string, number[]>();
function throttled(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 30;
}

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

const BLOCKED: Record<NonNullable<SpinStatus["blocked"]>, string> = {
  won: "This entry has already won. One prize per person.",
  "ip-won": "A prize has already been won from this connection. One prize per person.",
  limit: `You have used all ${SPIN_CAMPAIGN.maxSpins} spins for this email address.`,
  "ip-limit": `All ${SPIN_CAMPAIGN.maxSpins} spins for this connection have been used.`,
};

function view(s: SpinStatus) {
  return {
    left: s.left,
    blocked: s.blocked,
    message: s.blocked && !s.win ? BLOCKED[s.blocked] : null,
    win: s.win
      ? { title: s.win.title, icon: s.win.icon, code: s.win.code, sector: s.win.sector, checkoutUrl: SPIN_CAMPAIGN.checkoutUrl }
      : null,
  };
}

export async function POST(request: Request) {
  // The client's address as Vercel's edge saw it. x-real-ip is set by Vercel itself,
  // so a visitor cannot pick a fresh address by sending their own header.
  const ip =
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  if (throttled(ip)) return json({ ok: false, error: "Too many attempts. Please wait a minute and try again." }, 429);

  const state = campaignState();
  if (state !== "open") {
    return json(
      {
        ok: false,
        error:
          state === "upcoming"
            ? "The Christmas giveaway opens on 18 December. Come back then to spin."
            : "The Christmas giveaway has ended. Thanks for playing!",
      },
      403
    );
  }
  if (!isSpinStoreConfigured()) return json({ ok: false, error: "The wheel is unavailable right now. Please try again later." }, 503);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
  if (!EMAIL.test(email)) return json({ ok: false, error: "Enter a valid email address." }, 422);

  try {
    if (body.action === "enter") return json({ ok: true, ...view(await lookup(email, ip)) });
    if (body.action === "spin") {
      const result = await spin(email, ip);
      if (!result.ok) return json({ ok: false, error: result.status.win ? BLOCKED.won : BLOCKED[result.status.blocked!], ...view(result.status) }, 409);
      return json({ ok: true, sector: result.sector, ...view(result.status) });
    }
    return json({ ok: false, error: "Invalid request." }, 400);
  } catch (error) {
    console.error("[spinwheel]", error);
    return json({ ok: false, error: "Something went wrong. Please try again." }, 502);
  }
}
