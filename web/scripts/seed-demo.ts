// DEMO data for local testing ONLY. Every name says "DEMO" so it can never be mistaken for
// real Hair Edit prices, staff or addresses. Refuses to run against production.
// Usage: npm run seed:demo        (add  --remove  to delete it again)
import { Client } from "pg";

if (process.env.NODE_ENV === "production" || /supabase/.test(process.env.DATABASE_URL ?? "")) {
  console.error("Refusing to load demo data into a production database.");
  process.exit(1);
}

const c = new Client({ connectionString: process.env.DATABASE_URL });

async function remove() {
  await c.query("delete from bookings where salon_id in (select id from salons where name like 'DEMO%')");
  await c.query("delete from order_items where product_id in (select id from products where brand like 'DEMO%')");
  await c.query("delete from products where brand like 'DEMO%'");
  await c.query("delete from artists where name like 'DEMO%'");
  await c.query("delete from services where name like 'DEMO%'");
  await c.query("delete from service_categories where name like 'DEMO%'");
  await c.query("delete from levels where name like 'DEMO%'");
  await c.query("delete from offers where title like 'DEMO%'");
  await c.query("delete from salons where name like 'DEMO%'");
}

async function seed() {
  await remove();
  const id = async (sql: string, p: unknown[]) => (await c.query(sql, p)).rows[0].id as string;
  await c.query("update settings set value = '200000' where key = 'deposit_threshold_paise' and value = 'null'");
  await c.query("update settings set value = '9900' where key = 'shipping_fee_paise' and value = 'null'");

  const salonA = await id("insert into salons (slug, name, address, sort) values ('demo-salon-a','DEMO Salon A','DEMO address — replace in Admin',1) returning id", []);
  const salonB = await id("insert into salons (slug, name, address, sort) values ('demo-salon-b','DEMO Salon B','DEMO address — replace in Admin',2) returning id", []);
  for (const s of [salonA, salonB]) for (let d = 0; d < 7; d++) if (d !== 1) await c.query("insert into salon_hours values ($1,$2,'10:00','20:00')", [s, d]);

  const junior = await id("insert into levels (name, rank) values ('DEMO Level 1',1) returning id", []);
  const senior = await id("insert into levels (name, rank) values ('DEMO Level 2',2) returning id", []);

  const cat = async (name: string, sort: number) => id("insert into service_categories (name, sort) values ($1,$2) returning id", [name, sort]);
  const cut = await cat("DEMO Cuts", 1);
  const colour = await cat("DEMO Colour", 2);
  const treat = await cat("DEMO Treatments", 3);

  const svc = async (slug: string, name: string, category: string, p1: number, d1: number, p2: number, d2: number, extra: { strand?: boolean; consult?: boolean } = {}) => {
    const s = await id(
      "insert into services (slug, category_id, name, requires_strand_test, is_consultation) values ($1,$2,$3,$4,$5) returning id",
      [slug, category, name, !!extra.strand, !!extra.consult],
    );
    await c.query("insert into service_prices values ($1,$2,$3,$4),($1,$5,$6,$7)", [s, junior, p1 * 100, d1, senior, p2 * 100, d2]);
    return s;
  };
  const s1 = await svc("demo-cut", "DEMO Cut & style", cut, 1000, 45, 1800, 60);
  const s2 = await svc("demo-colour", "DEMO Global colour", colour, 2000, 90, 3500, 120);
  const s3 = await svc("demo-straightening", "DEMO Ammonia-free straightening", treat, 6000, 180, 9000, 180, { strand: true });
  const s4 = await svc("consultation", "DEMO Consultation & strand test", treat, 0, 30, 0, 30, { consult: true });

  const artist = async (name: string, level: string, days: [string, number][], svcs: string[]) => {
    const a = await id("insert into artists (name, level_id) values ($1,$2) returning id", [name, level]);
    for (const [salon, wd] of days) await c.query("insert into artist_schedules (artist_id, salon_id, weekday, starts, ends) values ($1,$2,$3,'10:00','19:00')", [a, salon, wd]);
    for (const s of svcs) await c.query("insert into artist_services values ($1,$2)", [a, s]);
  };
  await artist("DEMO Artist 1", senior, [[salonA, 0], [salonA, 2], [salonA, 3], [salonB, 4], [salonB, 5], [salonA, 6]], [s1, s2, s3, s4]);
  await artist("DEMO Artist 2", junior, [[salonA, 0], [salonA, 2], [salonA, 3], [salonA, 4], [salonA, 5], [salonA, 6]], [s1, s2, s4]);
  await artist("DEMO Artist 3", junior, [[salonB, 0], [salonB, 2], [salonB, 3], [salonB, 4], [salonB, 5], [salonB, 6]], [s1, s3, s4]);

  const prod = async (slug: string, brand: string, name: string, size: string, category: string, concerns: string[], price: number, stock: number) =>
    c.query("insert into products (slug, brand, name, size, category, concerns, price_paise, stock) values ($1,$2,$3,$4,$5,$6,$7,$8)", [
      slug, brand, name, size, category, concerns, price * 100, stock,
    ]);
  await prod("demo-shampoo", "DEMO Brand A", "DEMO Repair shampoo", "250 ml", "Shampoo", ["Damage", "Dryness"], 1200, 12);
  await prod("demo-mask", "DEMO Brand A", "DEMO Hydrating mask", "200 ml", "Mask", ["Dryness"], 1800, 2);
  await prod("demo-oil", "DEMO Brand B", "DEMO Hair oil", "100 ml", "Oil", ["Frizz", "Shine"], 2500, 0);
  await prod("demo-serum", "DEMO Brand C", "DEMO Smoothing serum", "50 ml", "Styling", ["Frizz"], 1500, 8);

  await c.query("insert into offers (title, body, ends_on) values ('DEMO offer — replace in Admin', 'Edit or delete this in Admin → Offers.', (now() + interval '30 days')::date)");
  console.log("Demo data loaded. Remove it with: npm run seed:demo -- --remove");
}

(async () => {
  await c.connect();
  try {
    await c.query("begin");
    if (process.argv.includes("--remove")) await remove();
    else await seed();
    await c.query("commit");
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    await c.end();
  }
})();
