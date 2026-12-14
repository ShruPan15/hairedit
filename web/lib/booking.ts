import "server-only";
import type { PoolClient } from "pg";
import { EXCLUSION_VIOLATION, isPgError, one, q, tx, type Db, pool } from "./db";
import { getSettings } from "./settings";
import { depositFor, overlaps, withinFreeWindow } from "./rules";
import { addDays, hhmm, istDay, istTime, istToDate, minutes, weekdayOf } from "./time";
import { provider } from "./payments";

export class BookingError extends Error {
  constructor(public code: "SLOT_TAKEN" | "INVALID" | "LOCKED" | "POLICY" | "WINDOW" | "NOT_FOUND" | "FORBIDDEN", msg: string) {
    super(msg);
  }
}

const LIVE = "('held','confirmed','completed','no_show')";

/** Releases expired payment holds so their slots become bookable again. */
export async function expireHolds(db: Db = pool()) {
  await q("update bookings set status = 'expired', updated_at = now() where status = 'held' and hold_expires_at < now()", [], db);
}

export type EligibleArtist = {
  id: string;
  name: string;
  level: string;
  price_paise: number;
  duration_min: number;
};

/** Artists who work at this salon and perform this service; price and duration follow their level. */
export async function eligibleArtists(salonId: string, serviceId: string, db: Db = pool()): Promise<EligibleArtist[]> {
  return q<EligibleArtist>(
    `select a.id, a.name, l.name as level, sp.price_paise, sp.duration_min
       from artists a
       join levels l on l.id = a.level_id
       join artist_services asv on asv.artist_id = a.id and asv.service_id = $2
       join service_prices sp on sp.service_id = $2 and sp.level_id = a.level_id
      where a.active and exists (select 1 from artist_schedules s where s.artist_id = a.id and s.salon_id = $1)
      order by l.rank desc, a.name`,
    [salonId, serviceId],
    db,
  );
}

type DayWindow = { artist: EligibleArtist; from: number; to: number };

/** For one IST day: each eligible artist's bookable window (salon hours ∩ artist schedule), or none. */
async function dayWindows(salonId: string, serviceId: string, day: string, artistId: string | null, db: Db): Promise<DayWindow[]> {
  const wd = weekdayOf(day);
  const closed = await one("select 1 from salon_closures where salon_id = $1 and day = $2", [salonId, day], db);
  if (closed) return [];
  const hours = await one<{ opens: string; closes: string }>("select opens::text, closes::text from salon_hours where salon_id = $1 and weekday = $2", [salonId, wd], db);
  if (!hours) return [];
  const artists = (await eligibleArtists(salonId, serviceId, db)).filter((a) => !artistId || a.id === artistId);
  if (!artists.length) return [];
  const sched = await q<{ artist_id: string; starts: string; ends: string }>(
    "select artist_id, starts::text, ends::text from artist_schedules where salon_id = $1 and weekday = $2 and artist_id = any($3)",
    [salonId, wd, artists.map((a) => a.id)],
    db,
  );
  return sched.map((s) => ({
    artist: artists.find((a) => a.id === s.artist_id)!,
    from: Math.max(minutes(hours.opens), minutes(s.starts)),
    to: Math.min(minutes(hours.closes), minutes(s.ends)),
  }));
}

/** Busy intervals (minutes from IST midnight) per artist on that day, across ALL salons. */
async function busy(artistIds: string[], day: string, excludeBookingId: string | null, db: Db) {
  const start = istToDate(day, "00:00");
  const end = istToDate(addDays(day, 1), "00:00");
  const rows = await q<{ artist_id: string; starts_at: Date; ends_at: Date }>(
    `select artist_id, starts_at, ends_at from bookings
      where artist_id = any($1) and status in ${LIVE}
        and not (status = 'held' and hold_expires_at < now())
        and starts_at < $3 and ends_at > $2
        and ($4::uuid is null or id <> $4)`,
    [artistIds, start, end, excludeBookingId],
    db,
  );
  const base = start.getTime();
  const map = new Map<string, [number, number][]>();
  for (const r of rows) {
    const a = (r.starts_at.getTime() - base) / 60000;
    const b = (r.ends_at.getTime() - base) / 60000;
    map.set(r.artist_id, [...(map.get(r.artist_id) ?? []), [a, b]]);
  }
  return map;
}

export type Slot = { time: string; artistIds: string[] };

