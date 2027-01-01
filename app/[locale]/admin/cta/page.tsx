import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { listVisits, type CtaVisit } from "@/lib/cta/visits";

/** How long visitors take to click the homepage's main button. Behind the same private admin link as the leads (see middleware.ts). */

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: "Start Challenge timing | CK PropFirm" }, robots: { index: false, follow: false } };

const DAYS = 30;
const median = (values: number[]) => {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const seconds = (v: number | null) => (v === null ? "—" : `${(v / 1000).toFixed(1)}s`);
const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "—");

const BUCKETS: [string, number, number][] = [
  ["Under 5s", 0, 5_000],
  ["5 to 10s", 5_000, 10_000],
  ["10 to 30s", 10_000, 30_000],
  ["30 to 60s", 30_000, 60_000],
  ["Over 60s", 60_000, Infinity],
];

function summarise(visits: CtaVisit[]) {
  const clicks = visits.flatMap((v) => (v.clicked === null ? [] : [v.clicked]));
  return {
    visits: visits.length,
    saw: visits.filter((v) => v.seen !== null).length,
    clicks,
    toSee: median(visits.flatMap((v) => (v.seen === null ? [] : [v.seen]))),
    toClick: median(clicks),
    leftAfter: median(visits.filter((v) => v.clicked === null).map((v) => v.stayed)),
  };
}

export default async function CtaAdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  let error: string | null = null;
  let visits: CtaVisit[] = [];
  try {
    visits = await listVisits(new Date(Date.now() - (DAYS - 1) * 86_400_000).toISOString().slice(0, 10));
  } catch (e) {
    console.error("[cta] list failed", e);
    error = "Couldn't load the timings from storage. Refresh to try again.";
  }
  const columns = [
    { name: "Everyone", ...summarise(visits) },
    { name: "Phone", ...summarise(visits.filter((v) => v.device === "phone")) },
    { name: "Desktop", ...summarise(visits.filter((v) => v.device === "desktop")) },
  ];
  type Column = (typeof columns)[number];
  const rows: [string, (c: Column) => React.ReactNode][] = [
    ["Visits", (c) => c.visits],
    ["Saw the button", (c) => `${c.saw} (${percent(c.saw, c.visits)})`],
    ["Clicked it", (c) => `${c.clicks.length} (${percent(c.clicks.length, c.visits)})`],
    ["Typical time until it was visible", (c) => seconds(c.toSee)],
    ["Typical time to click", (c) => seconds(c.toClick)],
    ["Left without clicking, typically after", (c) => seconds(c.leftAfter)],
  ];

  return (
    <div className="min-h-dvh bg-[#050816] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-xl font-bold">&ldquo;Start Challenge&rdquo; timing</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-white/60">
          The main button at the top of the homepage, last {DAYS} days. Only visitors who accepted all cookies are
          counted. Time counts while the tab is in front, and &ldquo;typical&rdquo; is the middle value (median).
        </p>
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm">{error}</p>}
        {!error && visits.length === 0 && <p className="mt-8 text-white/60">No visits recorded yet.</p>}
        {visits.length > 0 && (
          <>
            <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-white/[0.04] text-xs text-white/60">
                  <tr>
                    <th className="px-4 py-3"><span className="sr-only">Measure</span></th>
                    {columns.map((c) => <th key={c.name} scope="col" className="px-4 py-3">{c.name}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {rows.map(([label, value]) => (
                    <tr key={label}>
                      <th scope="row" className="px-4 py-3 font-normal text-white/70">{label}</th>
                      {columns.map((c) => <td key={c.name} className="px-4 py-3 font-semibold tabular-nums">{value(c)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h2 className="mt-10 text-sm font-bold">How quickly people click</h2>
            <dl className="mt-3 space-y-2">
              {BUCKETS.map(([label, from, to]) => {
                const all = columns[0].clicks;
                const count = all.filter((c) => c >= from && c < to).length;
                return (
                  <div key={label} className="grid grid-cols-[80px_1fr_84px] items-center gap-3 text-sm">
                    <dt className="text-white/70">{label}</dt>
                    <dd className="h-3 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden>
                      <span className="block h-full rounded-full bg-[#894CEF]" style={{ width: all.length ? `${(count / all.length) * 100}%` : 0 }} />
                    </dd>
                    <dd className="text-right tabular-nums">{count} ({percent(count, all.length)})</dd>
                  </div>
                );
              })}
            </dl>
            {visits.length < 100 && (
              <p className="mt-8 text-sm text-white/60">Fewer than 100 visits so far, so treat these numbers as an early hint.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
