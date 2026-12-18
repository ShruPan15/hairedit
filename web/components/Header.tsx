"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { site } from "@/lib/site";
import { Icon } from "./Icons";

export function Header({ bagCount = 0, instagram = null, whatsapp = null }: { bagCount?: number; instagram?: string | null; whatsapp?: string | null }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="site-header">
      <div className="wrap header-row">
        <button className="icon-btn only-mobile" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}>
          <Icon name="menu" />
        </button>

        <Link href="/" className="brand" aria-label="Hair Edit — home">
          <Image src="/brand/logo-gold.png" alt="Hair Edit" width={1176} height={468} priority className="brand-img" />
        </Link>

        <nav className="main-nav only-desktop" aria-label="Main">
          {site.nav.map((n) => (
            <Link key={n.href} href={n.href}>{n.label}</Link>
          ))}
        </nav>

        <div className="header-actions">
          {instagram && (
            <a href={instagram} className="icon-btn only-desktop" aria-label="Hair Edit on Instagram" target="_blank" rel="noopener">
              <Icon name="instagram" />
            </a>
          )}
          <Link href="/bag" className="icon-btn" aria-label={`Bag, ${bagCount} item${bagCount === 1 ? "" : "s"}`}>
            <Icon name="bag" />
            {bagCount > 0 && <span className="header-badge" aria-hidden="true">{bagCount}</span>}
          </Link>
          <Link href="/account" className="icon-btn only-desktop" aria-label="Account">
            <Icon name="account" />
          </Link>
          <Link href="/book" className="btn btn-gold btn-sm only-desktop">Book now</Link>
        </div>
      </div>

      <div id="mobile-menu" className={`drawer ${open ? "is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Menu" hidden={!open}>
        <div className="drawer-top">
          <Image src="/brand/logo-light.png" alt="Hair Edit" width={1176} height={468} className="brand-img" />
          <button ref={closeRef} className="icon-btn" aria-label="Close menu" onClick={() => setOpen(false)}>
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label="Mobile">
          <ul className="drawer-list">
            {site.nav.map((n) => (
              <li key={n.href}><Link href={n.href} onClick={() => setOpen(false)}>{n.label}</Link></li>
            ))}
            <li><Link href="/contact" onClick={() => setOpen(false)}>Contact</Link></li>
            <li><Link href="/account" onClick={() => setOpen(false)}>Account</Link></li>
          </ul>
        </nav>
        <ul className="drawer-quick">
          <li>
            {/* Until the salon's WhatsApp number is saved in Admin, this opens the Contact page. */}
            <a href={whatsapp ?? "/contact"} {...(whatsapp ? { target: "_blank", rel: "noopener" } : {})} onClick={() => setOpen(false)}>
              <Icon name="whatsapp" size={20} /> WhatsApp us
            </a>
          </li>
          {instagram && (
            <li><a href={instagram} target="_blank" rel="noopener"><Icon name="instagram" size={20} /> Instagram</a></li>
          )}
        </ul>
        <Link href="/book" className="btn btn-gold btn-block" onClick={() => setOpen(false)}>Book now</Link>
      </div>
    </header>
  );
}
