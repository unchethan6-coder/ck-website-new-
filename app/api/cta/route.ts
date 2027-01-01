import { saveVisit, type Device } from "@/lib/cta/visits";

/** POST { id, device, seen, clicked, stayed } → saves one homepage button timing. Sent by useCtaTiming. */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_MS = 60 * 60_000;
const ms = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= MAX_MS ? Math.round(v) : null);

// Per-instance throttles: one visitor, and a daily ceiling on storage writes.
const hits = new Map<string, number[]>();
let today = "";
let writes = 0;
function throttled(ip: string, day: string) {
  if (day !== today) {
    today = day;
    writes = 0;
  }
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(ip, recent);
  return recent.length > 20 || ++writes > 500;
}

const done = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return done(403);
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (throttled(ip, day)) return done(429);

  let body: Record<string, unknown>;
  try {
    body = JSON.parse((await request.text()).slice(0, 500));
  } catch {
    return done(400);
  }
  const id = typeof body?.id === "string" && /^[a-z0-9]{6,12}$/.test(body.id) ? body.id : null;
  const device = body?.device === "phone" || body?.device === "desktop" ? (body.device as Device) : null;
  const stayed = ms(body?.stayed);
  if (!id || !device || stayed === null) return done(422);

  try {
    await saveVisit({ day, id, device, seen: ms(body.seen), clicked: ms(body.clicked), stayed });
    return done(204);
  } catch (error) {
    console.error("[cta] save failed", error);
    return done(502);
  }
}
