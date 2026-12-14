import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { bool, int, opt, ownerOnly, rupees, slugify, str } from "@/lib/admin";
import { q, tx } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { depositFor } from "@/lib/rules";
import { inr } from "@/lib/money";

export const metadata: Metadata = { title: "Admin · Services", robots: { index: false } };

const back = (msg: string, ok = false) => redirect(`/admin/services?${ok ? "ok" : "error"}=${encodeURIComponent(msg)}`);

async function saveLevel(form: FormData) {
  "use server";
  await ownerOnly();
  const id = opt(form, "id");
  const name = str(form, "name");
  if (!name) back("Level name is required.");
  try {
    if (id) await q("update levels set name=$2, rank=$3 where id=$1", [id, name, int(form, "rank") ?? 0]);
    else await q("insert into levels (name, rank) values ($1,$2)", [name, int(form, "rank") ?? 0]);
  } catch {
    back("That level name already exists.");
  }
  revalidatePath("/", "layout");
  back("Saved.", true);
}

async function saveCategory(form: FormData) {
  "use server";
  await ownerOnly();
  const id = opt(form, "id");
  const name = str(form, "name");
  if (!name) back("Category name is required.");
  try {
    if (id) await q("update service_categories set name=$2, sort=$3 where id=$1", [id, name, int(form, "sort") ?? 0]);
    else await q("insert into service_categories (name, sort) values ($1,$2)", [name, int(form, "sort") ?? 0]);
  } catch {
    back("That category already exists.");
  }
  revalidatePath("/", "layout");
  back("Saved.", true);
}

async function saveService(form: FormData) {
  "use server";
  await ownerOnly();
  const id = opt(form, "id");
  const name = str(form, "name");
  const category = str(form, "category");
  if (!name || !category) back("Service name and category are required.");
  const levels = await q<{ id: string; name: string }>("select id, name from levels");
  let error: string | null = null;
  try {
    await tx(async (c) => {
      const vals = [name, slugify(str(form, "slug") || name), category, opt(form, "description"), bool(form, "requires_strand_test"), bool(form, "is_consultation"), bool(form, "active"), int(form, "sort") ?? 0];
      const sid = id
        ? (await c.query("update services set name=$2, slug=$3, category_id=$4, description=$5, requires_strand_test=$6, is_consultation=$7, active=$8, sort=$9 where id=$1 returning id", [id, ...vals])).rows[0].id
        : (await c.query("insert into services (name, slug, category_id, description, requires_strand_test, is_consultation, active, sort) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id", vals)).rows[0].id;
      await c.query("delete from service_prices where service_id = $1", [sid]);
      for (const l of levels) {
        const price = rupees(form, `price_${l.id}`);
        const dur = int(form, `dur_${l.id}`);
        if (price === null && !dur) continue;
        if (price === null || !dur || dur <= 0) throw new Error(`${l.name}: enter both a price and a duration in minutes.`);
        await c.query("insert into service_prices values ($1,$2,$3,$4)", [sid, l.id, price, dur]);
      }
    });
  } catch (e) {
    error = /duplicate key/.test((e as Error).message) ? "That web address (slug) is already used." : (e as Error).message;
  }
  if (error) back(error);
  revalidatePath("/", "layout");
  back("Saved.", true);
}

