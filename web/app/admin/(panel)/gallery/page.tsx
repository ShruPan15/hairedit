import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertSalon, bool, opt, staffOrLogin, str } from "@/lib/admin";
import { q } from "@/lib/db";
import { saveImage, smallOf } from "@/lib/storage";
import { salons, services } from "@/lib/catalog";

export const metadata: Metadata = { title: "Admin · Gallery", robots: { index: false } };

type Photo = { id: string; image_path: string; alt: string; caption: string | null; service_id: string | null; salon_id: string | null; client_consent: boolean; published: boolean; consent_at: string | null };

async function upload(form: FormData) {
  "use server";
  const u = await staffOrLogin();
  const salonId = u.role === "owner" ? opt(form, "salon_id") : u.salon_id;
  assertSalon(u, salonId);
  const file = form.get("image");
  const alt = str(form, "alt");
  if (!(file instanceof File) || file.size === 0 || !alt) redirect("/admin/gallery?error=" + encodeURIComponent("Choose a photo and describe it (alt text)."));
  const consent = bool(form, "consent");
  const publish = consent && bool(form, "publish");
  const path = await saveImage("gallery", file as File);
  await q(
    `insert into gallery_photos (image_path, alt, caption, service_id, salon_id, client_consent, consent_recorded_by, consent_recorded_at, published)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [path, alt, opt(form, "caption"), opt(form, "service_id"), salonId, consent, consent ? u.id : null, consent ? new Date() : null, publish],
  );
  revalidatePath("/gallery");
  redirect("/admin/gallery?ok=1");
}

async function update(form: FormData) {
  "use server";
  const u = await staffOrLogin();
  const id = str(form, "id");
  const row = (await q<{ salon_id: string | null }>("select salon_id from gallery_photos where id = $1", [id]))[0];
  if (!row) return;
  assertSalon(u, row.salon_id);
  const consent = bool(form, "consent");
  // Publishing needs consent; the database trigger also unpublishes whenever consent is removed.
  const publish = consent && bool(form, "publish");
  await q(
    `update gallery_photos set alt=$2, caption=$3, service_id=$4, client_consent=$5, published=$6,
       consent_recorded_by = case when $5 and not client_consent then $7::uuid else consent_recorded_by end,
       consent_recorded_at = case when $5 and not client_consent then now() else consent_recorded_at end
     where id=$1`,
    [id, str(form, "alt") || "Hair Edit client photo", opt(form, "caption"), opt(form, "service_id"), consent, publish, u.id],
  );
  revalidatePath("/gallery");
  revalidatePath("/admin/gallery");
}

async function remove(form: FormData) {
  "use server";
  const u = await staffOrLogin();
  const id = str(form, "id");
  const row = (await q<{ salon_id: string | null }>("select salon_id from gallery_photos where id = $1", [id]))[0];
  if (!row) return;
  assertSalon(u, row.salon_id);
  await q("delete from gallery_photos where id = $1", [id]);
  revalidatePath("/gallery");
  revalidatePath("/admin/gallery");
}

export default async function GalleryAdmin({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const u = await staffOrLogin();
  const sp = await searchParams;
  const owner = u.role === "owner";
  const [allSalons, svc, photos] = await Promise.all([
    salons(),
    services(),
    q<Photo>(
      `select id, image_path, alt, caption, service_id, salon_id, client_consent, published, to_char(consent_recorded_at at time zone 'Asia/Kolkata','DD Mon YYYY') consent_at
       from gallery_photos where ($1::uuid is null or salon_id = $1) order by created_at desc`,
      [owner ? null : u.salon_id],
    ),
  ]);
  const salonName = (id: string | null) => allSalons.find((s) => s.id === id)?.name ?? "—";
  const svcOptions = svc.map((s) => <option key={s.id} value={s.id}>{s.name}</option>);
  return (
    <>
      <h1 className="admin-h">Gallery &amp; consent</h1>
      {sp.error && <p className="alert alert-error" role="alert">{sp.error}</p>}
      {sp.ok && <p className="alert alert-ok" role="status">Photo uploaded.</p>}
      <p className="alert alert-info">Only upload Hair Edit&rsquo;s own photos of real work. A photo appears on the site only when the client&rsquo;s consent is ticked <em>and</em> it is published. Unticking consent hides it immediately, everywhere.</p>

      <section className="admin-card">
        <h2 className="h3">Upload a photo</h2>
        <form action={upload} className="stack">
          <div className="admin-grid">
            <div className="field"><label htmlFor="g-img">Photo</label><input id="g-img" name="image" type="file" accept="image/*" className="input" required /></div>
            <div className="field"><label htmlFor="g-alt">Describe the photo (alt text)</label><input id="g-alt" name="alt" className="input" required placeholder="Shoulder-length layered cut on wavy hair" /></div>
            <div className="field"><label htmlFor="g-cap">Caption (optional)</label><input id="g-cap" name="caption" className="input" /></div>
            <div className="field"><label htmlFor="g-svc">Service</label><select id="g-svc" name="service_id" className="select"><option value="">—</option>{svcOptions}</select></div>
            {owner ? (
              <div className="field"><label htmlFor="g-sal">Salon</label><select id="g-sal" name="salon_id" className="select">{allSalons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
            ) : <p className="muted">Salon: {salonName(u.salon_id)}</p>}
          </div>
          <label className="check"><input type="checkbox" name="consent" /> The client has given consent for this photo to be shown publicly</label>
          <label className="check"><input type="checkbox" name="publish" /> Publish now (only if consent is ticked)</label>
          <button className="btn btn-dark btn-sm" style={{ justifySelf: "start" }}>Upload</button>
        </form>
      </section>

      {photos.length === 0 ? <p className="muted">No photos yet.</p> : (
        <div className="admin-photos">
          {photos.map((p) => (
            <article key={p.id} className="admin-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/media/${smallOf(p.image_path)}?admin=1`} alt={p.alt} loading="lazy" width={320} height={400} style={{ width: "100%", height: "auto", aspectRatio: "4/5", objectFit: "cover", background: "var(--tan-soft)" }} />
              <p>
                <span className={`badge ${p.published ? "badge-in" : ""}`}>{p.published ? "Published" : "Hidden"}</span>{" "}
                <span className={`badge ${p.client_consent ? "badge-in" : "badge-out"}`}>{p.client_consent ? `Consent ${p.consent_at ?? ""}` : "No consent"}</span>
              </p>
              <p className="muted">{salonName(p.salon_id)}</p>
              <form action={update} className="stack">
                <input type="hidden" name="id" value={p.id} />
                <div className="field"><label htmlFor={`a-${p.id}`}>Alt text</label><input id={`a-${p.id}`} name="alt" className="input" defaultValue={p.alt} /></div>
                <div className="field"><label htmlFor={`c-${p.id}`}>Caption</label><input id={`c-${p.id}`} name="caption" className="input" defaultValue={p.caption ?? ""} /></div>
                <div className="field"><label htmlFor={`s-${p.id}`}>Service</label><select id={`s-${p.id}`} name="service_id" className="select" defaultValue={p.service_id ?? ""}><option value="">—</option>{svcOptions}</select></div>
                <label className="check"><input type="checkbox" name="consent" defaultChecked={p.client_consent} /> Client consent</label>
                <label className="check"><input type="checkbox" name="publish" defaultChecked={p.published} /> Published</label>
                <button className="btn btn-dark btn-sm">Save</button>
              </form>
              <form action={remove}><input type="hidden" name="id" value={p.id} /><button className="btn btn-outline btn-sm">Delete photo</button></form>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
