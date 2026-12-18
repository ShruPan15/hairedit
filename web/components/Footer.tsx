import Link from "next/link";
import Image from "next/image";
import { site, orTodo } from "@/lib/site";
import { T } from "./Todo";
import { Icon } from "./Icons";
import { salonChatLink } from "@/lib/whatsapp";
import type { Settings } from "@/lib/settings";

export function Footer({ settings }: { settings: Settings }) {
  const wa = salonChatLink(settings.whatsapp_number);
  const socials = settings.social_links ?? [];
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Image src="/brand/logo-gold.png" alt="Hair Edit" width={1176} height={468} className="footer-logo" />
          <p className="on-dark-muted">A legacy of hair artistry spanning eighty years.<br />G/9 Nilkanth Gold, Vasna–Bhayli Main Road, Vadodara 390020</p>
          <a className="btn btn-outline-light btn-sm" href={wa ?? "/contact#whatsapp"} {...(wa ? { target: "_blank", rel: "noopener" } : {})}>
            <Icon name="whatsapp" size={20} /> Contact us on WhatsApp
          </a>
        </div>
        <div>
          <h2 className="footer-h">Visit</h2>
          <ul className="footer-list">
            {site.nav.map((n) => <li key={n.href}><Link href={n.href}>{n.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <h2 className="footer-h">Help</h2>
          <ul className="footer-list">
            <li><Link href="/contact#faq">FAQ</Link></li>
            <li><Link href="/policies/cancellation">Cancellation policy</Link></li>
            <li><Link href="/policies/returns">Returns</Link></li>
            <li><Link href="/policies/privacy">Privacy</Link></li>
            <li><Link href="/account">Your account</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="footer-h">Contact</h2>
          <ul className="footer-list">
            <li><a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a></li>
            <li>{site.hours}</li>
            <li>{settings.contact_email ? <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a> : <T v={orTodo(null, "Contact email")} />}</li>
            <li>{settings.whatsapp_number ? <span>WhatsApp {settings.whatsapp_number}</span> : <T v={orTodo(null, "WhatsApp number")} />}</li>
            {socials.length
              ? socials.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener">{s.label}</a></li>)
              : <li><a href={site.instagram.url} target="_blank" rel="noopener">Instagram</a></li>}
          </ul>
        </div>
      </div>
      <div className="wrap footer-base">
        <span>© {new Date().getFullYear()} Hair Edit</span>
        <span>Prices in INR, including taxes where applicable</span>
      </div>
    </footer>
  );
}
