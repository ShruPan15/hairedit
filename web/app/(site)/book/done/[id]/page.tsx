import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { bookingById, forMessage } from "@/lib/bookings-view";
import { getSettings } from "@/lib/settings";
import { clickToChat, messages } from "@/lib/whatsapp";
import { inr } from "@/lib/money";
import { formatDateLong, formatTime } from "@/lib/time";
import { durationLabel } from "@/lib/catalog";
import { Icon } from "@/components/Icons";
import { PageHead, T } from "@/components/Todo";
import { TODO } from "@/lib/site";

export const metadata: Metadata = { title: "Booking confirmed", robots: { index: false } };

export default async function Done({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect(`/sign-in?next=/book/done/${id}`);
  const b = /^[0-9a-f-]{36}$/.test(id) ? await bookingById(id) : null;
  if (!b || b.client_id !== user.id) notFound();
  if (b.status === "held") redirect(`/pay/booking/${id}`);
  const s = await getSettings();
  const wa = clickToChat.link(s.whatsapp_number, messages.bookingFromClient(forMessage(b)));

  return (
    <div className="wrap page" style={{ maxWidth: 720 }}>
      <PageHead eyebrow={`Booking ${b.code}`} title={b.status === "confirmed" ? "You're booked" : `Booking ${b.status}`} lede="Your time is reserved by our website. We look forward to seeing you." />
      <div className="card stack-sm">
        <dl className="totals">
          <dt>Booking ID</dt><dd>{b.code}</dd>
          <dt>Salon</dt><dd>{b.salon}</dd>
          <dt>Service</dt><dd>{b.service}</dd>
          <dt>Artist</dt><dd>{b.artist} ({b.level})</dd>
          <dt>Date</dt><dd>{formatDateLong(b.starts_at)}</dd>
          <dt>Time</dt><dd>{formatTime(b.starts_at)} · {durationLabel(b.duration_min)}</dd>
          <dt>Price</dt><dd>{b.price_paise === 0 ? "Free" : inr(b.price_paise)}</dd>
          {b.deposit_paise > 0 && <><dt>Deposit paid</dt><dd>{inr(b.deposit_paise)}</dd></>}
        </dl>
      </div>
      <div className="stack" style={{ marginTop: "var(--s4)" }}>
        {wa ? (
          <a className="btn btn-gold" href={wa} target="_blank" rel="noopener"><Icon name="whatsapp" size={20} /> Send these details on WhatsApp</a>
        ) : <p><T v={TODO("WhatsApp number — set in Admin → Settings")} /></p>}
        <p className="hint">Optional — this only opens a chat with the details written for you. Your booking is already reserved.</p>
        <div className="btn-row">
          <Link className="btn btn-outline" href="/account">View or change in your account</Link>
          <Link className="link-arrow" href={`/locations#${b.salon_slug}`}>Directions <Icon name="arrow" size={18} /></Link>
        </div>
        <p className="muted">Free cancellation or rescheduling up to {s.cancel_window_hours} hours before your start time.</p>
      </div>
    </div>
  );
}
