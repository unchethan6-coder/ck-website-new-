import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { LabsPage, type TopPayout } from "@/components/labs/LabsPage";
import { getPayouts } from "@/lib/cms";
import { SITE_URL } from "@/lib/seo";
import SNAPSHOT from "@/lib/labs/topPayouts.json";

// Payouts come from the CMS, refreshed like the payouts page.
export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: "CK Labs: Experimental Challenges, Coming Soon | CK PropFirm" },
  description:
    "CK Labs is where CK PropFirm tests new challenge models in limited drops. Join the waitlist to hear first when the first experiment opens.",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "CK Labs: Experimental Challenges, Coming Soon",
    description: "New challenge models, tested in limited drops. Join the waitlist for first access.",
    images: ["/og-image.jpg"],
  },
};

const amountOf = (v: string | null) => {
  const n = Number((v ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

/**
 * The largest published payouts, highest first: only real records, none made up.
 * Read live from the CMS when this deployment can reach it; otherwise from
 * lib/labs/topPayouts.json, a snapshot of the CMS records published on
 * ckpropfirm.com/en/payouts (refresh it when bigger payouts are published).
 */
async function topPayouts(limit = 16): Promise<TopPayout[]> {
  const live = await livePayouts(limit);
  return live.length >= 3 ? live : (SNAPSHOT as TopPayout[]).slice(0, limit);
}

async function livePayouts(limit: number): Promise<TopPayout[]> {
  try {
    const all = await getPayouts();
    return all
      // Only payouts with a published certificate image.
      .filter((p) => p.publicDisplay !== false && Boolean(p.image?.url) && amountOf(p.amount) > 0)
      .sort((a, b) => amountOf(b.amount) - amountOf(a.amount))
      .slice(0, limit)
      .map((p) => ({
        id: p.id,
        name: (p.title || "CK trader").trim(),
        amount: amountOf(p.amount),
        currency: p.currency || "USD",
        countryCode: p.countryCode ?? null,
        countryName: p.countryName ?? null,
      }));
  } catch (error) {
    console.error("[labs] payouts unavailable", error);
    return [];
  }
}

export default async function Labs({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LabsPage payouts={await topPayouts()} />;
}
