import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { listWaitlist } from "@/lib/labs/waitlist";

/** CK Labs waitlist. Behind the same private admin link as the leads (see middleware.ts). */

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: "CK Labs waitlist | CK PropFirm" }, robots: { index: false, follow: false } };

const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export default async function LabsAdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  let error: string | null = null;
  let entries: Awaited<ReturnType<typeof listWaitlist>> = [];
  try {
    entries = await listWaitlist();
  } catch (e) {
    console.error("[labs] list failed", e);
    error = "Couldn't load the waitlist from storage. Refresh to try again.";
  }
  const csv =
    "email,joined_at_utc,country,locale,source\n" +
    entries.map((e) => [e.email, e.joinedAt, e.country ?? "", e.locale ?? "", e.source ?? ""].join(",")).join("\n");

  return (
    <div className="min-h-dvh bg-[#050816] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">CK Labs waitlist</h1>
            <p className="mt-1 text-sm text-white/55">{entries.length} sign-ups · times in UTC</p>
          </div>
          {entries.length > 0 && (
            <a
              download="ck-labs-waitlist.csv"
              href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`}
              className="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/5"
            >
              Download CSV
            </a>
          )}
        </div>
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm">{error}</p>}
        {entries.length === 0 && !error ? (
          <p className="mt-8 text-white/55">No sign-ups yet.</p>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/[0.04] text-xs uppercase tracking-wide text-white/55">
                <tr>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Country</th>
                  <th className="px-4 py-3">Form</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {entries.map((e) => (
                  <tr key={e.email}>
                    <td className="px-4 py-3"><a className="hover:underline" href={`mailto:${e.email}`}>{e.email}</a></td>
                    <td className="px-4 py-3 whitespace-nowrap text-white/70">{fmt.format(new Date(e.joinedAt))}</td>
                    <td className="px-4 py-3 text-white/70">{e.country ?? "—"}</td>
                    <td className="px-4 py-3 text-white/70">{e.source ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
