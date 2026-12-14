import Link from "next/link";
import type { Metadata } from "next";
import { services, durationLabel } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { depositFor } from "@/lib/rules";
import { inr } from "@/lib/money";
import { PageHead, T } from "@/components/Todo";
import { TODO } from "@/lib/site";

export const metadata: Metadata = { title: "Services & prices", description: "Hair Edit services with prices and durations for every artist level." };

export default async function ServicesPage() {
  const [svcs, settings] = await Promise.all([services(), getSettings()]);
  const groups = [...new Set(svcs.map((s) => s.category))].map((c) => ({ category: c, items: svcs.filter((s) => s.category === c) }));
  const threshold = settings.deposit_threshold_paise;

  return (
    <div className="wrap page">
      <PageHead
        eyebrow="Services"
        title="Services & prices"
        lede={<>Prices and times depend on the artist&rsquo;s level. Services marked <span className="badge badge-gold">Deposit</span> take a {settings.deposit_percent}% deposit when you book{threshold !== null ? <> (services over {inr(threshold)})</> : null}.</>}
      />
      {threshold === null && <p className="draft-note" style={{ marginBottom: "var(--s3)" }}><T v={TODO("Deposit threshold — set in Admin → Settings")} /></p>}
      {groups.length === 0 && <div className="empty-state"><p className="h3">Services coming soon</p><p className="muted"><T v={TODO("Services — add in Admin")} /></p></div>}
      <nav className="chips" aria-label="Categories" style={{ marginBottom: "var(--s4)" }}>
        {groups.map((g) => <a key={g.category} className="chip" href={`#${slug(g.category)}`}>{g.category}</a>)}
      </nav>
      <div className="stack">
        {groups.map((g) => (
          <section key={g.category} id={slug(g.category)} aria-labelledby={`h-${slug(g.category)}`} className="stack">
            <h2 id={`h-${slug(g.category)}`} className="h2" style={{ fontSize: "2rem" }}>{g.category}</h2>
            <div className="svc-list">
              {g.items.map((s) => {
                const needsDeposit = s.prices.some((p) => depositFor(p.price_paise, threshold, settings.deposit_percent) > 0);
                return (
                  <article key={s.id} className="svc" aria-labelledby={`s-${s.id}`}>
                    <div className="svc-top">
                      <div className="stack-sm">
                        <h3 id={`s-${s.id}`} className="h3">{s.name}</h3>
                        <div className="cluster">
                          {needsDeposit && <span className="badge badge-gold">Deposit {settings.deposit_percent}%</span>}
                          {s.requires_strand_test && <span className="badge">Consultation &amp; strand test first</span>}
                          {s.is_consultation && <span className="badge badge-in">Free</span>}
                        </div>
                      </div>
                      {s.requires_strand_test ? (
                        <Link className="btn btn-dark btn-sm" href="/treatments">Book a consultation</Link>
                      ) : (
                        <Link className="btn btn-dark btn-sm" href={`/book?service=${s.slug}`}>Book</Link>
                      )}
                    </div>
                    {s.description && <p className="muted">{s.description}</p>}
                    {s.prices.length ? (
                      <div className="levels" role="table" aria-label={`${s.name} prices by artist level`}>
                        <div role="row" className="hint"><span role="columnheader">Artist level</span><span role="columnheader">Price</span><span role="columnheader" className="dur">Time</span></div>
                        {s.prices.map((p) => (
                          <div role="row" key={p.level}>
                            <span role="cell">{p.level}</span>
                            <span role="cell" className="price">{p.price_paise === 0 ? "Free" : inr(p.price_paise)}</span>
                            <span role="cell" className="dur">{durationLabel(p.duration_min)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <T v={TODO("Price and duration per level")} />
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
