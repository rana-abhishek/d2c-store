import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kairi Lane",
  description: "Pickles, chutneys, spices and snacks. A demo store: nothing is really sold.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
