import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { LabsPage } from "@/components/labs/LabsPage";
import { SITE_URL } from "@/lib/seo";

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

export default async function Labs({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LabsPage />;
}
