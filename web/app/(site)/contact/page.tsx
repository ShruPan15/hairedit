import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, T } from "@/components/Todo";
import { ContactForm } from "./ContactForm";
import { getSettings } from "@/lib/settings";
import { salonChatLink } from "@/lib/whatsapp";
import { Icon } from "@/components/Icons";
import { TODO } from "@/lib/site";
import { inr } from "@/lib/money";

export const metadata: Metadata = { title: "Contact & FAQ", description: "Contact Hair Edit by WhatsApp or message, and answers to common questions." };

export default async function ContactPage() {
  const s = await getSettings();
  const wa = salonChatLink(s.whatsapp_number);
  const faqs: [string, React.ReactNode][] = [
    ["How do I book?", <>Use <Link href="/book">Book</Link>: choose a salon, service, artist and time. Your slot is held by the website, not by WhatsApp.</>],
    ["Do I need to pay a deposit?", <>Only for services priced {s.deposit_threshold_paise !== null ? <>over {inr(s.deposit_threshold_paise)}</> : <T v={TODO("deposit threshold")} />}. The deposit is {s.deposit_percent}% of the price, paid online when you book.</>],
    ["Can I cancel or move my booking?", <>Yes, free of charge up to {s.cancel_window_hours} hours before the start time, from <Link href="/account">your account</Link>. The deposit is refunded in full. After that the deposit is kept. See the <Link href="/policies/cancellation">cancellation policy</Link>.</>],
    ["Why do I need a consultation before straightening?", <>We test the treatment on a small strand first to check it suits your hair. It&rsquo;s free. See <Link href="/treatments">Treatments</Link>.</>],
    ["How do member discounts work?", <>Create a free account with your mobile number or email to get {s.member_discount_percent}% off products. If you&rsquo;ve had a completed visit in the last {s.recent_visit_days} days, you get {s.recent_visit_discount_percent}% instead. Discounts don&rsquo;t add together.</>],
    ["Do you ship across India?", s.shipping_fee_paise !== null ? <>Yes, for {inr(s.shipping_fee_paise)}{s.delivery_time_text ? `, usually ${s.delivery_time_text}` : ""}. You can also pick up from a salon for free.</> : <T v={TODO("Shipping fee and delivery time")} />],
    ["Can I return a product?", s.return_window_days !== null ? <>Unopened products within {s.return_window_days} days. See <Link href="/policies/returns">returns</Link>.</> : <T v={TODO("Return window")} />],
  ];
  return (
    <div className="wrap page">
      <PageHead eyebrow="Contact" title="Get in touch" lede="The quickest way to reach us is WhatsApp. Or send a message and we'll reply." />
      <div className="book-layout">
        <div className="stack">
          <ContactForm />
          <section id="faq" className="faq stack-sm" aria-labelledby="faq-h">
            <h2 id="faq-h" className="h2" style={{ fontSize: "2rem", marginTop: "var(--s4)" }}>Questions</h2>
            {faqs.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><div>{a}</div></details>
            ))}
          </section>
        </div>
        <aside id="whatsapp" className="summary" aria-label="WhatsApp and email">
          <h2>WhatsApp</h2>
          {wa ? (
            <a className="btn btn-gold btn-block" href={wa} target="_blank" rel="noopener"><Icon name="whatsapp" size={20} /> Contact us on WhatsApp</a>
          ) : <p><T v={TODO("WhatsApp business number")} /></p>}
          <p className="on-dark-muted">Email: {s.contact_email ? <a href={`mailto:${s.contact_email}`}>{s.contact_email}</a> : <T v={TODO("Contact email")} />}</p>
        </aside>
      </div>
    </div>
  );
}
