import Link from "next/link";
import type { Metadata } from "next";
import { gallery, salons } from "@/lib/catalog";
import { q } from "@/lib/db";
import { PageHead } from "@/components/Todo";

export const metadata: Metadata = { title: "Gallery", description: "Hair Edit client work, shared with consent." };

export default async function GalleryPage({ searchParams }: { searchParams: Promise<{ service?: string; salon?: string }> }) {
  const sp = await searchParams;
  const [photos, salonList, svcs] = await Promise.all([
    gallery({ service: sp.service, salon: sp.salon }),
    salons(),
    q<{ slug: string; name: string }>("select distinct s.slug, s.name from public_gallery g join services s on s.id = g.service_id order by s.name"),
  ]);
  const href = (k: "service" | "salon", v?: string) => {
    const p = new URLSearchParams();
    const next = { ...sp, [k]: v };
    if (next.service) p.set("service", next.service);
    if (next.salon) p.set("salon", next.salon);
    const s = p.toString();
    return s ? `/gallery?${s}` : "/gallery";
  };
  return (
    <div className="wrap page">
      <PageHead eyebrow="Gallery" title="From the chair" lede="Our own work, shared with each client's consent." />
      {svcs.length > 0 && (
        <div className="filter-group">
          <span className="label">Service</span>
          <nav className="chips" aria-label="Filter by service">
            <Link className="chip" aria-current={!sp.service} href={href("service")}>All</Link>
            {svcs.map((s) => <Link key={s.slug} className="chip" aria-current={sp.service === s.slug} href={href("service", s.slug)}>{s.name}</Link>)}
          </nav>
        </div>
      )}
      {salonList.length > 1 && (
        <div className="filter-group">
          <span className="label">Salon</span>
          <nav className="chips" aria-label="Filter by salon">
            <Link className="chip" aria-current={!sp.salon} href={href("salon")}>All</Link>
            {salonList.map((s) => <Link key={s.slug} className="chip" aria-current={sp.salon === s.slug} href={href("salon", s.slug)}>{s.name}</Link>)}
          </nav>
        </div>
      )}
      {photos.length ? (
        <div className="gallery-grid">
          {photos.map((p) => (
            <figure key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/media/${p.image_path.replace(/\.webp$/, "-sm.webp")}`}
                srcSet={`/media/${p.image_path.replace(/\.webp$/, "-sm.webp")} 640w, /media/${p.image_path} 1600w`}
                sizes="(min-width: 900px) 33vw, 50vw"
                alt={p.alt}
                loading="lazy"
              />
              <figcaption>{[p.caption, p.service, p.salon].filter(Boolean).join(" · ")}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p className="h3">{sp.service || sp.salon ? "No photos match these filters yet" : "Client photos coming soon"}</p>
          <p className="muted">Only our own work appears here, and only after the client has given consent.</p>
        </div>
      )}
    </div>
  );
}
