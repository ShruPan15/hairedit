import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { bookingsForClient, STATUS_LABEL } from "@/lib/bookings-view";
import { getSettings } from "@/lib/settings";
import { withinFreeWindow } from "@/lib/rules";
import { discountFor } from "@/lib/shop";
import { q } from "@/lib/db";
import { inr } from "@/lib/money";
import { formatDateLong, formatTime } from "@/lib/time";
import { PageHead } from "@/components/Todo";
import { cancelAction } from "./actions";
import { signOutAction } from "@/app/auth-actions";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function Account({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/sign-in?next=/account");
  const { msg } = await searchParams;
  const [bookings, settings, disc, orders] = await Promise.all([
    bookingsForClient(user.id),
    getSettings(),
    discountFor(user.id),
    q<{ id: string; code: string; status: string; total_paise: number; created_at: Date; fulfilment: string }>(
      "select id, code, status, total_paise, created_at, fulfilment from orders where user_id = $1 and status <> 'expired' order by created_at desc",
      [user.id],
    ),
  ]);
  const now = new Date();
  const upcoming = bookings.filter((b) => b.starts_at > now && ["confirmed", "held"].includes(b.status)).reverse();
  const past = bookings.filter((b) => !upcoming.includes(b));

  return (
    <div className="wrap page">
      <PageHead eyebrow="Account" title={`Hello${user.name ? `, ${user.name}` : ""}`} lede={user.phone ?? user.email ?? undefined} />
      {msg && <p className="alert alert-ok" role="status" style={{ marginBottom: "var(--s3)" }}>{msg}</p>}

      <section className="card stack-sm" aria-labelledby="mem-h" style={{ marginBottom: "var(--s4)" }}>
        <h2 id="mem-h" className="h3">Member discount: {disc.percent}% off products</h2>
        <p className="muted">
          {disc.tier === "recent_visit"
            ? `You've had a completed visit in the last ${settings.recent_visit_days} days, so you get ${settings.recent_visit_discount_percent}% off.`
            : `Members get ${settings.member_discount_percent}%. After a completed visit, you get ${settings.recent_visit_discount_percent}% for ${settings.recent_visit_days} days.`}{" "}
          Discounts don&rsquo;t add together.
        </p>
      </section>

      <section aria-labelledby="up-h" className="stack" style={{ marginBottom: "var(--s5)" }}>
        <div className="row-between"><h2 id="up-h" className="h2" style={{ fontSize: "2rem" }}>Upcoming</h2><Link className="btn btn-gold btn-sm" href="/book">Book</Link></div>
        {upcoming.length === 0 && <p className="empty-state">No upcoming bookings.</p>}
        {upcoming.map((b) => {
          const free = withinFreeWindow(b.starts_at, now, settings.cancel_window_hours);
          return (
            <article key={b.id} className="booking-card" aria-label={`Booking ${b.code}`}>
              <div className="row-between"><strong>{b.service}</strong><span className="badge">{STATUS_LABEL[b.status]}</span></div>
              <span>{formatDateLong(b.starts_at)}, {formatTime(b.starts_at)} · {b.salon} · {b.artist}</span>
              <span className="muted">{b.code} · {b.price_paise ? inr(b.price_paise) : "Free"}{b.deposit_paise ? ` · deposit ${inr(b.deposit_paise)}` : ""}</span>
              {b.status === "held" ? (
                <Link className="btn btn-dark btn-sm" href={`/pay/booking/${b.id}`}>Pay deposit</Link>
              ) : (
                <>
                  <p className="hint">
                    {free
                      ? `Free to cancel or move until ${settings.cancel_window_hours} hours before.${b.deposit_paise ? " Your deposit would be refunded." : ""}`
                      : `Less than ${settings.cancel_window_hours} hours to go: it can't be moved online${b.deposit_paise ? ", and cancelling keeps the deposit" : ""}.`}
                  </p>
                  <div className="btn-row">
                    {free && <Link className="btn btn-outline btn-sm" href={`/account/reschedule/${b.id}`}>Reschedule</Link>}
                    <details className="confirm">
                      <summary className="btn btn-outline btn-sm">{free ? "Cancel" : "Cancel (deposit kept)"}</summary>
                      <form action={cancelAction} className="stack" style={{ marginTop: "var(--s2)" }}>
                        <input type="hidden" name="id" value={b.id} />
                        <p className="hint">{free ? `Cancel ${b.code}?${b.deposit_paise ? " Your deposit will be refunded in full." : ""}` : `Cancel ${b.code}? The deposit will be kept.`}</p>
                        <button className="btn btn-dark btn-sm">Yes, cancel booking</button>
                      </form>
                    </details>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </section>

      <section aria-labelledby="past-h" className="stack" style={{ marginBottom: "var(--s5)" }}>
        <h2 id="past-h" className="h2" style={{ fontSize: "2rem" }}>Past bookings</h2>
        {past.length === 0 ? <p className="empty-state">Nothing here yet.</p> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Service</th><th>Salon</th><th>Status</th></tr></thead>
              <tbody>{past.map((b) => <tr key={b.id}><td>{formatDateLong(b.starts_at)}</td><td>{b.service}</td><td>{b.salon}</td><td>{STATUS_LABEL[b.status]}{b.deposit_refunded ? " · refunded" : ""}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="ord-h" className="stack" style={{ marginBottom: "var(--s5)" }}>
        <h2 id="ord-h" className="h2" style={{ fontSize: "2rem" }}>Orders</h2>
        {orders.length === 0 ? <p className="empty-state">No orders yet. <Link href="/shop">Visit the shop</Link></p> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>{orders.map((o) => <tr key={o.id}><td><Link href={`/shop/order/${o.id}`}>{o.code}</Link></td><td>{formatDateLong(o.created_at)}</td><td>{inr(o.total_paise)}</td><td>{o.status.replace(/_/g, " ")}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </section>

      <form action={signOutAction}><button className="btn btn-outline">Sign out</button></form>
    </div>
  );
}
