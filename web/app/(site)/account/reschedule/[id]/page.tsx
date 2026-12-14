import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { bookingById } from "@/lib/bookings-view";
import { availableSlots } from "@/lib/booking";
import { addDays, istDay, istToDate, formatDateLong, formatTime, weekdayOf } from "@/lib/time";
import { WEEKDAYS } from "@/lib/catalog";
import { PageHead } from "@/components/Todo";
import { rescheduleAction } from "../../actions";

export const metadata: Metadata = { title: "Reschedule", robots: { index: false } };

export default async function Reschedule({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ date?: string; time?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await currentUser();
  if (!user) redirect(`/sign-in?next=/account/reschedule/${id}`);
  const b = /^[0-9a-f-]{36}$/.test(id) ? await bookingById(id) : null;
  if (!b || b.client_id !== user.id) notFound();
  const today = istDay(new Date());
  const date = sp.date && sp.date >= today ? sp.date : undefined;
  // Same artist keeps the same price; other artists are not offered here to avoid price changes.
  const slots = date ? await availableSlots({ salonId: b.salon_id, serviceId: b.service_id, artistId: b.artist_id, day: date, excludeBookingId: b.id }) : [];
  const chosen = sp.time && slots.find((s) => s.time === sp.time);
  return (
    <div className="wrap page">
      <PageHead eyebrow={`Booking ${b.code}`} title="Move your booking" lede={`${b.service} with ${b.artist} at ${b.salon}. Currently ${formatDateLong(b.starts_at)}, ${formatTime(b.starts_at)}.`} />
      {sp.error && <p className="alert alert-error" role="alert">{sp.error}</p>}
      <div className="stack">
        <nav className="days" aria-label="Dates">
          {Array.from({ length: 21 }, (_, i) => addDays(today, i)).map((d) => (
            <Link key={d} className="day" aria-current={d === date} href={`/account/reschedule/${id}?date=${d}`}>
              <small>{WEEKDAYS[weekdayOf(d)].slice(0, 3)}</small><strong>{Number(d.slice(8))}</strong>
            </Link>
          ))}
        </nav>
        {date && (slots.length ? (
          <div className="times">{slots.map((s) => <Link key={s.time} className="time" aria-current={s.time === sp.time} href={`/account/reschedule/${id}?date=${date}&time=${s.time}`}>{s.time}</Link>)}</div>
        ) : <p className="empty-state">No times with {b.artist} on this day.</p>)}
        {chosen && date && (
          <form action={rescheduleAction} className="card stack-sm">
            <input type="hidden" name="id" value={b.id} />
            <input type="hidden" name="startsAt" value={istToDate(date, chosen.time).toISOString()} />
            <p>Move to <strong>{formatDateLong(istToDate(date, chosen.time))}, {formatTime(istToDate(date, chosen.time))}</strong>?</p>
            <button className="btn btn-dark">Confirm new time</button>
          </form>
        )}
        <Link href="/account" className="link-arrow">Back to account</Link>
      </div>
    </div>
  );
}
