import { site } from "@/lib/site";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { salonChatLink } from "@/lib/whatsapp";
import { getSettings } from "@/lib/settings";
import { salons as getSalons } from "@/lib/catalog";
import { bagCount } from "@/lib/bag";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  const salonList = await getSalons();
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  // LocalBusiness data: only facts entered in Admin. Nothing is filled in by guesswork.
  const ld = salonList.length
    ? salonList.map((s) => ({
        "@context": "https://schema.org", "@type": "HairSalon", name: `Hair Edit — ${s.name}`, currenciesAccepted: "INR",
        ...(s.address ? { address: s.address } : {}), ...(s.phone ? { telephone: s.phone } : {}), ...(s.map_url ? { hasMap: s.map_url } : {}),
        openingHoursSpecification: s.hours.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: days[h.weekday], opens: h.opens, closes: h.closes })),
      }))
    : { "@context": "https://schema.org", "@type": "HairSalon", name: "Hair Edit", currenciesAccepted: "INR", telephone: site.phone, openingHours: "Mo-Su 10:00-22:00" };
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <Header bagCount={await bagCount()} instagram={(settings.social_links ?? []).find((l) => /instagram/i.test(l.label + l.url))?.url ?? site.instagram.url} whatsapp={salonChatLink(settings.whatsapp_number)} />
      <main id="main">{children}</main>
      <Footer settings={settings} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