/** Times on `day` where the whole service fits salon hours, the artist's schedule and their free time. */
export async function availableSlots(
  opts: { salonId: string; serviceId: string; artistId: string | null; day: string; excludeBookingId?: string; now?: Date },
  db: Db = pool(),
): Promise<Slot[]> {
  const settings = await getSettings(db);
  const step = settings.slot_step_minutes || 15;
  const now = opts.now ?? new Date();
  const windows = await dayWindows(opts.salonId, opts.serviceId, opts.day, opts.artistId, db);
  if (!windows.length) return [];
  const busyMap = await busy(windows.map((w) => w.artist.id), opts.day, opts.excludeBookingId ?? null, db);
  const slots = new Map<number, string[]>();
  for (const w of windows) {
    const dur = w.artist.duration_min;
    const taken = busyMap.get(w.artist.id) ?? [];
    for (let t = Math.ceil(w.from / step) * step; t + dur <= w.to; t += step) {
      if (istToDate(opts.day, hhmm(t)) <= now) continue;
      if (taken.some(([a, b]) => overlaps(t, t + dur, a, b))) continue;
      slots.set(t, [...(slots.get(t) ?? []), w.artist.id]);
    }
  }
  return [...slots.entries()].sort((a, b) => a[0] - b[0]).map(([t, ids]) => ({ time: hhmm(t), artistIds: ids }));
}

/** Latest consultation record decides: it must be completed with a passed strand test. */
export async function hasPassedStrandTest(clientId: string, db: Db = pool()): Promise<boolean> {
  const r = await one<{ consultation_completed: boolean; strand_test: string }>(
    "select consultation_completed, strand_test from consultations where client_id = $1 order by recorded_at desc limit 1",
    [clientId],
    db,
  );
  return !!r && r.consultation_completed && r.strand_test === "pass";
}

type Service = { id: string; name: string; active: boolean; requires_strand_test: boolean };

async function loadService(serviceId: string, db: Db) {
  const s = await one<Service>("select id, name, active, requires_strand_test from services where id = $1", [serviceId], db);
  if (!s || !s.active) throw new BookingError("INVALID", "That service is not available.");
  return s;
}

/** Checks that `start` is a valid slot start for this artist (hours, schedule, closures, future). */
async function assertFits(c: Db, salonId: string, serviceId: string, artistId: string, start: Date, now: Date) {
  const day = istDay(start);
  const windows = await dayWindows(salonId, serviceId, day, artistId, c);
  const w = windows[0];
  if (!w) throw new BookingError("INVALID", "That artist isn't available at this salon on that day.");
  const t = minutes(istTime(start));
  if (start <= now || t < w.from || t + w.artist.duration_min > w.to) {
    throw new BookingError("INVALID", "That time doesn't fit the salon's hours or the artist's schedule.");
  }
  return w.artist;
}

export type CreateBookingInput = {
  clientId: string;
  clientName: string;
  clientPhone: string | null;
  salonId: string;
  serviceId: string;
  artistId: string | "any";
  startsAt: Date;
  policyAccepted: boolean;
  source?: "web" | "walk_in" | "phone";
  notes?: string;
  now?: Date;
};

export type CreatedBooking = { id: string; code: string; status: string; deposit_paise: number; hold_expires_at: Date | null };

/**
 * Creates a booking. With a deposit due it is HELD for `hold_minutes` until payment succeeds;
 * otherwise it is confirmed straight away. Overlaps are rejected by the database constraint.
 */
export async function createBooking(input: CreateBookingInput): Promise<CreatedBooking> {
  const now = input.now ?? new Date();
  const source = input.source ?? "web";
  if (source === "web" && !input.policyAccepted) throw new BookingError("POLICY", "Please accept the cancellation policy.");

  return tx(async (c) => {
    await expireHolds(c);
    const settings = await getSettings(c);
    const service = await loadService(input.serviceId, c);
    if (service.requires_strand_test && !(await hasPassedStrandTest(input.clientId, c))) {
      throw new BookingError("LOCKED", `${service.name} needs a completed consultation and a passed strand test first.`);
    }

    let candidates: string[];
    if (input.artistId === "any") {
      const slots = await availableSlots({ salonId: input.salonId, serviceId: input.serviceId, artistId: null, day: istDay(input.startsAt), now }, c);
      candidates = slots.find((s) => s.time === istTime(input.startsAt))?.artistIds ?? [];
      if (!candidates.length) throw new BookingError("SLOT_TAKEN", "That time was just taken. Please choose another.");
    } else {
      candidates = [input.artistId];
    }

    for (const artistId of candidates) {
      const artist = await assertFits(c, input.salonId, input.serviceId, artistId, input.startsAt, now);
      const deposit = source === "web" ? depositFor(artist.price_paise, settings.deposit_threshold_paise, settings.deposit_percent) : 0;
      const held = deposit > 0;
      const ends = new Date(input.startsAt.getTime() + artist.duration_min * 60_000);
      await c.query("savepoint try_artist");
      try {
        const row = await one<CreatedBooking>(
          `insert into bookings (client_id, client_name, client_phone, salon_id, artist_id, service_id, starts_at, ends_at,
                                 price_paise, duration_min, deposit_paise, status, hold_expires_at, source, policy_accepted_at, notes)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, case when $13 then now() + make_interval(mins => $14) end, $15,
                   case when $16 then now() end, $17)
           returning id, code, status, deposit_paise, hold_expires_at`,
          [
            input.clientId, input.clientName, input.clientPhone, input.salonId, artistId, input.serviceId, input.startsAt, ends,
            artist.price_paise, artist.duration_min, deposit, held ? "held" : "confirmed", held, settings.hold_minutes, source,
            input.policyAccepted, input.notes ?? null,
          ],
          c,
        );
        await c.query("release savepoint try_artist");
        return row!;
      } catch (e) {
        await c.query("rollback to savepoint try_artist");
        if (!isPgError(e, EXCLUSION_VIOLATION)) throw e;
      }
    }
    throw new BookingError("SLOT_TAKEN", "That time was just taken. Please choose another.");
  });
}

