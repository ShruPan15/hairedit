import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { int, opt, ownerOnly, rupees, str } from "@/lib/admin";
import { q } from "@/lib/db";
import { getSettings, setSetting } from "@/lib/settings";
import { hashPassword } from "@/lib/auth";
import { salons } from "@/lib/catalog";
import { inr } from "@/lib/money";

export const metadata: Metadata = { title: "Admin · Settings", robots: { index: false } };

const back = (msg: string, ok = false) => redirect(`/admin/settings?${ok ? "ok" : "error"}=${encodeURIComponent(msg)}`);

async function saveBusiness(form: FormData) {
  "use server";
  await ownerOnly();
  const wa = opt(form, "whatsapp_number");
  if (wa && wa.replace(/\D/g, "").length < 10) back("WhatsApp number needs the country code, e.g. +91 98765 43210.");
  const email = opt(form, "contact_email");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) back("Contact email doesn't look right.");
  const social = str(form, "social_links").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const [label, url] = l.split("|").map((s) => s.trim());
    return { label, url };
  });
  if (social.some((s) => !s.label || !/^https:\/\//.test(s.url ?? ""))) back("Social links: one per line as  Instagram | https://instagram.com/…");
  await setSetting("whatsapp_number", wa);
  await setSetting("contact_email", email);
  await setSetting("social_links", social);
  revalidatePath("/", "layout");
  back("Business details saved.", true);
}

async function saveRules(form: FormData) {
  "use server";
  await ownerOnly();
  const pct = (k: string) => { const v = int(form, k); if (v === null || v < 0 || v > 100) back("Percentages must be 0–100."); return v; };
  await setSetting("deposit_threshold_paise", rupees(form, "deposit_threshold"));
  await setSetting("deposit_percent", pct("deposit_percent"));
  await setSetting("member_discount_percent", pct("member_discount_percent"));
  await setSetting("recent_visit_discount_percent", pct("recent_visit_discount_percent"));
  await setSetting("recent_visit_days", Math.max(1, int(form, "recent_visit_days") ?? 30));
  await setSetting("shipping_fee_paise", rupees(form, "shipping_fee"));
  await setSetting("delivery_time_text", opt(form, "delivery_time_text"));
  const rw = int(form, "return_window_days");
  await setSetting("return_window_days", rw === null ? null : Math.max(0, rw));
  revalidatePath("/", "layout");
  back("Prices and rules saved.", true);
}

async function saveStaff(form: FormData) {
  "use server";
  const me = await ownerOnly();
  const id = opt(form, "id");
  const email = str(form, "email").toLowerCase();
  const role = str(form, "role") === "owner" ? "owner" : "staff";
  const salonId = role === "staff" ? opt(form, "salon_id") : null;
  const pw = str(form, "password");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) back("Staff email is required.");
  if (role === "staff" && !salonId) back("Choose the salon this staff member manages.");
  if (pw && pw.length < 10) back("Passwords need at least 10 characters.");
  if (id === me.id && role !== "owner") back("You can't remove your own owner access.");
  const hash = pw ? await hashPassword(pw) : null;
  try {
    if (id) {
      await q("update users set name=$2, email=$3, role=$4, salon_id=$5, password_hash=coalesce($6, password_hash) where id=$1 and role in ('staff','owner')", [id, opt(form, "name"), email, role, salonId, hash]);
      if (hash) await q("update sessions set expires_at = now() where user_id = $1 and user_id <> $2", [id, me.id]);
    } else {
      if (!hash) back("Set a password for the new account.");
      await q("insert into users (name, email, role, salon_id, password_hash) values ($1,$2,$3,$4,$5)", [opt(form, "name"), email, role, salonId, hash]);
    }
  } catch (e) {
    if (/duplicate key/.test((e as Error).message)) back("That email already has an account.");
    throw e;
  }
  back("Staff account saved.", true);
}

