import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { bool, opt, ownerOnly, str } from "@/lib/admin";
import { q } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Offers", robots: { index: false } };

async function saveOffer(form: FormData) {
  "use server";
  await ownerOnly();
  const id = opt(form, "id");
  const title = str(form, "title");
  const ends = str(form, "ends_on");
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(ends)) redirect("/admin/offers?error=" + encodeURIComponent("Offer text and end date are required."));
  const link = opt(form, "link");
  if (link && !link.startsWith("/")) redirect("/admin/offers?error=" + encodeURIComponent("Link must be a page on this site, e.g. /shop"));
  const vals = [title, opt(form, "body"), link, ends, bool(form, "active")];
  if (id) await q("update offers set title=$2, body=$3, link=$4, ends_on=$5, active=$6 where id=$1", [id, ...vals]);
  else await q("insert into offers (title, body, link, ends_on, active) values ($1,$2,$3,$4,$5)", vals);
  revalidatePath("/", "layout");
  redirect("/admin/offers?ok=1");
}

async function deleteOffer(form: FormData) {
  "use server";
  await ownerOnly();
  await q("delete from offers where id = $1", [str(form, "id")]);
  revalidatePath("/", "layout");
}

export default async function Offers({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  await ownerOnly();
  const sp = await searchParams;
  const list = await q<{ id: string; title: string; body: string | null; link: string | null; ends_on: string; active: boolean; live: boolean }>(
    "select id, title, body, link, to_char(ends_on,'YYYY-MM-DD') ends_on, active, active and ends_on >= (now() at time zone 'Asia/Kolkata')::date live from offers order by ends_on desc",
  );
  const form = (o?: (typeof list)[number]) => {
    const k = o?.id ?? "new";
    return (
      <form action={saveOffer} className="admin-grid">
        {o && <input type="hidden" name="id" value={o.id} />}
        <div className="field"><label htmlFor={`t-${k}`}>Offer text</label><input id={`t-${k}`} name="title" className="input" defaultValue={o?.title} required placeholder="e.g. 20% off all masks" /></div>
        <div className="field"><label htmlFor={`b-${k}`}>Details (optional)</label><input id={`b-${k}`} name="body" className="input" defaultValue={o?.body ?? ""} /></div>
        <div className="field"><label htmlFor={`l-${k}`}>Link (optional)</label><input id={`l-${k}`} name="link" className="input" defaultValue={o?.link ?? ""} placeholder="/shop" /></div>
        <div className="field"><label htmlFor={`e-${k}`}>Ends on</label><input id={`e-${k}`} name="ends_on" type="date" className="input" defaultValue={o?.ends_on} required /></div>
        <label className="check"><input type="checkbox" name="active" defaultChecked={o?.active ?? true} /> Show</label>
        <button className="btn btn-dark btn-sm">{o ? "Save" : "Add offer"}</button>
      </form>
    );
  };
  return (
    <>
      <h1 className="admin-h">Offers</h1>
      {sp.error && <p className="alert alert-error" role="alert">{sp.error}</p>}
      {sp.ok && <p className="alert alert-ok" role="status">Saved.</p>}
      <p className="hint">Offers appear on the home page and disappear automatically after their end date. Offer text is shown as written; discounts on prices are not applied automatically.</p>
      {list.map((o) => (
        <section key={o.id} className="admin-card">
          <p><span className={`badge ${o.live ? "badge-in" : ""}`}>{o.live ? "Live" : o.active ? "Ended" : "Hidden"}</span></p>
          {form(o)}
          <form action={deleteOffer}><input type="hidden" name="id" value={o.id} /><button className="btn btn-outline btn-sm">Delete</button></form>
        </section>
      ))}
      <section className="admin-card"><h2 className="h3">Add an offer</h2>{form()}</section>
    </>
  );
}