/** Opens a deposit payment for a held booking. */
export async function startDepositPayment(bookingId: string, clientId: string) {
  const b = await one<{ id: string; code: string; deposit_paise: number; status: string; client_id: string }>(
    "select id, code, deposit_paise, status, client_id from bookings where id = $1",
    [bookingId],
  );
  if (!b || b.client_id !== clientId) throw new BookingError("NOT_FOUND", "Booking not found.");
  if (b.status !== "held" || b.deposit_paise <= 0) throw new BookingError("INVALID", "This booking has no deposit due.");
  const p = provider();
  const existing = await one<{ provider_order_id: string }>(
    "select provider_order_id from payments where kind = 'booking' and ref_id = $1 and status = 'created' and provider = $2 order by created_at desc limit 1",
    [b.id, p.name],
  );
  if (existing) return { orderId: existing.provider_order_id, amountPaise: b.deposit_paise, provider: p.name, keyId: p.publicKey(), code: b.code };
  const { orderId } = await p.createOrder(b.deposit_paise, b.code);
  await q("insert into payments (kind, ref_id, provider, provider_order_id, amount_paise, status) values ('booking', $1, $2, $3, $4, 'created')", [
    b.id, p.name, orderId, b.deposit_paise,
  ]);
  return { orderId, amountPaise: b.deposit_paise, provider: p.name, keyId: p.publicKey(), code: b.code };
}

/**
 * Confirms a payment after verifying its signature on the server. Works for bookings and orders.
 * If a booking's hold lapsed and the slot was taken meanwhile, the deposit is refunded automatically.
 */
export async function confirmPayment(orderId: string, paymentId: string, signature: string) {
  const p = provider();
  if (!p.verify(orderId, paymentId, signature)) throw new BookingError("INVALID", "Payment could not be verified.");
  return confirmVerifiedPayment(orderId, paymentId);
}

/** Only call after the payment was verified (checkout signature or signed webhook). */
export async function confirmVerifiedPayment(orderId: string, paymentId: string) {
  const result = await tx(async (c) => {
    const pay = await one<{ id: string; kind: string; ref_id: string; status: string; amount_paise: number }>(
      "select id, kind, ref_id, status, amount_paise from payments where provider_order_id = $1 for update",
      [orderId],
      c,
    );
    if (!pay) throw new BookingError("NOT_FOUND", "Payment not found.");
    if (pay.status === "paid") return { kind: pay.kind, refId: pay.ref_id, ok: true, alreadyDone: true };
    await c.query("update payments set status = 'paid', provider_payment_id = $2, updated_at = now() where id = $1", [pay.id, paymentId]);

    if (pay.kind === "booking") {
      await c.query("savepoint confirm");
      try {
        const r = await c.query(
          "update bookings set status = 'confirmed', hold_expires_at = null, updated_at = now() where id = $1 and status in ('held','expired')",
          [pay.ref_id],
        );
        await c.query("release savepoint confirm");
        return { kind: "booking", refId: pay.ref_id, ok: (r.rowCount ?? 0) > 0, paymentRowId: pay.id, amount: pay.amount_paise };
      } catch (e) {
        await c.query("rollback to savepoint confirm");
        if (!isPgError(e, EXCLUSION_VIOLATION)) throw e;
        return { kind: "booking", refId: pay.ref_id, ok: false, paymentRowId: pay.id, amount: pay.amount_paise };
      }
    }
    const { confirmOrderPaid } = await import("./shop");
    const ok = await confirmOrderPaid(pay.ref_id, c);
    return { kind: "order", refId: pay.ref_id, ok, paymentRowId: pay.id, amount: pay.amount_paise };
  });

  if (!result.ok && !("alreadyDone" in result)) {
    // Slot or stock was lost while paying: give the money back.
    await refundPayment(result.paymentRowId!, paymentId, result.amount!);
  }
  return result;
}