async function removeStaff(form: FormData) {
  "use server";
  const me = await ownerOnly();
  const id = str(form, "id");
  if (id === me.id) back("You can't remove your own account.");
  // Turn the account back into a plain client account and sign it out everywhere.
  await q("update users set role='client', salon_id=null, password_hash=null where id=$1 and role='staff'", [id]);
  await q("update sessions set expires_at = now() where user_id = $1", [id]);
  back("Staff access removed.", true);
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  await ownerOnly();
  const sp = await searchParams;
  const [s, allSalons, staff] = await Promise.all([
    getSettings(),
    salons(),
    q<{ id: string; name: string | null; email: string; role: string; salon_id: string | null }>("select id, name, email, role, salon_id from users where role in ('staff','owner') order by role desc, email"),
  ]);
  const r = (p: number | null) => (p === null ? "" : String(p / 100));
  const salonSelect = (id: string, v: string | null) => (
    <select id={id} name="salon_id" className="select" defaultValue={v ?? ""}><option value="">— (owner: all salons)</option>{allSalons.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
  );
  return (
    <>
      <h1 className="admin-h">Settings &amp; staff</h1>
      {sp.error && <p className="alert alert-error" role="alert">{sp.error}</p>}
      {sp.ok && <p className="alert alert-ok" role="status">{sp.ok}</p>}

      <section className="admin-card">
        <h2 className="h3">Business details</h2>
        <form action={saveBusiness} className="stack">
          <div className="admin-grid">
            <div className="field"><label htmlFor="wa">WhatsApp business number</label><input id="wa" name="whatsapp_number" className="input" inputMode="tel" defaultValue={s.whatsapp_number ?? ""} placeholder="+91 …" /></div>
            <div className="field"><label htmlFor="em">Contact email</label><input id="em" name="contact_email" type="email" className="input" defaultValue={s.contact_email ?? ""} /></div>
          </div>
          <div className="field">
            <label htmlFor="so">Social links (one per line: Name | https://…)</label>
            <textarea id="so" name="social_links" className="textarea" style={{ minHeight: "5rem" }} defaultValue={s.social_links.map((l) => `${l.label} | ${l.url}`).join("\n")} />
          </div>
          <button className="btn btn-dark btn-sm" style={{ justifySelf: "start" }}>Save details</button>
        </form>
      </section>

      <section className="admin-card">
        <h2 className="h3">Deposits, discounts &amp; delivery</h2>
        <form action={saveRules} className="stack">
          <div className="admin-grid">
            <div className="field"><label htmlFor="th">Deposit threshold (₹)</label><input id="th" name="deposit_threshold" inputMode="decimal" className="input" defaultValue={r(s.deposit_threshold_paise)} /><span className="hint">Services priced strictly above this take a deposit. Empty = no deposits.</span></div>
            <div className="field"><label htmlFor="dp">Deposit %</label><input id="dp" name="deposit_percent" type="number" min={0} max={100} className="input" defaultValue={s.deposit_percent} /></div>
            <div className="field"><label htmlFor="md">Member discount %</label><input id="md" name="member_discount_percent" type="number" min={0} max={100} className="input" defaultValue={s.member_discount_percent} /></div>
            <div className="field"><label htmlFor="rv">Recent-visit discount %</label><input id="rv" name="recent_visit_discount_percent" type="number" min={0} max={100} className="input" defaultValue={s.recent_visit_discount_percent} /></div>
            <div className="field"><label htmlFor="rd">Recent visit = within (days)</label><input id="rd" name="recent_visit_days" type="number" min={1} className="input" defaultValue={s.recent_visit_days} /></div>
            <div className="field"><label htmlFor="sf">Shipping fee within India (₹)</label><input id="sf" name="shipping_fee" inputMode="decimal" className="input" defaultValue={r(s.shipping_fee_paise)} /><span className="hint">Empty = delivery not offered yet (pickup only).</span></div>
            <div className="field"><label htmlFor="dt">Delivery time</label><input id="dt" name="delivery_time_text" className="input" defaultValue={s.delivery_time_text ?? ""} placeholder="e.g. 3–5 working days" /></div>
            <div className="field"><label htmlFor="rw">Return window (days)</label><input id="rw" name="return_window_days" type="number" min={0} className="input" defaultValue={s.return_window_days ?? ""} /></div>
          </div>
          <p className="hint">Now: deposit {s.deposit_threshold_paise === null ? "off" : `${s.deposit_percent}% above ${inr(s.deposit_threshold_paise)}`} · discounts {s.member_discount_percent}% / {s.recent_visit_discount_percent}% (never combined) · free cancellation window {s.cancel_window_hours} h · payment hold {s.hold_minutes} min.</p>
          <button className="btn btn-dark btn-sm" style={{ justifySelf: "start" }}>Save rules</button>
        </form>
      </section>

      <section className="admin-card">
        <h2 className="h3">Staff accounts</h2>
        <p className="hint">Salon staff see only their own salon. Owners see everything.</p>
        {staff.map((u) => (
          <details key={u.id} className="admin-card">
            <summary style={{ cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center" }}>{u.name ?? u.email} · {u.role === "owner" ? "Owner" : `Staff — ${allSalons.find((x) => x.id === u.salon_id)?.name ?? "no salon"}`}</summary>
            <form action={saveStaff} className="admin-grid">
              <input type="hidden" name="id" value={u.id} />
              <div className="field"><label htmlFor={`n-${u.id}`}>Name</label><input id={`n-${u.id}`} name="name" className="input" defaultValue={u.name ?? ""} /></div>
              <div className="field"><label htmlFor={`e-${u.id}`}>Email</label><input id={`e-${u.id}`} name="email" type="email" className="input" defaultValue={u.email} required /></div>
              <div className="field"><label htmlFor={`r-${u.id}`}>Role</label><select id={`r-${u.id}`} name="role" className="select" defaultValue={u.role}><option value="staff">Salon staff</option><option value="owner">Owner</option></select></div>
              <div className="field"><label htmlFor={`s-${u.id}`}>Salon</label>{salonSelect(`s-${u.id}`, u.salon_id)}</div>
              <div className="field"><label htmlFor={`p-${u.id}`}>New password (optional)</label><input id={`p-${u.id}`} name="password" type="password" autoComplete="new-password" className="input" /></div>
              <button className="btn btn-dark btn-sm">Save</button>
            </form>
            {u.role === "staff" && <form action={removeStaff}><input type="hidden" name="id" value={u.id} /><button className="btn btn-outline btn-sm">Remove staff access</button></form>}
          </details>
        ))}
        <h3 className="h3">Add a staff account</h3>
        <form action={saveStaff} className="admin-grid">
          <div className="field"><label htmlFor="n-new">Name</label><input id="n-new" name="name" className="input" /></div>
          <div className="field"><label htmlFor="e-new">Email</label><input id="e-new" name="email" type="email" className="input" required /></div>
          <div className="field"><label htmlFor="r-new">Role</label><select id="r-new" name="role" className="select" defaultValue="staff"><option value="staff">Salon staff</option><option value="owner">Owner</option></select></div>
          <div className="field"><label htmlFor="s-new">Salon</label>{salonSelect("s-new", null)}</div>
          <div className="field"><label htmlFor="p-new">Password (10+ characters)</label><input id="p-new" name="password" type="password" autoComplete="new-password" className="input" required /></div>
          <button className="btn btn-dark btn-sm">Add</button>
        </form>
      </section>
    </>
  );
}
