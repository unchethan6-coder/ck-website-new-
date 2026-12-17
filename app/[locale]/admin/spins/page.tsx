import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { listEntries, stockReport } from "@/lib/spinwheel/server";
import { campaignState, PRIZES, SPIN_CAMPAIGN } from "@/lib/spinwheel/config";

/**
 * Christmas spin wheel entries and winners. Behind the same private admin
 * link as the leads (see middleware.ts). Prizes without a code are fulfilled
 * by hand: this page is the list of people to contact.
 */

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: "Spin wheel entries | CK PropFirm" }, robots: { index: false, follow: false } };

const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export default async function SpinAdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  let error: string | null = null;
  let entries: Awaited<ReturnType<typeof listEntries>> = [];
  let stock: Awaited<ReturnType<typeof stockReport>> = [];
  try {
    [entries, stock] = await Promise.all([listEntries(), stockReport()]);
  } catch (e) {
    console.error("[spinwheel] list failed", e);
    error = "Couldn't load entries from storage. Refresh to try again.";
  }
  const winners = entries.filter((e) => e.win);
  const spins = entries.reduce((n, e) => n + e.used, 0);
  const byPrize = Object.values(PRIZES).map((p) => ({ ...p, count: winners.filter((w) => w.win!.prize === p.id).length }));

  return (
    <div className="min-h-dvh bg-[#050816] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-xl font-bold">Christmas spin wheel</h1>
        <p className="mt-1 text-sm text-white/55">
          {SPIN_CAMPAIGN.opensAt.slice(0, 10)} to {SPIN_CAMPAIGN.closesAt.slice(0, 10)} (UTC) · currently {campaignState()} · times in UTC
        </p>
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm">{error}</p>}

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Entries" value={entries.length} />
          <Stat label="Spins" value={spins} />
          <Stat label="Winners" value={winners.length} />
          {byPrize.map((p) => (
            <Stat key={p.id} label={`${p.title}${p.code ? ` (${p.code})` : ""}`} value={p.count} />
          ))}
        </dl>

        <h2 className="mt-10 text-sm font-bold tracking-wide text-white/70 uppercase">Limited prizes</h2>
        <p className="mt-1 text-xs text-white/50">Units are released evenly across the campaign; one not yet released cannot be won.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {stock.map((s) => (
            <div key={s.prize} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm">
              <p className="font-semibold">{PRIZES[s.prize].title}</p>
              <p className="mt-1 text-white/65 tabular-nums">
                {s.awarded} won · {Math.max(s.released - s.awarded, 0)} available now · {s.stock - s.released} still to release · {s.stock} in total
              </p>
            </div>
          ))}
        </div>

        <h2 className="mt-10 text-sm font-bold tracking-wide text-[#F5C451] uppercase">Winners to contact</h2>
        <p className="mt-1 text-xs text-white/50">Prizes with no code need the team to set them up and email the winner.</p>
        <Table rows={winners} empty="No winners yet." />

        <h2 className="mt-10 text-sm font-bold tracking-wide text-white/70 uppercase">All entries</h2>
        <Table rows={entries} empty="No entries yet." />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <dt className="text-xs text-white/55">{label}</dt>
      <dd className="mt-1 text-2xl font-extrabold tabular-nums">{value}</dd>
    </div>
  );
}

function Table({ rows, empty }: { rows: Awaited<ReturnType<typeof listEntries>>; empty: string }) {
  if (!rows.length) return <p className="mt-3 rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-white/50">{empty}</p>;
  return (
    <div className="mt-3 overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-white/[0.04] text-xs text-white/55 uppercase">
          <tr>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Spins</th>
            <th className="px-4 py-3">Prize</th>
            <th className="px-4 py-3">Code</th>
            <th className="px-4 py-3">First spin</th>
            <th className="px-4 py-3">Last activity</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.email} className="border-t border-white/[0.06]">
              <td className="px-4 py-3"><a href={`mailto:${r.email}`} className="text-[#C9B5FF] hover:underline">{r.email}</a></td>
              <td className="px-4 py-3 tabular-nums">{r.used} / {SPIN_CAMPAIGN.maxSpins}</td>
              <td className="px-4 py-3">{r.win ? <span className="font-semibold text-[#F5C451]">{r.win.title}</span> : <span className="text-white/40">—</span>}</td>
              <td className="px-4 py-3 font-mono">{r.win?.code ?? (r.win ? "Contact winner" : "—")}</td>
              <td className="px-4 py-3 text-white/60">{fmt.format(new Date(r.firstAt))}</td>
              <td className="px-4 py-3 text-white/60">{fmt.format(new Date(r.updatedAt))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
