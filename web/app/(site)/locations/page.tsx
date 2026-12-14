import Link from "next/link";
import type { Metadata } from "next";
import { salons, salonArtists, WEEKDAYS } from "@/lib/catalog";
import { PageHead, T } from "@/components/Todo";
import { TODO } from "@/lib/site";
import { Icon } from "@/components/Icons";

export const metadata: Metadata = { title: "Locations", description: "Hair Edit salons: addresses, opening hours, maps and artists." };

export default async function LocationsPage() {
  const list = await salons();
  const artists = await Promise.all(list.map((s) => salonArtists(s.id)));
  return (
    <div className="wrap page">
      <PageHead eyebrow="Locations" title="Our salons" lede="Find your nearest Hair Edit, see who works there, and book at that salon." />
      {list.length === 0 && (
        <div className="empty-state"><p className="h3">Salons coming soon</p><p className="muted"><T v={TODO("Salon names, addresses, hours and map links — add in Admin")} /></p></div>
      )}
      {list.map((s, i) => (
        <section key={s.id} id={s.slug} className="loc" aria-labelledby={`loc-${s.slug}`}>
          <div className="stack">
            <h2 id={`loc-${s.slug}`} className="h2">{s.name}</h2>
            <p className="info-line"><Icon name="location" size={20} /> {s.address ?? <T v={TODO("Address")} />}</p>
            <div className="stack-sm">
              <p className="info-line"><Icon name="clock" size={20} /> <span className="label">Opening hours</span></p>
              {s.hours.length ? (
                <dl className="hours">
                  {WEEKDAYS.map((d, wd) => {
                    const h = s.hours.find((x) => x.weekday === wd);
                    return [<dt key={d}>{d}</dt>, <dd key={d + "h"} style={{ margin: 0 }}>{h ? `${h.opens} – ${h.closes}` : "Closed"}</dd>];
                  })}
                </dl>
              ) : <T v={TODO("Opening hours")} />}
            </div>
            <div className="btn-row">
              <Link className="btn btn-dark" href={`/book?salon=${s.slug}`}>Book at this salon</Link>
              {s.map_url ? <a className="btn btn-outline" href={s.map_url} target="_blank" rel="noopener">Directions</a> : <T v={TODO("Directions link")} />}
            </div>
            <div className="stack-sm">
              <h3 className="h3">Artists</h3>
              {artists[i].length ? (
                <ul className="people">
                  {artists[i].map((a) => (
                    <li key={a.id}><span>{a.name} · <span className="muted">{a.level}</span></span><span className="muted">{a.days.map((d) => WEEKDAYS[d].slice(0, 3)).join(", ")}</span></li>
                  ))}
                </ul>
              ) : <T v={TODO("Artists — add in Admin")} />}
            </div>
          </div>
          <div className="map">
            {s.map_embed_url ? (
              <iframe src={s.map_embed_url} title={`Map of ${s.name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            ) : <T v={TODO("Map embed link")} />}
          </div>
        </section>
      ))}
    </div>
  );
}
