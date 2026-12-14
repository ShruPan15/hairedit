import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertSalon, bool, opt, ownerOnly, slugify, staffOrLogin, str } from "@/lib/admin";
import { q, tx } from "@/lib/db";
import { WEEKDAYS } from "@/lib/catalog";

export const metadata: Metadata = { title: "Admin · Salons", robots: { index: false } };

async function saveSalon(form: FormData) {
  "use server";
  await ownerOnly();
  const id = opt(form, "id");
  const name = str(form, "name");
  if (!name) redirect("/admin/salons?error=" + encodeURIComponent("Salon name is required."));
  const vals = [name, slugify(str(form, "slug") || name), opt(form, "address"), opt(form, "map_url"), embedSrc(opt(form, "map_embed_url")), opt(form, "phone"), bool(form, "active")];
  try {
    if (id) await q("update salons set name=$2, slug=$3, address=$4, map_url=$5, map_embed_url=$6, phone=$7, active=$8 where id=$1", [id, ...vals]);
    else await q("insert into salons (name, slug, address, map_url, map_embed_url, phone, active) values ($1,$2,$3,$4,$5,$6,$7)", vals);
  } catch {
    redirect("/admin/salons?error=" + encodeURIComponent("That web address (slug) is already used by another salon."));
  }
  revalidatePath("/", "layout");
  redirect("/admin/salons?ok=1");
}

/** Accepts either the iframe code Google Maps gives, or just its src URL. Only Google Maps embeds are allowed. */
function embedSrc(v: string | null) {
  if (!v) return null;
  const m = v.match(/src="([^"]+)"/);
  const src = m ? m[1] : v;
  return /^https:\/\/(www\.)?google\.com\/maps\/embed/.test(src) ? src : null;
}

async function saveHours(form: FormData) {
  "use server";
  const u = await staffOrLogin();
  const salonId = str(form, "salonId");
  assertSalon(u, salonId);
  await tx(async (c) => {
    await c.query("delete from salon_hours where salon_id = $1", [salonId]);
    for (let d = 0; d < 7; d++) {
      if (!bool(form, `open${d}`)) continue;
      const o = str(form, `opens${d}`), cl = str(form, `closes${d}`);
      if (o && cl && cl > o) await c.query("insert into salon_hours values ($1,$2,$3,$4)", [salonId, d, o, cl]);
    }
  });
  revalidatePath("/", "layout");
  redirect("/admin/salons?ok=1#s-" + salonId);
}

async function addClosure(form: FormData) {
  "use server";
  const u = await staffOrLogin();
  const salonId = str(form, "salonId");
  assertSalon(u, salonId);
  const day = str(form, "day");
  if (/^\d{4}-\d{2}-\d{2}$/.test(day)) await q("insert into salon_closures (salon_id, day, reason) values ($1,$2,$3) on conflict do nothing", [salonId, day, opt(form, "reason")]);
  revalidatePath("/admin/salons");
  redirect("/admin/salons?ok=1#s-" + salonId);
}

async function removeClosure(form: FormData) {
  "use server";
  const u = await staffOrLogin();
  const salonId = str(form, "salonId");
  assertSalon(u, salonId);
  await q("delete from salon_closures where id = $1 and salon_id = $2", [str(form, "id"), salonId]);
  revalidatePath("/admin/salons");
}