export default async function Services({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  await ownerOnly();
  const sp = await searchParams;
  const [levels, cats, services, prices, settings] = await Promise.all([
    q<{ id: string; name: string; rank: number }>("select id, name, rank from levels order by rank"),
    q<{ id: string; name: string; sort: number }>("select id, name, sort from service_categories order by sort, name"),
    q<{ id: string; name: string; slug: string; category_id: string; description: string | null; requires_strand_test: boolean; is_consultation: boolean; active: boolean; sort: number }>(
      "select id, name, slug, category_id, description, requires_strand_test, is_consultation, active, sort from services order by active desc, sort, name",
    ),
    q<{ service_id: string; level_id: string; price_paise: number; duration_min: number }>("select * from service_prices"),
    getSettings(),
  ]);

  const serviceForm = (s?: (typeof services)[number]) => {
    const k = s?.id ?? "new";
    return (
      <form action={saveService} className="stack">
        {s && <input type="hidden" name="id" value={s.id} />}
        <div className="admin-grid">
          <div className="field"><label htmlFor={`n-${k}`}>Name</label><input id={`n-${k}`} name="name" className="input" defaultValue={s?.name} required /></div>
          <div className="field"><label htmlFor={`c-${k}`}>Category</label>
            <select id={`c-${k}`} name="category" className="select" defaultValue={s?.category_id ?? ""} required><option value="" disabled>Choose…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="field"><label htmlFor={`sl-${k}`}>Web address (slug)</label><input id={`sl-${k}`} name="slug" className="input" defaultValue={s?.slug} /></div>
          <div className="field"><label htmlFor={`so-${k}`}>Order</label><input id={`so-${k}`} name="sort" type="number" className="input" defaultValue={s?.sort ?? 0} /></div>
        </div>
        <div className="field"><label htmlFor={`d-${k}`}>Description (optional)</label><textarea id={`d-${k}`} name="description" className="textarea" style={{ minHeight: "4rem" }} defaultValue={s?.description ?? ""} /></div>
        <div className="cluster">
          <label className="check"><input type="checkbox" name="active" defaultChecked={s?.active ?? true} /> Bookable</label>
          <label className="check"><input type="checkbox" name="requires_strand_test" defaultChecked={s?.requires_strand_test} /> Needs passed strand test (e.g. straightening)</label>
          <label className="check"><input type="checkbox" name="is_consultation" defaultChecked={s?.is_consultation} /> This is the free consultation &amp; strand test</label>
        </div>
        <div className="table-wrap"><table className="table admin-table">
          <thead><tr><th>Level</th><th>Price (₹)</th><th>Minutes</th><th>Deposit</th></tr></thead>
          <tbody>{levels.map((l) => {
            const p = prices.find((x) => x.service_id === s?.id && x.level_id === l.id);
            const dep = p ? depositFor(p.price_paise, settings.deposit_threshold_paise, settings.deposit_percent) : 0;
            return (
              <tr key={l.id}>
                <td>{l.name}</td>
                <td><input name={`price_${l.id}`} className="input" inputMode="decimal" defaultValue={p ? p.price_paise / 100 : ""} aria-label={`${l.name} price in rupees`} /></td>
                <td><input name={`dur_${l.id}`} className="input" type="number" min={5} step={5} defaultValue={p?.duration_min ?? ""} aria-label={`${l.name} duration in minutes`} /></td>
                <td>{p ? (dep ? inr(dep) : "None") : "—"}</td>
              </tr>
            );
          })}</tbody>
        </table></div>
        <p className="hint">Leave a level blank if artists at that level don&rsquo;t offer this service. Use 0 for free.</p>
        <button className="btn btn-dark btn-sm" style={{ justifySelf: "start" }}>{s ? "Save service" : "Add service"}</button>
      </form>
    );
  };

  return (
    <>
      <h1 className="admin-h">Services &amp; prices</h1>
      {sp.error && <p className="alert alert-error" role="alert">{sp.error}</p>}
      {sp.ok && <p className="alert alert-ok" role="status">{sp.ok}</p>}
      <p className="hint">
        Deposit: {settings.deposit_percent}% for prices strictly above {settings.deposit_threshold_paise === null ? "the threshold (not set yet — see Settings)" : inr(settings.deposit_threshold_paise)}.
      </p>

      <section className="admin-card">
        <h2 className="h3">Artist levels</h2>
        {levels.map((l) => (
          <form key={l.id} action={saveLevel} className="admin-grid"><input type="hidden" name="id" value={l.id} />
            <div className="field"><label htmlFor={`ln-${l.id}`}>Name</label><input id={`ln-${l.id}`} name="name" className="input" defaultValue={l.name} /></div>
            <div className="field"><label htmlFor={`lr-${l.id}`}>Rank (higher = more senior)</label><input id={`lr-${l.id}`} name="rank" type="number" className="input" defaultValue={l.rank} /></div>
            <button className="btn btn-outline btn-sm">Save</button>
          </form>
        ))}
        <form action={saveLevel} className="admin-grid">
          <div className="field"><label htmlFor="ln-new">New level</label><input id="ln-new" name="name" className="input" placeholder="e.g. Senior stylist" /></div>
          <div className="field"><label htmlFor="lr-new">Rank</label><input id="lr-new" name="rank" type="number" className="input" defaultValue={levels.length + 1} /></div>
          <button className="btn btn-dark btn-sm">Add level</button>
        </form>
      </section>

      <section className="admin-card">
        <h2 className="h3">Categories</h2>
        {cats.map((c) => (
          <form key={c.id} action={saveCategory} className="admin-grid"><input type="hidden" name="id" value={c.id} />
            <div className="field"><label htmlFor={`cn-${c.id}`}>Name</label><input id={`cn-${c.id}`} name="name" className="input" defaultValue={c.name} /></div>
            <div className="field"><label htmlFor={`cs-${c.id}`}>Order</label><input id={`cs-${c.id}`} name="sort" type="number" className="input" defaultValue={c.sort} /></div>
            <button className="btn btn-outline btn-sm">Save</button>
          </form>
        ))}
        <form action={saveCategory} className="admin-grid">
          <div className="field"><label htmlFor="cn-new">New category</label><input id="cn-new" name="name" className="input" placeholder="e.g. Colour" /></div>
          <div className="field"><label htmlFor="cs-new">Order</label><input id="cs-new" name="sort" type="number" className="input" defaultValue={cats.length + 1} /></div>
          <button className="btn btn-dark btn-sm">Add category</button>
        </form>
      </section>

      {services.map((s) => (
        <details key={s.id} className="admin-card">
          <summary className="h3" style={{ cursor: "pointer" }}>{s.name}{!s.active && " (not bookable)"}</summary>
          {serviceForm(s)}
        </details>
      ))}
      {levels.length > 0 && cats.length > 0 && <section className="admin-card"><h2 className="h3">Add a service</h2>{serviceForm()}</section>}
    </>
  );
}
