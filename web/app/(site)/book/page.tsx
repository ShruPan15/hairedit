import Link from "next/link";
import type { Metadata } from "next";
import { salons, salonServices, durationLabel, WEEKDAYS } from "@/lib/catalog";
import { availableSlots, eligibleArtists, hasPassedStrandTest } from "@/lib/booking";
import { one } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { depositFor } from "@/lib/rules";
import { inr } from "@/lib/money";
import { addDays, istDay, istToDate, weekdayOf } from "@/lib/time";
import { currentUser } from "@/lib/auth";
import { PageHead, T } from "@/components/Todo";
import { TODO } from "@/lib/site";
import { SignInForm } from "@/components/SignInForm";
import { DetailsForm } from "./DetailsForm";

export const metadata: Metadata = { title: "Book", description: "Book a Hair Edit appointment online." };

type SP = { salon?: string; service?: string; artist?: string; date?: string; time?: string; error?: string };
const STEPS = ["Salon", "Service", "Artist", "Date & time", "Details", "Deposit", "Done"];

export default async function BookPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [salonList, settings, user] = await Promise.all([salons(), getSettings(), currentUser()]);

  const salon = salonList.find((s) => s.slug === sp.salon) ?? (salonList.length === 1 ? salonList[0] : undefined);
  const svcList = salon ? await salonServices(salon.id) : [];
  const service =
    svcList.find((s) => s.slug === sp.service) ??
    (sp.service === "consultation" && salon
      ? await one<{ id: string; slug: string; name: string; category: string; requires_strand_test: boolean }>(
          "select s.id, s.slug, s.name, c.name category, s.requires_strand_test from services s join service_categories c on c.id = s.category_id where s.is_consultation and s.active and s.id = any($1) limit 1",
          [svcList.map((x) => x.id)],
        )
      : null);
  const artists = salon && service ? await eligibleArtists(salon.id, service.id) : [];
  const artist = sp.artist === "any" ? "any" : artists.find((a) => a.id === sp.artist);
  const today = istDay(new Date());
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) && sp.date >= today ? sp.date : undefined;
  const slots =
    salon && service && artist && date
      ? await availableSlots({ salonId: salon.id, serviceId: service.id, artistId: artist === "any" ? null : artist.id, day: date })
      : [];
  const slot = sp.time ? slots.find((s) => s.time === sp.time) : undefined;
  const locked = service?.requires_strand_test ? !(user && (await hasPassedStrandTest(user.id))) : false;

  // What the summary shows: a chosen artist's level decides price; "any" shows the range.
  const priced = artist === "any" ? artists.filter((a) => !slot || slot.artistIds.includes(a.id)) : artist ? [artist] : artists;
  const prices = priced.map((a) => a.price_paise);
  const durs = priced.map((a) => a.duration_min);
  const minP = prices.length ? Math.min(...prices) : null;
  const maxP = prices.length ? Math.max(...prices) : null;
  const deposits = priced.map((a) => depositFor(a.price_paise, settings.deposit_threshold_paise, settings.deposit_percent));

  const stepIndex = !salon ? 0 : !service ? 1 : !artist ? 2 : !date || !slot ? 3 : 4;

  const link = (patch: Partial<SP>) => {
    const next: SP = { salon: salon?.slug, service: service?.slug, artist: artist === "any" ? "any" : artist?.id, date, time: slot?.time, ...patch };
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v);
    return `/book?${p}`;
  };

  return (
    <div className="wrap page">
      <PageHead eyebrow="Book" title="Book an appointment" />
      <div className="progress" aria-label={`Step ${stepIndex + 1} of ${STEPS.length}: ${STEPS[stepIndex]}`}>
        <div className="progress-bar"><span style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }} /></div>
        <div className="progress-steps">{STEPS.map((s, i) => <span key={s} className={i === stepIndex ? "on" : ""}>{i + 1}. {s}</span>)}</div>
      </div>
      {sp.error && <p className="alert alert-error" role="alert" style={{ marginBottom: "var(--s3)" }}>{sp.error}</p>}

      <div className="book-layout">
        <section aria-labelledby="step-h" className="stack">
          {stepIndex === 0 && (
            <>
              <h2 id="step-h" className="h3">Choose a salon</h2>
              {salonList.length ? (
                <div className="choice-list">
                  {salonList.map((s) => (
                    <Link key={s.id} className="choice" href={`/book?salon=${s.slug}${sp.service ? `&service=${sp.service}` : ""}`}>
                      <span><strong>{s.name}</strong><br /><span className="meta">{s.address ?? ""}</span></span><span aria-hidden="true">→</span>
                    </Link>
                  ))}
                </div>
              ) : <div className="empty-state"><p className="muted">Online booking opens once our salons are added. <T v={TODO("Salons — add in Admin")} /></p></div>}
            </>
          )}

          {stepIndex === 1 && (
            <>
              <h2 id="step-h" className="h3">Choose a service</h2>
              {svcList.length === 0 && <p className="empty-state">No services are bookable at this salon yet.</p>}
              <div className="choice-list">
                {svcList.map((s) => (
                  <Link key={s.id} className="choice" href={link({ service: s.slug, artist: undefined, date: undefined, time: undefined })}>
                    <span><strong>{s.name}</strong><br /><span className="meta">{s.category}{s.requires_strand_test ? " · needs a passed strand test" : ""}</span></span>
                    <span aria-hidden="true">→</span>
                  </Link>
                ))}
              </div>
            </>
          )}

          {stepIndex >= 2 && locked && (
            <div className="alert alert-info stack-sm" role="status">
              <strong>{service!.name} is unlocked after a consultation and passed strand test.</strong>
              <span>
                {user ? "We don't have a passed strand test on your account yet." : "Sign in if you've already had your strand test."} The consultation and strand test are free.
              </span>
              <div className="btn-row">
                <Link className="btn btn-dark btn-sm" href={`/book?salon=${salon!.slug}&service=consultation`}>Book a free consultation</Link>
                {!user && <Link className="btn btn-outline btn-sm" href={`/sign-in?next=${encodeURIComponent(link({}))}`}>Sign in</Link>}
              </div>
            </div>
          )}

          {stepIndex === 2 && !locked && (
            <>
              <h2 id="step-h" className="h3">Choose an artist</h2>
              {artists.length === 0 ? <p className="empty-state">No artist offers this service at this salon yet.</p> : (
                <div className="choice-list">
                  <Link className="choice" href={link({ artist: "any", time: undefined })}>
                    <span><strong>Any available artist</strong><br /><span className="meta">Most times to choose from</span></span>
                    <span>{minP !== null && (minP === maxP ? inr(minP) : `${inr(minP)}–${inr(maxP!)}`)}</span>
                  </Link>
                  {artists.map((a) => (
                    <Link key={a.id} className="choice" href={link({ artist: a.id, time: undefined })}>
                      <span><strong>{a.name}</strong><br /><span className="meta">{a.level} · {durationLabel(a.duration_min)}</span></span>
                      <span>{a.price_paise === 0 ? "Free" : inr(a.price_paise)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}

          {stepIndex === 3 && !locked && (
            <>
              <h2 id="step-h" className="h3">Choose a date and time</h2>
              <nav className="days" aria-label="Dates">
                {Array.from({ length: 21 }, (_, i) => addDays(today, i)).map((d) => {
                  const wd = weekdayOf(d);
                  return (
                    <Link key={d} className="day" aria-current={d === date} href={link({ date: d, time: undefined })}>
                      <small>{WEEKDAYS[wd].slice(0, 3)}</small>
                      <strong>{Number(d.slice(8))}</strong>
                      <small>{new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}</small>
                    </Link>
                  );
                })}
              </nav>
              {!date ? <p className="muted">Pick a date to see available times.</p> : slots.length ? (
                <div className="times" role="list" aria-label="Available times">
                  {slots.map((s) => <Link role="listitem" key={s.time} className="time" href={link({ time: s.time })}>{fmt12(s.time)}</Link>)}
                </div>
              ) : <p className="empty-state">No times left on this day. Please try another date{artist !== "any" ? " or any available artist" : ""}.</p>}
            </>
          )}

          {stepIndex === 4 && !locked && (
            <>
              <h2 id="step-h" className="h3">Your details</h2>
              {!user ? (
                <div className="stack">
                  <p className="muted">Sign in with your mobile number or email so you can manage this booking. New here? This creates your free member account.</p>
                  <SignInForm next={link({})} askName />
                </div>
              ) : (
                <DetailsForm
                  salonId={salon!.id}
                  serviceId={service!.id}
                  artistId={artist === "any" ? "any" : artist!.id}
                  startsAt={istToDate(date!, slot!.time).toISOString()}
                  backTo={link({})}
                  defaultName={user.name ?? ""}
                  defaultPhone={user.phone ?? ""}
                  cancelHours={settings.cancel_window_hours}
                  depositDue={Math.max(...deposits, 0)}
                />
              )}
            </>
          )}
        </section>

        <aside className="summary" aria-label="Booking summary">
          <h2>Your booking</h2>
          <dl>
            <dt>Salon</dt><dd>{salon ? <>{salon.name} · <Link href="/book">change</Link></> : "—"}</dd>
            <dt>Service</dt><dd>{service ? <>{service.name} · <Link href={link({ service: undefined, artist: undefined, date: undefined, time: undefined })}>change</Link></> : "—"}</dd>
            <dt>Artist</dt><dd>{artist === "any" ? "Any available" : artist ? artist.name : "—"}</dd>
            <dt>When</dt><dd>{date && slot ? `${new Date(date + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}, ${fmt12(slot.time)}` : "—"}</dd>
            <dt>Duration</dt><dd>{durs.length ? range(durs, durationLabel) : "—"}</dd>
            <dt className="total">Price</dt><dd className="total">{prices.length ? range(prices, (p) => (p === 0 ? "Free" : inr(p))) : "—"}</dd>
            <dt>Deposit now</dt><dd>{deposits.length ? range(deposits, (d) => (d ? inr(d) : "None")) : "—"}</dd>
          </dl>
          {settings.deposit_threshold_paise === null && <p className="on-dark-muted"><T v={TODO("Deposit threshold not set")} /></p>}
          <p className="on-dark-muted">Free cancellation up to {settings.cancel_window_hours} hours before.</p>
        </aside>
      </div>
    </div>
  );
}

function range(values: number[], f: (n: number) => string) {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return lo === hi ? f(lo) : `${f(lo)} – ${f(hi)}`;
}

function fmt12(t: string) {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