export default async function Salons({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const u = await staffOrLogin();
  const sp = await searchParams;
  const owner = u.role === "owner";
  const list = await q<{ id: string; name: string; slug: string; address: string | null; map_url: string | null; map_embed_url: string | null; phone: string | null; active: boolean }>(
    "select id, name, slug, address, map_url, map_embed_url, phone, active from salons where ($1::uuid is null or id = $1) order by sort, name",
    [owner ? null : u.salon_id],
  );
  const hours = await q<{ salon_id: string; weekday: number; opens: string; closes: string }>("select salon_id, weekday, to_char(opens,'HH24:MI') opens, to_char(closes,'HH24:MI') closes from salon_hours");
  const closures = await q<{ id: string; salon_id: string; day: string; reason: string | null }>("select id, salon_id, to_char(day,'YYYY-MM-DD') as day, reason from salon_closures where day >= current_date - 1 order by day");

  return (
    <>
      <h1 className="admin-h">{owner ? "Salons, hours & holidays" : "Salon hours & holidays"}</h1>
      {sp.error && <p className="alert alert-error" role="alert">{sp.error}</p>}
      {sp.ok && <p className="alert alert-ok" role="status">Saved.</p>}
      {list.map((s) => (
        <section key={s.id} id={`s-${s.id}`} className="admin-card">
          <h2 className="h3">{s.name}{!s.active && " (hidden)"}</h2>
          {owner && <SalonForm s={s} />}
          <form action={saveHours} className="stack-sm">
            <input type="hidden" name="salonId" value={s.id} />
            <h3 className="label">Opening hours</h3>
            <div className="table-wrap"><table className="table admin-table">
              <thead><tr><th>Day</th><th>Open</th><th>Opens</th><th>Closes</th></tr></thead>
              <tbody>{WEEKDAYS.map((d, i) => {
                const h = hours.find((x) => x.salon_id === s.id && x.weekday === i);
                return (
                  <tr key={d}>
                    <td>{d}</td>
                    <td><label className="check"><input type="checkbox" name={`open${i}`} defaultChecked={!!h} /><span className="sr-only">Open on {d}</span></label></td>
                    <td><input type="time" name={`opens${i}`} className="input" defaultValue={h?.opens ?? "10:00"} aria-label={`${d} opens`} /></td>
                    <td><input type="time" name={`closes${i}`} className="input" defaultValue={h?.closes ?? "19:00"} aria-label={`${d} closes`} /></td>
                  </tr>
                );
              })}</tbody>
            </table></div>
            <button className="btn btn-dark btn-sm" style={{ justifySelf: "start" }}>Save hours</button>
          </form>
          <div className="stack-sm">
            <h3 className="label">Holidays &amp; closed days</h3>
            <ul className="stack-sm">
              {closures.filter((c) => c.salon_id === s.id).map((c) => (
                <li key={c.id} className="cluster">
                  <span>{c.day}{c.reason ? ` — ${c.reason}` : ""}</span>
                  <form action={removeClosure}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="salonId" value={s.id} /><button className="btn btn-outline btn-sm">Remove</button></form>
                </li>
              ))}
            </ul>
            <form action={addClosure} className="admin-grid">
              <input type="hidden" name="salonId" value={s.id} />
              <div className="field"><label htmlFor={`cd-${s.id}`}>Date</label><input id={`cd-${s.id}`} type="date" name="day" className="input" required /></div>
              <div className="field"><label htmlFor={`cr-${s.id}`}>Reason (optional)</label><input id={`cr-${s.id}`} name="reason" className="input" /></div>
              <button className="btn btn-outline btn-sm">Add closed day</button>
            </form>
            <p className="hint">Existing bookings on a closed day are not cancelled automatically — check the Today screen for that date.</p>
          </div>
        </section>
      ))}
      {owner && (
        <section className="admin-card">
          <h2 className="h3">Add a salon</h2>
          <SalonForm />
        </section>
      )}
    </>
  );
}

function SalonForm({ s }: { s?: { id: string; name: string; slug: string; address: string | null; map_url: string | null; map_embed_url: string | null; phone: string | null; active: boolean } }) {
  const k = s?.id ?? "new";
  return (
    <form action={saveSalon} className="admin-grid">
      {s && <input type="hidden" name="id" value={s.id} />}
      <div className="field"><label htmlFor={`n-${k}`}>Name</label><input id={`n-${k}`} name="name" className="input" defaultValue={s?.name} required /></div>
      <div className="field"><label htmlFor={`sl-${k}`}>Web address (slug)</label><input id={`sl-${k}`} name="slug" className="input" defaultValue={s?.slug} placeholder="e.g. bandra" /></div>
      <div className="field"><label htmlFor={`a-${k}`}>Address</label><input id={`a-${k}`} name="address" className="input" defaultValue={s?.address ?? ""} /></div>
      <div className="field"><label htmlFor={`p-${k}`}>Phone</label><input id={`p-${k}`} name="phone" className="input" defaultValue={s?.phone ?? ""} /></div>
      <div className="field"><label htmlFor={`m-${k}`}>Directions link (Google Maps)</label><input id={`m-${k}`} name="map_url" className="input" type="url" defaultValue={s?.map_url ?? ""} /></div>
      <div className="field"><label htmlFor={`e-${k}`}>Map embed (Google Maps → Share → Embed)</label><input id={`e-${k}`} name="map_embed_url" className="input" defaultValue={s?.map_embed_url ?? ""} /></div>
      <label className="check"><input type="checkbox" name="active" defaultChecked={s?.active ?? true} /> Show on website</label>
      <button className="btn btn-dark btn-sm">{s ? "Save details" : "Add salon"}</button>
    </form>
  );
}
