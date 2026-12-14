import "server-only";
import { q, one } from "./db";

export type Salon = {
  id: string; slug: string; name: string; address: string | null; map_url: string | null; map_embed_url: string | null; phone: string | null;
  hours: { weekday: number; opens: string; closes: string }[];
};

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export async function salons(): Promise<Salon[]> {
  return q<Salon>(
    `select s.id, s.slug, s.name, s.address, s.map_url, s.map_embed_url, s.phone,
            coalesce((select json_agg(json_build_object('weekday', h.weekday, 'opens', to_char(h.opens,'HH24:MI'), 'closes', to_char(h.closes,'HH24:MI')) order by h.weekday)
                        from salon_hours h where h.salon_id = s.id), '[]') as hours
       from salons s where s.active order by s.sort, s.name`,
  );
}

export async function salonArtists(salonId: string) {
  return q<{ id: string; name: string; level: string; days: number[] }>(
    `select a.id, a.name, l.name as level, array_agg(distinct sc.weekday order by sc.weekday) as days
       from artists a join levels l on l.id = a.level_id join artist_schedules sc on sc.artist_id = a.id and sc.salon_id = $1
      where a.active group by a.id, a.name, l.name, l.rank order by l.rank desc, a.name`,
    [salonId],
  );
}

export type ServiceRow = {
  id: string; slug: string; name: string; description: string | null; category: string; requires_strand_test: boolean; is_consultation: boolean;
  prices: { level: string; rank: number; price_paise: number; duration_min: number }[];
};

export async function services(): Promise<ServiceRow[]> {
  return q<ServiceRow>(
    `select s.id, s.slug, s.name, s.description, c.name as category, s.requires_strand_test, s.is_consultation,
            coalesce((select json_agg(json_build_object('level', l.name, 'rank', l.rank, 'price_paise', sp.price_paise, 'duration_min', sp.duration_min) order by l.rank)
                        from service_prices sp join levels l on l.id = sp.level_id where sp.service_id = s.id), '[]') as prices
       from services s join service_categories c on c.id = s.category_id
      where s.active order by c.sort, c.name, s.sort, s.name`,
  );
}

/** Services offered at a salon (by at least one artist working there). */
export async function salonServices(salonId: string) {
  return q<{ id: string; slug: string; name: string; category: string; requires_strand_test: boolean }>(
    `select distinct s.id, s.slug, s.name, c.name as category, s.requires_strand_test, c.sort, s.sort as ssort
       from services s join service_categories c on c.id = s.category_id
       join artist_services asv on asv.service_id = s.id join artists a on a.id = asv.artist_id and a.active
       join artist_schedules sc on sc.artist_id = a.id and sc.salon_id = $1
      where s.active order by c.sort, c.name, ssort, s.name`,
    [salonId],
  );
}

export async function activeOffers() {
  return q<{ id: string; title: string; body: string | null; link: string | null; ends_on: string }>(
    "select id, title, body, link, to_char(ends_on, 'YYYY-MM-DD') as ends_on from offers where active and ends_on >= (now() at time zone 'Asia/Kolkata')::date order by ends_on",
  );
}

export type Product = {
  id: string; slug: string; brand: string; name: string; size: string | null; category: string; concerns: string[];
  description: string | null; price_paise: number; stock: number; image_path: string | null;
};

export async function products(f: { brand?: string; category?: string; concern?: string } = {}) {
  return q<Product>(
    `select id, slug, brand, name, size, category, concerns, description, price_paise, stock, image_path from products
      where active and ($1::text is null or brand = $1) and ($2::text is null or category = $2) and ($3::text is null or $3 = any(concerns))
      order by brand, name`,
    [f.brand || null, f.category || null, f.concern || null],
  );
}

export async function productFacets() {
  return (await one<{ brands: string[]; categories: string[]; concerns: string[] }>(
    `select coalesce(array_agg(distinct brand), '{}') brands, coalesce(array_agg(distinct category), '{}') categories,
            coalesce((select array_agg(distinct c) from products, unnest(concerns) c where active), '{}') concerns
       from products where active`,
  ))!;
}

export async function product(slug: string) {
  return one<Product>("select id, slug, brand, name, size, category, concerns, description, price_paise, stock, image_path from products where slug = $1 and active", [slug]);
}

export async function gallery(f: { service?: string; salon?: string } = {}) {
  return q<{ id: string; image_path: string; alt: string; caption: string | null; service: string | null; salon: string | null }>(
    `select g.id, g.image_path, g.alt, g.caption, sv.name as service, sl.name as salon
       from public_gallery g left join services sv on sv.id = g.service_id left join salons sl on sl.id = g.salon_id
      where ($1::text is null or sv.slug = $1) and ($2::text is null or sl.slug = $2)
      order by g.created_at desc`,
    [f.service || null, f.salon || null],
  );
}

export function stockLabel(stock: number) {
  if (stock <= 0) return { text: "Out of stock", tone: "out" as const };
  if (stock <= 3) return { text: `Only ${stock} left`, tone: "low" as const };
  return { text: "In stock", tone: "in" as const };
}

export function durationLabel(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h} hr` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}
