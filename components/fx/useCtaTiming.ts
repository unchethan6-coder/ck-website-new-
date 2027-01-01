"use client";

import { useEffect, useRef } from "react";
import { track } from "@/components/offers/track";
import { getCookieConsent } from "@/components/shared/CookieConsent";

/**
 * Times the homepage's main button: when it was first really visible (on
 * screen and not covered by a notice), and when it was clicked. A visit that
 * ends without a click is saved too, so the results can show a click rate.
 *
 * Time only counts while the tab is in front. Everything stays in memory and
 * nothing is sent unless the visitor has accepted all cookies. Results:
 * /en/admin/cta. The same events reach GA4 where a tag is installed.
 */
export function useCtaTiming(enabled: boolean) {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const el = ref.current;
    // Automated browsers would distort the numbers.
    if (!enabled || !el || navigator.webdriver) return;

    const id = crypto.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10);
    const device = window.matchMedia("(max-width: 767px)").matches ? "phone" : "desktop";

    // Count from the page load when this is the page they landed on,
    // otherwise (arrived from another page of the site) from now.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const landedHere = !!nav && new URL(nav.name).pathname === location.pathname && !window.__ckCtaTimed;
    const mountedAt = performance.now();
    let counted = landedHere && !document.hidden ? performance.now() : 0;
    let since: number | null = document.hidden ? null : performance.now();
    const elapsed = () => Math.round(counted + (since === null ? 0 : performance.now() - since));

    let seen: number | null = null;
    let clicked: number | null = null;
    let leaveSent = false;

    const allowed = () => getCookieConsent() === "all";
    const send = () => {
      const body = JSON.stringify({ id, device, seen, clicked, stayed: elapsed() });
      if (!navigator.sendBeacon?.("/api/cta", body)) {
        fetch("/api/cta", { method: "POST", body, keepalive: true }).catch(() => {});
      }
    };

    const look = () => {
      if (document.hidden) return;
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!top || !el.contains(top)) return;
      window.clearInterval(timer);
      seen = elapsed();
    };
    const timer = window.setInterval(look, 250);
    look();

    const onClick = () => {
      if (clicked !== null) return;
      clicked = elapsed();
      seen ??= clicked;
      if (!allowed()) return;
      send();
      track("hero_cta_view", { seconds_to_view: seen / 1000, device });
      track("hero_cta_click", { seconds_to_click: clicked / 1000, device });
    };
    // Leaving, or switching away: phones often never report the real close.
    const onLeave = () => {
      if (clicked !== null || leaveSent || !allowed()) return;
      leaveSent = true;
      send();
    };
    const onVisibility = () => {
      if (document.hidden) {
        onLeave();
        if (since !== null) counted += performance.now() - since;
        since = null;
      } else {
        since ??= performance.now();
      }
    };

    el.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onLeave);
    return () => {
      // React's development mode mounts twice in a row: ignore that first, instant unmount.
      if (performance.now() - mountedAt > 500) {
        window.__ckCtaTimed = true;
        onLeave();
      }
      window.clearInterval(timer);
      el.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [enabled]);

  return ref;
}

declare global {
  interface Window {
    __ckCtaTimed?: boolean;
  }
}
