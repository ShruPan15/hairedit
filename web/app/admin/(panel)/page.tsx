import Link from "next/link";
import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { assertSalon, scopeSalon, staffOrLogin, str } from "@/lib/admin";
import { bookingsForDay, bookingById, forMessage, STATUS_LABEL } from "@/lib/bookings-view";
import { cancelBooking, setBookingStatus } from "@/lib/booking";
import { salons } from "@/lib/catalog";
import { clickToChat, messages } from "@/lib/whatsapp";
import { addDays, istDay, istToDate, formatTime, formatDateLong } from "@/lib/time";
import { inr } from "@/lib/money";
import { q } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Today", robots: { index: false } };

async function statusAction(form: FormData) {
  "use server";
  const u = await staffOrLogin();
  const id = str(form, "id");
  const status = str(form, "status") as "completed" | "no_show" | "cancelled";
  const b = await bookingById(id);
  if (!b) return;
  assertSalon(u, b.salon_id);
  if (status === "cancelled") {
    // Staff cancellation follows the same rule: refund only inside the free window.
    await cancelBooking(id, null, new Date(), true).catch(() => setBookingStatus(id, "cancelled"));
  } else if (["completed", "no_show"].includes(status)) {
    await setBookingStatus(id, status);
  }
  revalidatePath("/admin");
}

export default async function Today({ searchParams }: { searchParams: Promise<{ date?: string; salon?: string; error?: string }> }) {
  const u = await staffOrLogin();
  const sp = await searchParams;
  const all = await salons();
  const visible = u.role === "owner" ? all : all.filter((s) => s.id === u.salon_id);
  const salonId = scopeSalon(u, sp.salon ?? visible[0]?.id) ?? visible[0]?.id ?? null;
  const day = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : istDay(new Date());
  const list = salonId ? await bookingsForDay(istToDate(day, "00:00"), istToDate(addDays(day, 1), "00:00"), salonId) : [];
  const waNumber = (b: (typeof list)[number]) => b.client_phone;
  const artists = [...new Set(list.map((b) => b.artist))];
  const unpaid = await q<{ n: number }>(
    "select count(*)::int n from orders where status = 'paid' and ($1::uuid is null or pickup_salon_id = $1)",
    [u.role === "owner" ? null : u.salon_id],
  );

  const link = (patch: { date?: string; salon?: string }) => `/admin?${new URLSearchParams({ date: patch.date ?? day, ...(salonId ? { salon: patch.salon ?? salonId } : {}) })}`;

  return (
    <>
      {sp.error && <p className="alert alert-error" role="alert">{sp.error}</p>}
      {!visible.length && <p className="alert alert-info">{u.role === "owner" ? <>No salons yet. <Link href="/admin/salons">Add your first salon</Link>.</> : "Your account isn't linked to a salon yet. Ask the owner."}</p>}
      <div className="admin-bar">
        <div>
          <h1 className="admin-h">{formatDateLong(istToDate(day, "12:00"))}</h1>
          <p className="muted">{list.filter((b) => b.status !== "cancelled").length} bookings{unpaid[0]?.n ? <> · <Link href="/admin/orders">{unpaid[0].n} paid orders to prepare</Link></> : null}</p>
        </div>
        <div className="cluster">
          <Link className="btn btn-outline btn-sm" href={link({ date: addDays(day, -1) })} aria-label="Previous day">←</Link>
          <Link className="btn btn-outline btn-sm" href={link({ date: istDay(new Date()) })}>Today</Link>
          <Link className="btn btn-outline btn-sm" href={link({ date: addDays(day, 1) })} aria-label="Next day">→</Link>
          <form className="cluster" action="/admin">
            <label className="sr-only" htmlFor="d">Date</label>
            <input id="d" type="date" name="date" defaultValue={day} className="input" style={{ width: 170 }} />
            {visible.length > 1 && (
              <>
                <label className="sr-only" htmlFor="s">Salon</label>
                <select id="s" name="salon" defaultValue={salonId ?? ""} className="select" style={{ width: 200 }}>
                  {visible.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </>
            )}
            <button className="btn btn-dark btn-sm">Show</button>
          </form>
          <Link className="btn btn-gold btn-sm" href={`/admin/bookings/new?salon=${salonId ?? ""}&date=${day}`}>Add walk-in / phone booking</Link>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="empty-state">No bookings on this day.</p>
      ) : (
        <div className="cal">
          {artists.map((name) => (
            <section key={name} className="cal-col" aria-label={name}>
              <h2 className="h3">{name}</h2>
              {list.filter((b) => b.artist === name).map((b) => {
                const msg = forMessage(b);
                const confirm = clickToChat.link(waNumber(b), messages.confirmation(msg));
                const remind = clickToChat.link(waNumber(b), messages.reminder(msg));
                return (
                  <article key={b.id} className={`cal-item st-${b.status}`}>
                    <strong>{formatTime(b.starts_at)}–{formatTime(b.ends_at)}</strong>
                    <span>{b.service}</span>
                    <span>{b.client_name} {b.client_phone && <a href={`tel:${b.client_phone}`}>{b.client_phone}</a>}</span>
                    <span className="muted">{b.code} · {STATUS_LABEL[b.status]} · {b.price_paise ? inr(b.price_paise) : "Free"}{b.deposit_paise ? ` · deposit ${inr(b.deposit_paise)}` : ""}{b.source !== "web" ? ` · ${b.source.replace("_", "-")}` : ""}</span>
                    {b.notes && <span className="muted">“{b.notes}”</span>}
                    <div className="cal-actions">
                      {confirm && <a className="btn btn-outline" href={confirm} target="_blank" rel="noopener">WhatsApp confirm</a>}
                      {remind && <a className="btn btn-outline" href={remind} target="_blank" rel="noopener">WhatsApp reminder</a>}
                      {!b.client_phone && <span className="hint">No mobile on file</span>}
                      {b.status === "confirmed" && (
                        <>
                          <form action={statusAction}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value="completed" /><button className="btn btn-dark">Completed</button></form>
                          <form action={statusAction}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value="no_show" /><button className="btn btn-outline">No-show</button></form>
                          <form action={statusAction}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value="cancelled" /><button className="btn btn-outline">Cancel</button></form>
                        </>
                      )}
                      {b.client_id && <Link className="btn btn-outline" href={`/admin/clients/${b.client_id}`}>Client</Link>}
                    </div>
                  </article>
                );
              })}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
