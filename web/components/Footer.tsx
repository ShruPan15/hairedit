import Link from "next/link";
import Image from "next/image";
import { site } from "@/lib/site";
import { T } from "./Todo";
import { Icon } from "./Icons";
import { clickToChat } from "@/lib/whatsapp";

export function Footer() {
  const wa = clickToChat.link("Hello Hair Edit, I have a question.");
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Image src="/brand/logo-light.png" alt="Hair Edit" width={1176} height={468} className="footer-logo" />
          <p className="on-dark-muted">Salon and hair products.</p>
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
          </ul>
        </div>
        <div>
          <h2 className="footer-h">Contact</h2>
          <ul className="footer-list">
            <li><T v={site.email} /></li>
            <li><T v={site.whatsappNumber} /></li>
            <li><T v={site.socials} /></li>
          </ul>
        </div>
      </div>
      <div className="wrap footer-base">
        <span>© {new Date().getFullYear()} Hair Edit</span>
        <span>Prices in INR</span>
      </div>
    </footer>
  );
}
