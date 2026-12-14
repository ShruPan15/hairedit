import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { Metadata } from "next";
import { staffOrLogin, str } from "@/lib/admin";
import { one, q } from "@/lib/db";
import { bookingsForClient, STATUS_LABEL } from "@/lib/bookings-view";
import { hasPassedStrandTest } from "@/lib/booking";
import { formatDateLong, formatTime } from "@/lib/time";

export const metadata: Metadata = { title: "Admin · Client", robots: { index: false } };

async function recordConsultation(form: FormData) {
  "use server";
  const u = await staffOrLogin();
  const clientId = str(form, "clientId");
  const strand = str(form, "strand");
  if (!["pass", "fail", "not_done"].includes(strand)) return;
  await q(
    "insert into consultations (client_id, salon_id, consultation_completed, strand_test, notes, recorded_by) values ($1,$2,$3,$4,$5,$6)",
    [clientId, u.salon_id, form.get("completed") === "on", strand, str(form, "notes") || null, u.id],
  );
  revalidatePath(`/admin/clients/${clientId}`);
}

export default async function Client({ params }: { params: Promise<{ id: string }> }) {
  await staffOrLogin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const c = await one<{ name: string | null; phone: string | null; email: string | null }>("select name, phone, email from users where id = $1", [id]);
  if (!c) notFound();
  const [bookings, consults, unlocked] = await Promise.all([
    bookingsForClient(id),
    q<{ consultation_completed: boolean; strand_test: string; notes: string | null; recorded_at: Date; by: string | null; salon: string | null }>(
      "select c.consultation_completed, c.strand_test, c.notes, c.recorded_at, u.name by, s.name salon from consultations c left join users u on u.id = c.recorded_by left join salons s on s.id = c.salon_id where c.client_id = $1 order by c.recorded_at desc",
      [id],
    ),
    hasPassedStrandTest(id),
  ]);
  return (
    <>
      <h1 className="admin-h">{c.name ?? "(no name)"}</h1>
      <p className="muted">{[c.phone, c.email].filter(Boolean).join(" · ")}</p>
      <p className={unlocked ? "alert alert-ok" : "alert alert-info"}>
        Ammonia-free straightening: <strong>{unlocked ? "unlocked (latest record: consultation completed, strand test passed)" : "locked"}</strong>
      </p>

      <form action={recordConsultation} className="admin-card form-grid">
        <h2 className="h3">Record consultation &amp; strand test</h2>
        <input type="hidden" name="clientId" value={id} />
        <label className="check"><input type="checkbox" name="completed" /> Consultation completed</label>
        <fieldset className="cluster" style={{ border: 0, padding: 0 }}>
          <legend className="label">Strand test result</legend>
          <label className="check"><input type="radio" name="strand" value="pass" required /> Passed</label>
          <label className="check"><input type="radio" name="strand" value="fail" /> Failed</label>
          <label className="check"><input type="radio" name="strand" value="not_done" /> Not done</label>
        </fieldset>
        <div className="field"><label htmlFor="notes">Notes</label><textarea id="notes" name="notes" className="textarea" style={{ minHeight: "4rem" }} /></div>
        <button className="btn btn-dark">Save record</button>
        <p className="hint">The most recent record decides. Straightening unlocks only when it shows a completed consultation and a passed strand test.</p>
      </form>

      <section className="admin-card">
        <h2 className="h3">Consultation history</h2>
        {consults.length ? (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Date</th><th>Consultation</th><th>Strand test</th><th>Salon</th><th>By</th><th>Notes</th></tr></thead>
            <tbody>{consults.map((r, i) => <tr key={i}><td>{formatDateLong(r.recorded_at)}</td><td>{r.consultation_completed ? "Completed" : "Not completed"}</td><td>{r.strand_test.replace("_", " ")}</td><td>{r.salon ?? "—"}</td><td>{r.by ?? "—"}</td><td>{r.notes ?? ""}</td></tr>)}</tbody>
          </table></div>
        ) : <p className="muted">None yet.</p>}
      </section>

      <section className="admin-card">
        <h2 className="h3">Bookings</h2>
        {bookings.length ? (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>When</th><th>Service</th><th>Salon</th><th>Artist</th><th>Status</th></tr></thead>
            <tbody>{bookings.map((b) => <tr key={b.id}><td>{formatDateLong(b.starts_at)} {formatTime(b.starts_at)}</td><td>{b.service}</td><td>{b.salon}</td><td>{b.artist}</td><td>{STATUS_LABEL[b.status]}</td></tr>)}</tbody>
          </table></div>
        ) : <p className="muted">None yet.</p>}
      </section>
    </>
  );
}
