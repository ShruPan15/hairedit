import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { assertSalon, staffOrLogin, str } from "@/lib/admin";
import { salons, salonServices } from "@/lib/catalog";
import { availableSlots, BookingError, createBooking, eligibleArtists, hasPassedStrandTest } from "@/lib/booking";
import { normaliseTarget } from "@/lib/auth";
import { one } from "@/lib/db";
import { istDay, istToDate } from "@/lib/time";
import { inr } from "@/lib/money";

export const metadata: Metadata = { title: "Admin · Add booking", robots: { index: false } };

async function addBooking(form: FormData) {
  "use server";
  const u = await staffOrLogin();
  const salonId = str(form, "salon");
  assertSalon(u, salonId);
  const phone = normaliseTarget(str(form, "phone"));
  const name = str(form, "name");
  const back = `/admin/bookings/new?${new URLSearchParams({ salon: salonId, service: str(form, "service"), artist: str(form, "artist"), date: str(form, "date"), time: str(form, "time") })}`;
  if (!name || phone?.kind !== "phone") redirect(back + "&error=" + encodeURIComponent("Add the client's name and a valid mobile number."));
  const client = await one<{ id: string }>(
    "insert into users (phone, name) values ($1, $2) on conflict (phone) do update set name = coalesce(users.name, excluded.name) returning id",
    [phone.value, name],
  );
  let id: string;
  try {
    const b = await createBooking({
      clientId: client!.id, clientName: name, clientPhone: phone.value, salonId, serviceId: str(form, "service"), artistId: str(form, "artist"),
      startsAt: istToDate(str(form, "date"), str(form, "time")), policyAccepted: false,
      source: str(form, "source") === "phone" ? "phone" : "walk_in", notes: str(form, "notes") || undefined,
    });
    id = b.id;
  } catch (e) {
    redirect(back + "&error=" + encodeURIComponent(e instanceof BookingError ? e.message : "Could not add the booking."));
  }
  void id;
  redirect(`/admin?salon=${salonId}&date=${str(form, "date")}`);
}

export default async function NewBooking({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await staffOrLogin();
  const sp = await searchParams;
  const all = await salons();
  const visible = u.role === "owner" ? all : all.filter((s) => s.id === u.salon_id);
  const salon = visible.find((s) => s.id === sp.salon) ?? visible[0];
  const svcs = salon ? await salonServices(salon.id) : [];
  const service = svcs.find((s) => s.id === sp.service);
  const artists = salon && service ? await eligibleArtists(salon.id, service.id) : [];
  const artist = sp.artist === "any" ? "any" : artists.find((a) => a.id === sp.artist);
  const date = sp.date ?? istDay(new Date());
  const slots = salon && service && artist ? await availableSlots({ salonId: salon.id, serviceId: service.id, artistId: artist === "any" ? null : artist.id, day: date }) : [];
  const phoneClient = sp.phone ? normaliseTarget(sp.phone) : null;
  const locked = service?.requires_strand_test;
  const clientOk = locked && phoneClient?.kind === "phone"
    ? await one<{ id: string }>("select id from users where phone = $1", [phoneClient.value]).then((c) => (c ? hasPassedStrandTest(c.id) : false))
    : null;
  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ salon: salon?.id, service: service?.id, artist: artist === "any" ? "any" : artist?.id, date, ...patch })) if (v) p.set(k, v);
    return `/admin/bookings/new?${p}`;
  };

  return (
    <>
      <h1 className="admin-h">Add a walk-in or phone booking</h1>
      {sp.error && <p className="alert alert-error" role="alert">{sp.error}</p>}
      <form action="/admin/bookings/new" className="admin-card admin-grid">
        <div className="field"><label htmlFor="salon">Salon</label>
          <select id="salon" name="salon" className="select" defaultValue={salon?.id}>{visible.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div className="field"><label htmlFor="service">Service</label>
          <select id="service" name="service" className="select" defaultValue={service?.id ?? ""}><option value="">Choose…</option>{svcs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div className="field"><label htmlFor="artist">Artist</label>
          <select id="artist" name="artist" className="select" defaultValue={artist === "any" ? "any" : artist?.id ?? ""}><option value="">Choose…</option><option value="any">Any available</option>{artists.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.level} · {inr(a.price_paise)}</option>)}</select></div>
        <div className="field"><label htmlFor="date">Date</label><input id="date" type="date" name="date" className="input" defaultValue={date} /></div>
        <button className="btn btn-dark">Show times</button>
      </form>
      {locked && <p className="alert alert-info">{service!.name} needs a completed consultation and passed strand test on the client&rsquo;s record. It will be refused otherwise.{clientOk === false ? " This client doesn't have one yet." : ""}</p>}
      {service && artist && (
        slots.length ? (
          <div className="admin-card">
            <h2 className="h3">Free times</h2>
            <div className="times">{slots.map((s) => <Link key={s.time} className="time" aria-current={s.time === sp.time} href={qs({ time: s.time })}>{s.time}</Link>)}</div>
          </div>
        ) : <p className="empty-state">No free times for that choice on this day.</p>
      )}
      {sp.time && service && artist && (
        <form action={addBooking} className="admin-card form-grid">
          <h2 className="h3">Client details — {date} at {sp.time}</h2>
          <input type="hidden" name="salon" value={salon!.id} /><input type="hidden" name="service" value={service.id} />
          <input type="hidden" name="artist" value={artist === "any" ? "any" : artist.id} /><input type="hidden" name="date" value={date} /><input type="hidden" name="time" value={sp.time} />
          <div className="form-grid two">
            <div className="field"><label htmlFor="name">Client name</label><input id="name" name="name" className="input" required /></div>
            <div className="field"><label htmlFor="phone">Mobile</label><input id="phone" name="phone" className="input" type="tel" inputMode="tel" required defaultValue={sp.phone} /></div>
          </div>
          <fieldset className="cluster" style={{ border: 0, padding: 0 }}>
            <legend className="label">Booked by</legend>
            <label className="check"><input type="radio" name="source" value="walk_in" defaultChecked /> Walk-in</label>
            <label className="check"><input type="radio" name="source" value="phone" /> Phone</label>
          </fieldset>
          <div className="field"><label htmlFor="notes">Notes</label><input id="notes" name="notes" className="input" /></div>
          <p className="hint">No online deposit is taken for walk-in and phone bookings.</p>
          <button className="btn btn-gold">Add booking</button>
        </form>
      )}
    </>
  );
}
