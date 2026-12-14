import { one, q } from "@/lib/db";
import { setSetting } from "@/lib/settings";
import { addDays, istDay } from "@/lib/time";

/** Test-only fixtures. Never used by the real site. */
export async function seed() {
  await setSetting("deposit_threshold_paise", 200000); // ₹2,000
  const s1 = (await one<{ id: string }>("insert into salons (slug, name) values ('t1','Test Salon 1') returning id"))!.id;
  const s2 = (await one<{ id: string }>("insert into salons (slug, name) values ('t2','Test Salon 2') returning id"))!.id;
  for (const s of [s1, s2]) for (let d = 0; d < 7; d++) await q("insert into salon_hours values ($1,$2,'10:00','19:00')", [s, d]);
  const lvl = (await one<{ id: string }>("insert into levels (name, rank) values ('Level A', 1) returning id"))!.id;
  const cat = (await one<{ id: string }>("insert into service_categories (name) values ('Test') returning id"))!.id;
  const svc = async (slug: string, price: number, dur: number, strand = false) => {
    const id = (await one<{ id: string }>("insert into services (slug, category_id, name, requires_strand_test) values ($1,$2,$1,$3) returning id", [slug, cat, strand]))!.id;
    await q("insert into service_prices values ($1,$2,$3,$4)", [id, lvl, price, dur]);
    return id;
  };
  const atThreshold = await svc("at-threshold", 200000, 60);
  const above = await svc("above", 300000, 120);
  const straight = await svc("straightening", 100000, 60, true);
  const artist = async (name: string, salonByDay: (d: number) => string) => {
    const id = (await one<{ id: string }>("insert into artists (name, level_id) values ($1,$2) returning id", [name, lvl]))!.id;
    for (let d = 0; d < 7; d++) await q("insert into artist_schedules (artist_id, salon_id, weekday, starts, ends) values ($1,$2,$3,'10:00','19:00')", [id, salonByDay(d), d]);
    for (const sv of [atThreshold, above, straight]) await q("insert into artist_services values ($1,$2)", [id, sv]);
    return id;
  };
  // Artist X alternates salons by weekday, so the same person works at both salons.
  const x = await artist("Artist X", (d) => (d % 2 ? s1 : s2));
  const y = await artist("Artist Y", () => s1);
  const client = async (phone: string) => (await one<{ id: string }>("insert into users (phone, name) values ($1,'Client') returning id", [phone]))!.id;
  const day = addDays(istDay(new Date()), 7);
  return { s1, s2, lvl, atThreshold, above, straight, x, y, c1: await client("+919000000001"), c2: await client("+919000000002"), day };
}
