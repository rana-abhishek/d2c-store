import type { Metadata } from "next";
import { connection } from "next/server";
import { Hind, Tiro_Devanagari_Hindi } from "next/font/google";
import { AnalyticsProvider } from "@/components/analytics/analytics-provider";
import { DemoBanner } from "@/components/site/demo-banner";
import { SiteFooter } from "@/components/site/footer";
import { StoreChrome } from "@/components/site/store-chrome";
import { RouteHeader } from "@/components/site/route-header";
import { listNavCategories } from "@/server/catalog";
import "./globals.css";

const tiro = Tiro_Devanagari_Hindi({
  weight: "400",
  subsets: ["latin", "devanagari"],
  variable: "--font-tiro",
  display: "swap",
});
const hind = Hind({
  weight: ["400", "500", "600"],
  subsets: ["latin", "devanagari"],
  variable: "--font-hind",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kairi Lane",
  description: "Pickles, chutneys, spices and snacks.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // the shell lists the live categories, so it is rendered per request
  const categories = await listNavCategories();
  return (
    <html lang="en-IN" className={`${tiro.variable} ${hind.variable}`}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-pill focus:bg-saffron focus:px-5 focus:py-2 focus:font-semibold focus:text-plum"
        >
          Skip to content
        </a>
        <AnalyticsProvider />
        <DemoBanner />
        <StoreChrome>
          <RouteHeader categories={categories} />
        </StoreChrome>
        <main id="main" tabIndex={-1} className="min-h-[50dvh] focus:outline-none">
          {children}
        </main>
        <StoreChrome>
          <SiteFooter categories={categories} />
        </StoreChrome>
      </body>
    </html>
  );
}
