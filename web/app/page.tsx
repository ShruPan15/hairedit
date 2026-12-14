import Link from "next/link";
import { site, popularServices, salons } from "@/lib/site";
import { Icon } from "@/components/Icons";
import { T } from "@/components/Todo";

export default function Home() {
  return (
    <>
      {/* Offer strip */}
      <div className="offer-strip" role="note" aria-label="Current offer">
        <div className="wrap"><T v={site.offer} /></div>
      </div>

      {/* Hero */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={site.images.hero} alt="A woman with long, glossy dark brown hair with soft caramel tones, in a calm salon" fetchPriority="high" />
        </div>
        <div className="hero-copy">
          <p className="eyebrow eyebrow-on-dark">Salon · Hair care</p>
          <h1 id="hero-title" className="display">Your hair,<br /><em>thoughtfully</em> edited.</h1>
          <p className="lede">Cuts, colour and treatments in a calm space — and the professional products we use, ready to take home.</p>
          <div className="btn-row">
            <Link href="/book" className="btn btn-gold">Book now</Link>
            <Link href="/shop" className="btn btn-ghost-light">Shop products <Icon name="arrow" size={18} /></Link>
          </div>
        </div>
      </section>

      {/* Current offers */}
      <section className="section wrap" aria-labelledby="offers-title">
        <div className="section-head">
          <p className="eyebrow">(Offers — 01)</p>
          <h2 id="offers-title" className="h2">Current offers</h2>
        </div>
        <div className="offer-card">
          <div>
            <p className="offer-text"><T v={site.offer} /></p>
            <p className="muted small">Offers are set by the salon in Admin and end automatically on their end date.</p>
          </div>
          <Link href="/shop" className="btn btn-dark">See offer</Link>
        </div>
      </section>

      {/* Popular services */}
      <section className="section wrap" aria-labelledby="services-title">
        <div className="section-head row-between">
          <div>
            <p className="eyebrow">(Services — 02)</p>
            <h2 id="services-title" className="h2">Popular services</h2>
          </div>
          <Link href="/services" className="link-arrow only-desktop">All services <Icon name="arrow" size={18} /></Link>
        </div>
        <ul className="service-grid">
          {popularServices.map((s) => (
            <li key={s.slug} className="service-card">
              <span className="service-icon"><Icon name={s.icon} size={28} /></span>
              <h3 className="h3">{s.name}</h3>
              <p className="muted small">From <T v={{ todo: true, label: "₹ price" }} /> · <T v={{ todo: true, label: "duration" }} /></p>
              {"consult" in s ? (
                <Link href="/treatments" className="link-arrow">Free consultation first <Icon name="arrow" size={18} /></Link>
              ) : (
                <Link href={`/book?service=${s.slug}`} className="link-arrow">Book <Icon name="arrow" size={18} /></Link>
              )}
            </li>
          ))}
        </ul>
        <Link href="/services" className="link-arrow only-mobile mt-2">All services <Icon name="arrow" size={18} /></Link>
      </section>

      {/* Treatment feature */}
      <section className="feature" aria-labelledby="treat-title">
        <div className="wrap feature-grid">
          <div className="arch arch-tall">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={site.images.salon} alt="A calm salon interior with arched, softly lit mirrors" loading="lazy" />
          </div>
          <div className="feature-copy">
            <p className="eyebrow eyebrow-on-dark">(Treatments — 03)</p>
            <h2 id="treat-title" className="h2 on-dark">Ammonia-free straightening</h2>
            <p className="on-dark-muted">Every straightening starts with a free consultation and a strand test, so we can check the treatment suits your hair before we begin.</p>
            <Link href="/book?service=consultation" className="btn btn-gold">Book a free consultation</Link>
          </div>
        </div>
      </section>

      {/* Salons */}
      <section className="section wrap" aria-labelledby="salons-title">
        <div className="section-head">
          <p className="eyebrow">(Salons — 04)</p>
          <h2 id="salons-title" className="h2">Our salons</h2>
        </div>
        <ul className="salon-grid">
          {salons.map((s) => (
            <li key={s.id} className="salon-card">
              <h3 className="h3"><T v={s.name} /></h3>
              <p className="info-line"><Icon name="location" size={20} /> <T v={s.address} /></p>
              <p className="info-line"><Icon name="clock" size={20} /> <T v={s.hours} /></p>
              <div className="btn-row">
                <Link href={`/book?salon=${s.id}`} className="btn btn-dark btn-sm">Book at this salon</Link>
                <Link href={`/locations#${s.id}`} className="btn btn-outline btn-sm">Directions</Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Gallery preview — own photos with consent only */}
      <section className="section wrap" aria-labelledby="gallery-title">
        <div className="section-head row-between">
          <div>
            <p className="eyebrow">(Our work — 05)</p>
            <h2 id="gallery-title" className="h2">From the chair</h2>
          </div>
          <Link href="/gallery" className="link-arrow only-desktop">Gallery <Icon name="arrow" size={18} /></Link>
        </div>
        <div className="empty-state">
          <p className="h3">Client photos coming soon</p>
          <p className="muted">Only our own work appears here, and only after the client has given consent.</p>
        </div>
      </section>

      {/* Shop teaser */}
      <section className="section wrap" aria-labelledby="shop-title">
        <div className="shop-band">
          <div>
            <p className="eyebrow">(Shop — 06)</p>
            <h2 id="shop-title" className="h2">Professional care, at home</h2>
            <p className="muted">Ship anywhere in India or pick up from your salon. Members save on every order.</p>
          </div>
          <ul className="brand-list" aria-label="Brands we stock">
            {site.brands.map((b) => <li key={b}>{b}</li>)}
          </ul>
          <div className="shop-points">
            <p className="info-line"><Icon name="shipping" size={22} /> Ship in India — <T v={{ todo: true, label: "fee & delivery time" }} /></p>
            <p className="info-line"><Icon name="pickup" size={22} /> Pick up in salon</p>
          </div>
          <Link href="/shop" className="btn btn-dark">Shop products</Link>
        </div>
      </section>
    </>
  );
}
