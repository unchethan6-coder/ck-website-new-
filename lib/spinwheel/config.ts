/**
 * The Christmas spin wheel (/{locale}/spinwheel).
 *
 * The page (public/spinwheel/index.html) draws the wheel and animates it; this
 * server decides every result, so nobody can choose their prize from the
 * browser. Edit prizes, odds and dates here.
 */

export const SPIN_CAMPAIGN = {
  /** Spins are accepted from opensAt up to (not including) closesAt, UTC. */
  opensAt: "2026-12-18T00:00:00Z",
  closesAt: "2027-01-01T00:00:00Z",
  /** Per email address and per IP address. A win ends the round for both. */
  maxSpins: 4,
  /** Where a code prize is used. */
  checkoutUrl: "https://my.ckpropfirm.com/challenges/new",
} as const;

export type PrizeId = "account" | "reset" | "off85" | "off90";

export interface Prize {
  id: PrizeId;
  title: string;
  icon: "gift" | "ticket" | "reset";
  /**
   * Chance per spin, in percent. Whatever is left over lands on "Try again".
   * These are business decisions: set them before the campaign opens.
   */
  chance: number;
  /**
   * A checkout code shown to the winner. null means the prize is fulfilled by
   * the CK team, who contact the winner by email (see the admin page).
   */
  code: string | null;
  /**
   * How many exist for the whole campaign; null means unlimited (a shared
   * code). Limited prizes are released evenly across the campaign, so unit 1
   * is winnable from the start, unit 2 from a third of the way through, and so
   * on: they cannot all go on the first day. A spin that draws a prize with no
   * unit available lands on "Try again" instead.
   */
  stock: number | null;
}

export const PRIZES: Record<PrizeId, Prize> = {
  account: { id: "account", title: "A free $5K challenge account", icon: "gift", chance: 0.5, code: null, stock: 3 },
  reset: { id: "reset", title: "A free reset on a $10K challenge account", icon: "reset", chance: 0.5, code: null, stock: 3 },
  off85: { id: "off85", title: "85% off a challenge", icon: "ticket", chance: 8, code: null, stock: null },
  off90: { id: "off90", title: "90% off a challenge", icon: "ticket", chance: 4, code: "NEW90", stock: null },
};

/**
 * The wheel's eight wedges clockwise from the pointer, as the page draws them
 * (campaign.sectors in public/spinwheel/index.html). The two must match.
 */
export const SECTORS: (PrizeId | null)[] = ["account", null, "off85", null, "reset", null, "off90", null];

/** Units of a limited prize released by `now` (see Prize.stock). */
export function releasedUnits(stock: number, now = Date.now()): number {
  const open = Date.parse(SPIN_CAMPAIGN.opensAt);
  const span = Date.parse(SPIN_CAMPAIGN.closesAt) - open;
  if (now < open) return process.env.SPIN_WHEEL_FORCE_OPEN === "1" ? stock : 0;
  return Math.min(stock, Math.floor(((now - open) / span) * stock) + 1);
}

export function campaignState(now = Date.now()): "upcoming" | "open" | "closed" {
  if (process.env.SPIN_WHEEL_FORCE_OPEN === "1") return "open";
  if (now < Date.parse(SPIN_CAMPAIGN.opensAt)) return "upcoming";
  if (now >= Date.parse(SPIN_CAMPAIGN.closesAt)) return "closed";
  return "open";
}
