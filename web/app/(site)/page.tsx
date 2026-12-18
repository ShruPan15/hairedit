import type { Metadata } from "next";
import Link from "next/link";
import { home } from "@/lib/home-content";
import { TODO, site } from "@/lib/site";
import { T } from "@/components/Todo";
import { Icon } from "@/components/Icons";
import { VideoCard } from "@/components/VideoCard";
import { getSettings } from "@/lib/settings";
import { activeOffers } from "@/lib/catalog";
import { salonChatLink } from "@/lib/whatsapp";
import { inr } from "@/lib/money";
import "@fontsource/pinyon-script/400.css";
import "@fontsource/dm-serif-display/400.css";
import "./home.css";

export const metadata: Metadata = {
  title: "Hair Edit — Hair salon in Vadodara",
  description:
    "Hair Edit, Vasna–Bhayli Road, Vadodara: premium haircuts, hair colour, ammonia-free treatments and facials, from a legacy of eighty years of hair artistry. Book online or message us on WhatsApp.",
};

const img = (src: string, w: number, h: number, alt: string, extra: Record<string, unknown> = {}) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={`${src}.webp`} srcSet={`${src}-sm.webp 800w, ${src}.webp ${w}w`} sizes="(min-width: 900px) 50vw, 100vw"
    width={w} height={h} alt={alt} loading="lazy" decoding="async" {...extra} />
);

