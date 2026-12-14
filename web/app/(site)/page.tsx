import Link from "next/link";
import { site, TODO } from "@/lib/site";
import { Icon } from "@/components/Icons";
import { T } from "@/components/Todo";
import { activeOffers, gallery, salons, services, WEEKDAYS } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { inr } from "@/lib/money";
import { durationLabel } from "@/lib/catalog";
import { OfferEnds } from "@/components/OfferEnds";

const iconFor = (category: string) => {
  const c = category.toLowerCase();
  if (c.includes("colour") || c.includes("color")) return "drop";
  if (c.includes("treat") || c.includes("straight")) return "comb";
  if (c.includes("spa") || c.includes("care")) return "leaf";
  return "scissors";
};

export default async function Home() {
  const [offers, svcs, salonList, photos, settings] = await Promise.all([activeOffers(), services(), salons(), gallery(), getSettings()]);
  const popular = svcs.filter((s) => !s.is_consultation).slice(0, 4);
  const offer = offers[0];

  return (
    <>
      <div className="offer-strip" role="note" aria-label="Current offer">
        <div className="wrap">{offer ? <span>{offer.title} · <OfferEnds date={offer.ends_on} /></span> : <T v={TODO("Current offer text and end date")} />}</div>
      </div>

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

      <section className="section wrap" aria-labelledby="offers-title">
        <div className="section-head">
          <p className="eyebrow">(Offers — 01)</p>
          <h2 id="offers-title" className="h2">Current offers</h2>
        </div>
        {offers.length ? (
          <div className="stack">
            {offers.map((o) => (
              <div className="offer-card" key={o.id}>
                <div>
                  <p className="offer-text">{o.title}</p>
                  {o.body && <p className="muted">{o.body}</p>}
                  <p className="muted small"><OfferEnds date={o.ends_on} /></p>
                </div>
                <Link href={o.link || "/shop"} className="btn btn-dark">See offer</Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="offer-card">
            <p className="offer-text"><T v={TODO("Current offer text and end date")} /></p>
          </div>
        )}
      </section>

      <section className="section wrap" aria-labelledby="services-title">
        <div className="section-head row-between">
          <div>
            <p className="eyebrow">(Services — 02)</p>
            <h2 id="services-title" className="h2">Popular services</h2>
          </div>
          <Link href="/services" className="link-arrow only-desktop">All services <Icon name="arrow" size={18} /></Link>
        </div>
        {popular.length ? (
          <ul className="service-grid">
            {popular.map((s) => {
              const from = s.prices.length ? Math.min(...s.prices.map((p) => p.price_paise)) : null;
              const dur = s.prices.length ? Math.min(...s.prices.map((p) => p.duration_min)) : null;
              return (
                <li key={s.id} className="service-card">
                  <span className="service-icon"><Icon name={s.requires_strand_test ? "comb" : iconFor(s.category)} size={28} /></span>
                  <h3 className="h3">{s.name}</h3>
                  <p className="muted small">
                    {from !== null ? <>From {inr(from)}</> : <T v={TODO("price")} />} · {dur !== null ? durationLabel(dur) : <T v={TODO("duration")} />}
                  </p>
                  {s.requires_strand_test ? (
                    <Link href="/treatments" className="link-arrow">Free consultation first <Icon name="arrow" size={18} /></Link>
                  ) : (
                    <Link href={`/book?service=${s.slug}`} className="link-arrow">Book <Icon name="arrow" size={18} /></Link>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="empty-state"><p className="h3">Services coming soon</p><p className="muted"><T v={TODO("Services, prices and durations — add in Admin")} /></p></div>
        )}
        <Link href="/services" className="link-arrow only-mobile mt-2">All services <Icon name="arrow" size={18} /></Link>
      </section>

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

      <section className="section wrap" aria-labelledby="salons-title">
        <div className="section-head">
          <p className="eyebrow">(Salons — 04)</p>
          <h2 id="salons-title" className="h2">Our salons</h2>
        </div>
        <ul className="salon-grid">
          {(salonList.length ? salonList : [null, null]).map((s, i) => (
            <li key={s?.id ?? i} className="salon-card">
              <h3 className="h3">{s ? s.name : <T v={TODO("Salon name")} />}</h3>
              <p className="info-line"><Icon name="location" size={20} /> {s?.address ? s.address : <T v={TODO("Address")} />}</p>
              <p className="info-line"><Icon name="clock" size={20} /> {s?.hours.length ? <span>{compactHours(s.hours)}</span> : <T v={TODO("Opening hours")} />}</p>
              {s && (
                <div className="btn-row">
                  <Link href={`/book?salon=${s.slug}`} className="btn btn-dark btn-sm">Book at this salon</Link>
                  <Link href={`/locations#${s.slug}`} className="btn btn-outline btn-sm">Directions</Link>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="section wrap" aria-labelledby="gallery-title">
        <div className="section-head row-between">
          <div>
            <p className="eyebrow">(Our work — 05)</p>
            <h2 id="gallery-title" className="h2">From the chair</h2>
          </div>
          <Link href="/gallery" className="link-arrow only-desktop">Gallery <Icon name="arrow" size={18} /></Link>
        </div>
        {photos.length ? (
          <div className="gallery-grid">
            {photos.slice(0, 6).map((p) => (
              <figure key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/media/${p.image_path.replace(/\.webp$/, "-sm.webp")}`} alt={p.alt} loading="lazy" />
              </figure>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p className="h3">Client photos coming soon</p>
            <p className="muted">Only our own work appears here, and only after the client has given consent.</p>
          </div>
        )}
      </section>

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
            <p className="info-line">
              <Icon name="shipping" size={22} /> Ship in India —{" "}
              {settings.shipping_fee_paise !== null ? <span>{inr(settings.shipping_fee_paise)}{settings.delivery_time_text ? `, ${settings.delivery_time_text}` : ""}</span> : <T v={TODO("fee & delivery time")} />}
            </p>
            <p className="info-line"><Icon name="pickup" size={22} /> Pick up in salon — free</p>
          </div>
          <Link href="/shop" className="btn btn-dark">Shop products</Link>
        </div>
      </section>
    </>
  );
}

function compactHours(hours: { weekday: number; opens: string; closes: string }[]) {
  const open = hours.map((h) => WEEKDAYS[h.weekday].slice(0, 3));
  const first = hours[0];
  const same = hours.every((h) => h.opens === first.opens && h.closes === first.closes);
  return same ? `${open.join(", ")} · ${first.opens}–${first.closes}` : open.join(", ");
}
