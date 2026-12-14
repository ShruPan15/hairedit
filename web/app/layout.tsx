import type { Metadata, Viewport } from "next";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/jost/latin-400.css";
import "@fontsource/jost/latin-500.css";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MobileBar } from "@/components/MobileBar";


export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Hair Edit — Salon & hair products", template: "%s · Hair Edit" },
  description: "Book cuts, colour and treatments at Hair Edit, and shop professional hair care with shipping in India or pickup in salon.",
  openGraph: { type: "website", siteName: "Hair Edit", locale: "en_IN" },
};

export const viewport: Viewport = { themeColor: "#14281F", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // LocalBusiness data: only facts we have. Address, phone and hours are added once supplied.
  const ld = { "@context": "https://schema.org", "@type": "HairSalon", name: "Hair Edit", currenciesAccepted: "INR" };
  return (
    <html lang="en-IN">
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <MobileBar />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      </body>
    </html>
  );
}