export default async function Home() {
  const [settings, offers] = await Promise.all([getSettings(), activeOffers()]);
  const wa = salonChatLink(settings.whatsapp_number, "Hello Hair Edit, I'd like to book an appointment.");
  const insta = (settings.social_links ?? []).find((l) => /instagram/i.test(l.label) || /instagram\.com/.test(l.url));
  const offer = offers[0];
  const directions = home.mapsUrl;
  const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(home.mapQuery)}&output=embed`;

  // Until the salon's WhatsApp number is set in Admin, the button opens the Contact page.
  const WhatsAppBtn = ({ className = "btn btn-line", label = "WhatsApp us" }: { className?: string; label?: string }) => (
    <a className={className} href={wa ?? "/contact"} {...(wa ? { target: "_blank", rel: "noopener" } : {})}>
      <Icon name="whatsapp" size={20} /> {label}
    </a>
  );
  const InstaBtn = ({ className = "btn btn-line" }: { className?: string }) => (
    <a className={className} href={insta?.url ?? site.instagram.url} target="_blank" rel="noopener">
      <Icon name="instagram" size={20} /> {site.instagram.handle}
    </a>
  );

  return (
    <div className="home">
      {/* ── Salon banner ── */}
      <div className="h-banner">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/salon/studio-mirrors.webp" srcSet="/images/salon/studio-mirrors-sm.webp 800w, /images/salon/studio-mirrors.webp 1600w"
          sizes="100vw" width={1600} height={1197} fetchPriority="high"
          alt="The Hair Edit studio in Vadodara: arched mirrors and green styling chairs" />
      </div>

      {/* ── Hero ── */}
      <section className="h-hero">
        <div className="h-wrap h-hero-grid">
          <div className="h-hero-copy">
            <p className="h-eyebrow">Hair Edit · {home.location}</p>
            <h1 className="h-display h-title">
              Hair, beautifully <span className="h-t-edit">
                {/* "Edited" lettered with Higgsfield in the logo's script; the real word is kept for screen readers and search. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/edited-script.webp" srcSet="/brand/edited-script-sm.webp 600w, /brand/edited-script.webp 1200w" sizes="(min-width: 900px) 240px, 110px" width={1200} height={632} alt="" aria-hidden="true" />
                <span className="sr-only">Edited</span>
              </span>
            </h1>
            <div className="h-lede">
              <p>At Hair Edit, your hair’s health, strength, and beauty are our top priorities.</p>
              <p>Our expert team is dedicated to keeping your hair looking its absolute best with a range of specialty treatments. We proudly use ammonia-free color line designed to preserve your hair’s natural, “virgin-like” condition, so you leave feeling as good as you look.</p>
              <p>While our decor sets a sophisticated tone, you’ll find zero pretension here. We’ve created a welcoming space where every guest is treated to thoughtful touches, like an aromatic scalp massage before every shampoo and complimentary tea, coffee or a glass of wine to help you unwind.</p>
              <p className="h-lede-close">Discover the difference of a salon experience that’s as genuine as it is glamorous.</p>
            </div>
            <div className="h-hero-cta">
              <WhatsAppBtn className="btn btn-olive" label="Book Now" />
            </div>
          </div>
          <figure className="h-arch">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/mood/hero-portrait.webp" srcSet="/images/mood/hero-portrait-sm.webp 600w, /images/mood/hero-portrait.webp 880w"
              sizes="(min-width: 900px) 460px, 78vw" width={880} height={1168} fetchPriority="high"
              alt="A woman with long, glossy brown hair with soft caramel tones, in warm window light" />
            <p className="h-seal h-seal-right"><span className="h-seal-ring" aria-hidden="true" /><span className="h-seal-top">A legacy of</span><strong>{home.legacyYears}</strong><span className="h-seal-bot">years</span></p>
            <p className="h-arch-quote"><span>Love is in the</span> <strong>Hair</strong></p>
          </figure>
        </div>
      </section>

      {offer && (
        <p className="h-offer"><span>{offer.title}</span>{offer.link && <Link href={offer.link}>See offer</Link>}</p>
      )}

      {/* ── Services menu ── */}
      <section className="h-menu" id="our-services" aria-labelledby="menu-title">
        <div className="h-menu-bg" aria-hidden="true">
          {/* Generated mood image (not the Hair Edit studio), styled on the client's reference. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/mood/salon-window.webp" srcSet="/images/mood/salon-window-sm.webp 900w, /images/mood/salon-window.webp 1920w" sizes="100vw" alt="" loading="lazy" decoding="async" />
        </div>
        <div className="h-wrap h-menu-inner">
          <h2 className="h-menu-title" id="menu-title"><span className="h-script">Our</span><span className="h-menu-caps">Services</span></h2>
          <ul className="h-thumbs">
            {home.serviceThumbs.map((t) => (
              <li key={t.src}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${t.src}-sm.webp`} srcSet={`${t.src}-sm.webp 320w, ${t.src}.webp 640w`} sizes="(min-width: 900px) 240px, 40vw"
                  width={4} height={5} alt={`${t.alt} (demo image)`} loading="lazy" decoding="async" />
              </li>
            ))}
          </ul>
          <p className="h-thumbs-note">Demo images</p>
          <div className="h-menu-cols">
            {home.menuColumns.map((col) => (
              <div key={col.join()} className="h-menu-col">
                {col.map((title) => home.menu.find((c) => c.title === title)!).map((cat) => (
                  <section key={cat.title} className="h-menu-cat" aria-label={cat.title}>
                    <h3>{cat.title}</h3>
                    <dl>
                      {cat.items.map(([name, price]) => (
                        <div key={name}><dt>{name}</dt><dd>{inr(price * 100)}</dd></div>
                      ))}
                    </dl>
                  </section>
                ))}
              </div>
            ))}
          </div>
          <p className="h-menu-note">Prices in INR</p>
          <div className="h-actions h-center">
            <WhatsAppBtn className="btn btn-gold-solid" label="Book an appointment" />
          </div>
        </div>
      </section>

      {/* ── Films ── */}
      <section className="h-section h-films" id="films">
        <div className="h-wrap">
          <div className="h-insta-row">
            <h2 className="h-h2">Follow us on <em>Instagram</em></h2>
            <InstaBtn className="btn btn-line-light" />
          </div>
        </div>
        <div className="h-reel" tabIndex={0} aria-label="Videos from the Hair Edit studio">
          {home.videos.map((v) => <VideoCard key={v.id} id={v.id} title={v.title} />)}
        </div>
      </section>

      {/* ── Gallery ── */}
      <section className="h-section h-gallery" id="gallery">
        <div className="h-wrap">
          <div className="h-head-row">
            <div>
              <p className="h-eyebrow">Gallery</p>
              <h2 className="h-h2">The <em>looks.</em></h2>
            </div>
          </div>
          <ul className="h-looks">
            {home.gallery.map((g) => (
              <li key={g.src} className="h-gal">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${g.src}-sm.webp`} srcSet={`${g.src}-sm.webp 480w, ${g.src}.webp 900w`} sizes="(min-width: 900px) 25vw, 50vw"
                  width={4} height={5} alt={g.alt} loading="lazy" decoding="async" />
                <span className="h-demo-tag">Demo image</span>
              </li>
            ))}
          </ul>
          <div className="h-actions h-center">
            <Link className="btn btn-olive" href="/gallery">View gallery</Link>
          </div>
        </div>
      </section>

      {/* ── Studio ── */}
      <section className="h-section h-studio" id="studio">
        <div className="h-wrap">
          <div className="h-head-row">
            <div>
              <p className="h-eyebrow">The studio</p>
              <h2 className="h-h2">Arches, palms and <em>quiet light.</em></h2>
            </div>
            <p className="h-body h-head-note">Our Vasna–Bhayli Road studio.</p>
          </div>
          <div className="h-mosaic">
            {home.studio.map((p, i) => (
              <figure key={p.src} className={`h-tile h-tile-${i}`}>{img(p.src, p.w, p.h, p.alt)}</figure>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="h-section h-words" id="words">
        <div className="h-wrap">
          <div className="h-head-row">
            <div>
              <p className="h-eyebrow">Kind words</p>
              <h2 className="h-h2">Client <em>love.</em></h2>
            </div>
            {home.googleReviewsUrl ? (
              <a className="h-link" href={home.googleReviewsUrl} target="_blank" rel="noopener">Read our Google reviews <Icon name="arrow" size={18} /></a>
            ) : (
              <p className="h-link">Google reviews <T v={TODO("link")} /></p>
            )}
          </div>
          <ul className="h-quotes">
            {(home.testimonials.length ? home.testimonials : [null, null, null]).map((t, i) => (
              <li key={i} className="h-qcard">
                <Icon name="quote" size={32} className="h-quote-mark" />
                {t && <p className="h-stars" aria-label={`${t.stars} out of 5 stars`}>{"★".repeat(t.stars)}</p>}
                <blockquote>
                  <p>{t ? t.quote : <T v={TODO("Client testimonial — real reviews only, shared with permission")} />}</p>
                  <footer>{t ? <>{t.name} <span className="h-qsrc">· Google review</span></> : <T v={TODO("Client name")} />}</footer>
                </blockquote>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Visit ── */}
      <section className="h-section h-visit" id="visit">
        <div className="h-wrap h-visit-grid">
          <div>
            <p className="h-eyebrow">Visit</p>
            <h2 className="h-h2">Hair Edit, <em>{home.location}.</em></h2>
            <ul className="h-visit-list">
              <li><Icon name="location" size={20} /><span><span className="sr-only">Address: </span>{home.address.join(", ")}</span></li>
              <li><Icon name="clock" size={20} /><span><span className="sr-only">Hours: </span>{home.hours ?? <T v={TODO("opening hours")} />}</span></li>
              <li><Icon name="phone" size={20} /><span><span className="sr-only">Phone: </span>{home.phone ? <a href={`tel:${home.phone.replace(/\s/g, "")}`}>{home.phone}</a> : <T v={TODO("phone")} />}</span></li>
            </ul>
            <div className="h-actions">
              <a className="btn btn-olive" href={directions} target="_blank" rel="noopener"><Icon name="location" size={20} /> Directions</a>
            </div>
            <p className="h-more-salons">Six more signature locations: {home.otherLocations?.join(", ") ?? <T v={TODO("locations to come")} />}</p>
          </div>
          <div className="h-map">
            <iframe src={mapEmbed} title="Map: Hair Edit, Vasna–Bhayli Main Road, Vadodara" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </div>
      </section>
    </div>
  );
}