async function refundPayment(paymentRowId: string, providerPaymentId: string, amount: number) {
  try {
    const { refundId } = await provider().refund(providerPaymentId, amount);
    await q("update payments set status = 'refunded', refund_id = $2, updated_at = now() where id = $1", [paymentRowId, refundId]);
    return true;
  } catch (e) {
    console.error("refund failed", e);
    await q("update payments set status = 'refund_failed', updated_at = now() where id = $1", [paymentRowId]);
    return false;
  }
}

/**
 * Client cancellation. Free (deposit refunded) when at least the cancel window remains;
 * after that the booking is cancelled and the deposit is kept.
 */
export async function cancelBooking(bookingId: string, clientId: string | null, now = new Date(), byStaff = false) {
  const settings = await getSettings();
  const b = await one<{ id: string; client_id: string; status: string; starts_at: Date; deposit_paise: number }>(
    "select id, client_id, status, starts_at, deposit_paise from bookings where id = $1",
    [bookingId],
  );
  if (!b || (!byStaff && b.client_id !== clientId)) throw new BookingError("NOT_FOUND", "Booking not found.");
  if (!["confirmed", "held"].includes(b.status)) throw new BookingError("INVALID", "This booking can't be cancelled.");
  const free = withinFreeWindow(b.starts_at, now, settings.cancel_window_hours);
  await q("update bookings set status = 'cancelled', cancelled_at = $2, updated_at = now() where id = $1", [b.id, now]);

  let refunded = false;
  if (free && b.deposit_paise > 0) {
    const pay = await one<{ id: string; provider_payment_id: string; amount_paise: number }>(
      "select id, provider_payment_id, amount_paise from payments where kind = 'booking' and ref_id = $1 and status = 'paid'",
      [b.id],
    );
    if (pay) {
      refunded = await refundPayment(pay.id, pay.provider_payment_id, pay.amount_paise);
      if (refunded) await q("update bookings set deposit_refunded = true where id = $1", [b.id]);
    }
  }
  return { free, refunded };
}

/** Reschedule within the same free window. The new slot goes through every booking check again. */
export async function rescheduleBooking(bookingId: string, clientId: string, newStart: Date, newArtistId: string | null, now = new Date()) {
  const settings = await getSettings();
  return tx(async (c: PoolClient) => {
    await expireHolds(c);
    const b = await one<{ id: string; client_id: string; status: string; starts_at: Date; salon_id: string; service_id: string; artist_id: string; price_paise: number }>(
      "select id, client_id, status, starts_at, salon_id, service_id, artist_id, price_paise from bookings where id = $1 for update",
      [bookingId],
      c,
    );
    if (!b || b.client_id !== clientId) throw new BookingError("NOT_FOUND", "Booking not found.");
    if (b.status !== "confirmed") throw new BookingError("INVALID", "Only confirmed bookings can be rescheduled.");
    if (!withinFreeWindow(b.starts_at, now, settings.cancel_window_hours)) {
      throw new BookingError("WINDOW", `Bookings can only be moved up to ${settings.cancel_window_hours} hours before the start time.`);
    }
    const artistId = newArtistId ?? b.artist_id;
    const artist = await assertFits(c, b.salon_id, b.service_id, artistId, newStart, now);
    if (artist.price_paise !== b.price_paise) {
      throw new BookingError("INVALID", "That artist's price is different. Please cancel and book again, or choose an artist at the same level.");
    }
    try {
      await c.query("savepoint mv");
      await c.query("update bookings set starts_at = $2, ends_at = $3, artist_id = $4, updated_at = now() where id = $1", [
        b.id, newStart, new Date(newStart.getTime() + artist.duration_min * 60_000), artistId,
      ]);
    } catch (e) {
      await c.query("rollback to savepoint mv");
      if (isPgError(e, EXCLUSION_VIOLATION)) throw new BookingError("SLOT_TAKEN", "That time was just taken. Please choose another.");
      throw e;
    }
    return { ok: true };
  });
}

export async function setBookingStatus(bookingId: string, status: "completed" | "no_show" | "cancelled" | "confirmed") {
  await q("update bookings set status = $2, updated_at = now() where id = $1", [bookingId, status]);
}
