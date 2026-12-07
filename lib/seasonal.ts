/**
 * Christmas theme for the homepage: the Santa-hat raccoon, snow, lights and
 * "Christmas gift" wording. It switches itself off at `until`; the homepage
 * re-renders every five minutes, so no deploy is needed. Move `until` to
 * extend it, or set it to a past date to end it early.
 *
 * Prices and the discount code are not touched: the theme only re-dresses
 * the offer that is already running.
 */

const CHRISTMAS = {
  until: "2027-01-01T00:00:00Z",
};

export function isChristmas(now: number = Date.now()): boolean {
  return now < Date.parse(CHRISTMAS.until);
}

export const CHRISTMAS_MASCOT = {
  src: "/images/seasonal/santa-raccoon.webp",
  width: 1254,
  height: 1254,
  alt: "CK raccoon in a Santa hat holding the glowing CK emblem",
};
