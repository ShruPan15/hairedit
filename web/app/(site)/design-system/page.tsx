import type { Metadata } from "next";
import Image from "next/image";
import { Icon, iconNames } from "@/components/Icons";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const colours = [
  { name: "Dark green", hex: "#14281F", use: "Header, footer, primary surfaces, body text", fg: "#F6F1E4", note: "Ivory on green 13.8:1" },
  { name: "Olive", hex: "#6B7440", use: "Secondary surfaces, large text only", fg: "#F6F1E4", note: "4.4:1 — large text only" },
  { name: "Olive deep", hex: "#545B30", use: "Olive for small text, offer strip", fg: "#F6F1E4", note: "6.4:1 on ivory" },
  { name: "Ivory", hex: "#F6F1E4", use: "Page background", fg: "#14281F", note: "Green on ivory 13.8:1" },
  { name: "Gold", hex: "#B8944F", use: "Accents, rules, buttons; text only on green", fg: "#14281F", note: "2.5:1 on ivory — never text" },
  { name: "Gold deep", hex: "#7A5F2C", use: "Gold-toned text on ivory", fg: "#F6F1E4", note: "5.3:1 on ivory" },
  { name: "Tan", hex: "#C4A178", use: "Cards, dividers", fg: "#14281F", note: "2.1:1 on ivory — never text" },
  { name: "Muted", hex: "#4A5249", use: "Secondary text", fg: "#F6F1E4", note: "7.2:1 on ivory" },
];

export default function DesignSystem() {
  return (
    <div className="wrap ds">
      <header className="section-head" style={{ paddingTop: "var(--s5)" }}>
        <p className="eyebrow">For review</p>
        <h1 className="h2">Hair Edit — design system</h1>
      </header>

      <section className="ds-block" aria-labelledby="ds-logo">
        <h2 id="ds-logo" className="h3">Logo</h2>
        <p className="muted">Taken from your file without redrawing. The source is 211 × 211 px, so it looks soft when large — please send a vector (SVG/PDF) or high-resolution PNG.</p>
        <div className="ds-logos">
          <div className="ds-tile" style={{ background: "var(--green)" }}><Image src="/brand/logo-light.png" alt="Logo, light version" width={1176} height={468} style={{ height: 64, width: "auto" }} /><span className="on-dark-muted">Light — on dark</span></div>
          <div className="ds-tile" style={{ background: "var(--ivory)", border: "1px solid var(--tan)" }}><Image src="/brand/logo-dark.png" alt="Logo, dark version" width={1176} height={468} style={{ height: 64, width: "auto" }} /><span className="muted">Dark — on ivory</span></div>
          <div className="ds-tile" style={{ background: "var(--paper)", border: "1px solid var(--tan)" }}><Image src="/brand/icon-512.png" alt="Favicon" width={64} height={64} /><span className="muted">Favicon / app icon</span></div>
          <div className="ds-tile" style={{ background: "var(--paper)", border: "1px solid var(--tan)" }}><Image src="/opengraph-image.png" alt="Social share preview" width={1200} height={630} style={{ width: 220, height: "auto" }} /><span className="muted">Social share 1200 × 630</span></div>
        </div>
      </section>

      <section className="ds-block" aria-labelledby="ds-col">
        <h2 id="ds-col" className="h3">Colour</h2>
        <ul className="ds-swatches">
          {colours.map((c) => (
            <li key={c.hex}>
              <div className="ds-swatch" style={{ background: c.hex, color: c.fg }}>Aa</div>
              <p><strong>{c.name}</strong> {c.hex}</p>
              <p className="muted">{c.use}</p>
              <p className="muted">{c.note}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="ds-block" aria-labelledby="ds-type">
        <h2 id="ds-type" className="h3">Type</h2>
        <p className="display">Display — <em>Cormorant</em></p>
        <p className="h2">Heading 2 — Cormorant Garamond</p>
        <p className="h3">Heading 3 — Cormorant Garamond 500</p>
        <p className="eyebrow">(Eyebrow label — Jost, tracked caps)</p>
        <p>Body — Jost 16px / 1.6. Calm, clear sentences in a clean sans-serif, never smaller than 16px for reading text.</p>
      </section>

      <section className="ds-block" aria-labelledby="ds-btn">
        <h2 id="ds-btn" className="h3">Buttons (44px minimum touch target)</h2>
        <div className="btn-row">
          <button className="btn btn-gold">Book now</button>
          <button className="btn btn-dark">Shop products</button>
          <button className="btn btn-outline">Directions</button>
          <a className="link-arrow" href="#ds-btn">Text link <Icon name="arrow" size={18} /></a>
        </div>
        <div className="btn-row" style={{ background: "var(--green)", padding: "var(--s3)", marginTop: "var(--s2)" }}>
          <button className="btn btn-gold">Primary on dark</button>
          <button className="btn btn-outline-light">Secondary on dark</button>
        </div>
      </section>

      <section className="ds-block" aria-labelledby="ds-icons">
        <h2 id="ds-icons" className="h3">Icons — thin line, 1.25 stroke</h2>
        <ul className="ds-icons">
          {iconNames.map((n) => <li key={n}><Icon name={n} size={32} /><span className="muted">{n}</span></li>)}
        </ul>
      </section>

      <section className="ds-block" aria-labelledby="ds-states">
        <h2 id="ds-states" className="h3">States</h2>
        <div className="ds-states">
          <div className="empty-state"><p className="h3">Nothing here yet</p><p className="muted">Empty state</p></div>
          <div className="empty-state" aria-busy="true"><div className="ds-skeleton" /><div className="ds-skeleton" style={{ width: "60%" }} /><p className="muted">Loading state</p></div>
          <div className="ds-error" role="alert"><strong>That time was just taken.</strong> Please choose another slot.<p className="muted">Error state</p></div>
          <div className="empty-state"><span className="todo">[Missing owner data]</span><p className="muted">Placeholder for anything not yet supplied</p></div>
        </div>
      </section>

      <section className="ds-block" aria-labelledby="ds-motion">
        <h2 id="ds-motion" className="h3">Motion & imagery</h2>
        <p className="muted">Soft fades only (1.2s hero, 0.3s hovers), switched off for reduced-motion users. No pop-ups, no autoplay sound. Photos: large, warm, quiet light; arch-topped frames echo the salon mirrors. Generated images are used only for hero and mood — never in the gallery, results or products.</p>
      </section>
    </div>
  );
}
