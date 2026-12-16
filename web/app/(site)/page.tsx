import type { Metadata } from "next";
import Link from "next/link";
import { home } from "@/lib/home-content";
import { TODO } from "@/lib/site";
import { T } from "@/components/Todo";
import { Icon } from "@/components/Icons";
import { VideoCard } from "@/components/VideoCard";
import { getSettings } from "@/lib/settings";
import { activeOffers } from "@/lib/catalog";
import { salonChatLink } from "@/lib/whatsapp";
import { inr } from "@/lib/money";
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
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(home.mapQuery)}`;
  const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(home.mapQuery)}&output=embed`;

  const WhatsAppBtn = ({ className = "btn btn-line" }: { className?: string }) =>
    wa ? (
      <a className={className} href={wa} target="_blank" rel="noopener"><Icon name="whatsapp" size={20} /> WhatsApp us</a>
    ) : (
      <span className={`${className} is-todo`}><Icon name="whatsapp" size={20} /> WhatsApp <T v={TODO("number")} /></span>
    );
  const InstaBtn = ({ className = "btn btn-line" }: { className?: string }) =>
    insta ? (
      <a className={className} href={insta.url} target="_blank" rel="noopener"><Icon name="instagram" size={20} /> Follow on Instagram</a>
    ) : (
      <span className={`${className} is-todo`}><Icon name="instagram" size={20} /> Instagram <T v={TODO("handle")} /></span>
    );

  return (
    <div className="home">
      {/* ── Hero ── */}
      <section className="h-hero">
        <div className="h-wrap h-hero-grid">
          <div className="h-hero-copy">
            <p className="h-eyebrow">Hair Edit · {home.location}</p>
            <h1 className="h-display">
              Hair, <em>beautifully</em> edited.
            </h1>
            <p className="h-lede">
              Precision cuts, considered colour and ammonia-free treatments in a calm studio on Vasna–Bhayli Road.
            </p>
            <div className="h-actions">
              <Link className="btn btn-olive" href="/book">Book an appointment</Link>
              <WhatsAppBtn />
            </div>
          </div>
          <figure className="h-arch">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/mood/hero-portrait.webp" srcSet="/images/mood/hero-portrait-sm.webp 600w, /images/mood/hero-portrait.webp 880w"
              sizes="(min-width: 900px) 460px, 78vw" width={880} height={1168} fetchPriority="high"
              alt="A woman with long, glossy brown hair with soft caramel tones, in warm window light" />
            <p className="h-seal"><span className="h-seal-ring" aria-hidden="true" /><span className="h-seal-top">A legacy of</span><strong>{home.legacyYears}</strong><span className="h-seal-bot">years</span></p>
          </figure>
        </div>
      </section>

      {offer && (
        <p className="h-offer"><span>{offer.title}</span>{offer.link && <Link href={offer.link}>See offer</Link>}</p>
      )}

      {/* ── Facts ── */}
      <section className="h-facts" aria-label="Hair Edit at a glance">
        <ul className="h-wrap">
          <li><strong>{home.legacyYears}</strong><span>years of hair artistry</span></li>
          <li><strong>{home.salonCount}</strong><span>Hair Edit salons</span></li>
          <li><strong>{home.ownerYearsExperience ?? <T v={TODO("years")} />}</strong><span>years of Rishabh’s experience</span></li>
          <li><strong className="h-fact-word">Ammonia-free</strong><span>treatment options</span></li>
        </ul>
      </section>

      {/* ── Services ── */}
      <section className="h-section h-services" id="our-services">
        <div className="h-wrap">
          <div className="h-head-row">
            <div>
              <p className="h-eyebrow">Services</p>
              <h2 className="h-h2">Every service, <em>considered.</em></h2>
            </div>
            <Link className="h-link" href="/book?service=consultation">Free consultation <Icon name="arrow" size={18} /></Link>
          </div>
          <ul className="h-cards">
            {home.services.map((s) => (
              <li key={s.n}>
                <Link href={s.href} className="h-card">
                  <figure className="h-card-img">
                    {s.img ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`${s.img}-sm.webp`} width={640} height={800} alt="" loading="lazy" decoding="async" />
                        <figcaption className="h-demo-tag">Demo image</figcaption>
                      </>
                    ) : (
                      <span className="h-photo-todo"><T v={TODO("image")} /></span>
                    )}
                  </figure>
                  <span className="h-card-body">
                    <span className="h-svc-n">{s.n}</span>
                    <span className="h-svc-name">{s.name}</span>
                    <span className="h-svc-text">{s.text}</span>
                    <span className="h-card-foot">
                      <span className="h-svc-price">From {s.from ? inr(s.from) : <T v={TODO("price")} />}</span>
                      <Icon name="arrow" size={20} className="h-svc-arrow" />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="h-actions h-center">
            <Link className="btn btn-olive" href="/services">All services &amp; prices</Link>
          </div>
        </div>
      </section>

      {/* ── Films ── */}
      <section className="h-section h-films" id="films">
        <div className="h-wrap">
          <div className="h-head-row">
            <div>
              <p className="h-eyebrow">From the studio floor</p>
              <h2 className="h-h2">Watch the <em>work.</em></h2>
            </div>
            <InstaBtn className="btn btn-line-light" />
          </div>
        </div>
        <div className="h-reel" tabIndex={0} aria-label="Videos from the Hair Edit studio">
          {home.videos.map((v) => <VideoCard key={v.id} id={v.id} title={v.title} />)}
        </div>
      </section>

      {/* ── Legacy & owner ── */}
      <section className="h-section h-legacy" id="legacy">
        <div className="h-wrap h-split h-split-rev">
          <figure className="h-arch h-arch-sm">
            {home.ownerPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={home.ownerPhoto} alt={home.owner} loading="lazy" />
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${home.ownerDemo}.webp`} width={480} height={640} loading="lazy" decoding="async"
                  alt="A stylist at work in a salon (demo image)" />
                <figcaption className="h-demo-tag">Demo image · portrait of {home.owner} to come</figcaption>
              </>
            )}
          </figure>
          <div>
            <p className="h-eyebrow">The legacy</p>
            <h2 className="h-h2">A craft passed down for <em>{home.legacyYears} years.</em></h2>
            <p className="h-body">
              Hair Edit comes from a legacy of hair artistry that spans eighty years. Today {home.owner} carries it
              forward across {home.salonCount} salons, pairing that inherited sense of craft with modern technique and
              professional products.
            </p>
            <p className="h-body">{home.ownerBio ?? <T v={TODO("Rishabh’s story: training, specialities and what he’s known for")} />}</p>
            <dl className="h-facts-inline">
              <div><dt>Legacy</dt><dd>{home.legacyYears} years</dd></div>
              <div><dt>Experience</dt><dd>{home.ownerYearsExperience ? `${home.ownerYearsExperience} years` : <T v={TODO("years")} />}</dd></div>
              <div><dt>Salons</dt><dd>{home.salonCount}</dd></div>
            </dl>
            <p className="h-sign">{home.owner}</p>
          </div>
        </div>
      </section>

      {/* ── Artists ── */}
      <section className="h-section h-artists" id="artists">
        <div className="h-wrap">
          <div className="h-head-row">
            <div>
              <p className="h-eyebrow">The team</p>
              <h2 className="h-h2">Senior <em>artists.</em></h2>
            </div>
            <Link className="h-link" href="/book">Book with an artist <Icon name="arrow" size={18} /></Link>
          </div>
          <ul className="h-artist-grid">
            {home.artists.map((a, i) => (
              <li key={i} className="h-artist">
                <div className="h-artist-photo">
                  {a?.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.photo} alt={a.name} loading="lazy" />
                  ) : (
                    <span className="h-photo-todo"><T v={TODO("photo")} /></span>
                  )}
                </div>
                <h3 className="h-artist-name">{a?.name ?? <T v={TODO("Artist name")} />}</h3>
                <p className="h-artist-role">{a?.role ?? <T v={TODO("Role · speciality")} />}</p>
              </li>
            ))}
          </ul>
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
            <p className="h-body h-head-note">Our Vasna–Bhayli Road studio, photographed as it is.</p>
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
              <h2 className="h-h2">From our <em>clients.</em></h2>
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
                <blockquote>
                  <p>{t ? t.quote : <T v={TODO("Client testimonial — real reviews only, shared with permission")} />}</p>
                  <footer>{t ? t.name : <T v={TODO("Client name")} />}</footer>
                </blockquote>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Visit ── */}
      <section className="h-section h-visit" id="visit">
        <div className="h-wrap h-split">
          <div>
            <p className="h-eyebrow">Visit</p>
            <h2 className="h-h2">Hair Edit, <em>{home.location}.</em></h2>
            <address className="h-address">
              {home.address.map((l) => <span key={l}>{l}</span>)}
            </address>
            <dl className="h-facts-inline h-visit-facts">
              <div><dt>Hours</dt><dd>{home.hours ?? <T v={TODO("opening hours")} />}</dd></div>
              <div><dt>Phone</dt><dd>{home.phone ? <a href={`tel:${home.phone.replace(/\s/g, "")}`}>{home.phone}</a> : <T v={TODO("phone")} />}</dd></div>
            </dl>
            <div className="h-actions">
              <Link className="btn btn-olive" href="/book">Book an appointment</Link>
              <a className="btn btn-line" href={directions} target="_blank" rel="noopener"><Icon name="location" size={20} /> Directions</a>
            </div>
            <p className="h-body h-more-salons">
              Six more Hair Edit salons: {home.otherLocations?.join(", ") ?? <T v={TODO("locations to come")} />}
            </p>
          </div>
          <div className="h-map">
            <iframe src={mapEmbed} title="Map: Hair Edit, Vasna–Bhayli Main Road, Vadodara" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </div>
      </section>
    </div>
  );
}
