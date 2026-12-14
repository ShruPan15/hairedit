// The "DONE MEANS" checklist, tested against a real Postgres database.
import { beforeAll, describe, expect, it } from "vitest";
import { resetDb } from "./setup-db";
import { seed } from "./fixtures";
import { one, q, pool } from "@/lib/db";
import {
  availableSlots, BookingError, cancelBooking, confirmPayment, createBooking, rescheduleBooking, startDepositPayment,
} from "@/lib/booking";
import { mockSign } from "@/lib/payments";
import { discountFor } from "@/lib/shop";
import { addDays, istToDate, weekdayOf } from "@/lib/time";
import { depositFor, withinFreeWindow } from "@/lib/rules";

let F: Awaited<ReturnType<typeof seed>>;
const salonOfX = () => (weekdayOf(F.day) % 2 ? F.s1 : F.s2);
const base = (over: Partial<Parameters<typeof createBooking>[0]> = {}) => ({
  clientId: F.c1, clientName: "Client", clientPhone: null, salonId: salonOfX(), serviceId: F.atThreshold,
  artistId: F.x, startsAt: istToDate(F.day, "10:00"), policyAccepted: true, ...over,
});

beforeAll(async () => {
  await resetDb();
  F = await seed();
});

describe("1. No double-booking", () => {
  it("two people booking the same artist and time at once: exactly one succeeds", async () => {
    const start = istToDate(F.day, "11:00");
    const results = await Promise.allSettled([
      createBooking(base({ startsAt: start, clientId: F.c1 })),
      createBooking(base({ startsAt: start, clientId: F.c2 })),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const failed = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect((failed.reason as BookingError).code).toBe("SLOT_TAKEN");
  });

  it("10 simultaneous attempts on overlapping times: only one wins", async () => {
    const times = ["13:00", "13:15", "13:30", "13:45", "13:00", "13:15", "13:30", "13:45", "13:00", "13:30"];
    const res = await Promise.allSettled(times.map((t, i) => createBooking(base({ startsAt: istToDate(F.day, t), clientId: i % 2 ? F.c1 : F.c2 }))));
    expect(res.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });

  it("the database itself refuses an overlapping booking for the same artist at ANOTHER salon", async () => {
    const other = salonOfX() === F.s1 ? F.s2 : F.s1;
    await expect(
      q(
        `insert into bookings (client_name, salon_id, artist_id, service_id, starts_at, ends_at, price_paise, duration_min, status)
         values ('x', $1, $2, $3, $4, $5, 1, 60, 'confirmed')`,
        [other, F.x, F.atThreshold, istToDate(F.day, "11:30"), istToDate(F.day, "12:30")],
      ),
    ).rejects.toMatchObject({ code: "23P01" });
  });

  it("taken times disappear from availability; a cancelled booking frees them", async () => {
    let slots = await availableSlots({ salonId: salonOfX(), serviceId: F.atThreshold, artistId: F.x, day: F.day });
    expect(slots.map((s) => s.time)).not.toContain("11:00");
    expect(slots.map((s) => s.time)).not.toContain("10:30"); // 10:30–11:30 would overlap 11:00
    const b = await one<{ id: string }>("select id from bookings where artist_id = $1 and starts_at = $2 and status = 'confirmed'", [F.x, istToDate(F.day, "11:00")]);
    await q("update bookings set status = 'cancelled' where id = $1", [b!.id]);
    slots = await availableSlots({ salonId: salonOfX(), serviceId: F.atThreshold, artistId: F.x, day: F.day });
    expect(slots.map((s) => s.time)).toContain("11:00");
  });

  it("only offers times where the whole service fits salon hours (120 min, closes 19:00 → last start 17:00)", async () => {
    const slots = await availableSlots({ salonId: F.s1, serviceId: F.above, artistId: F.y, day: F.day });
    expect(slots.at(-1)?.time).toBe("17:00");
    await expect(createBooking(base({ salonId: F.s1, artistId: F.y, serviceId: F.above, startsAt: istToDate(F.day, "17:30") }))).rejects.toMatchObject({ code: "INVALID" });
  });

  it("an expired 10-minute payment hold releases the slot", async () => {
    const b = await createBooking(base({ salonId: F.s1, artistId: F.y, serviceId: F.above, startsAt: istToDate(F.day, "10:00") }));
    expect(b.status).toBe("held");
    let slots = await availableSlots({ salonId: F.s1, serviceId: F.above, artistId: F.y, day: F.day });
    expect(slots.map((s) => s.time)).not.toContain("10:00");
    await q("update bookings set hold_expires_at = now() - interval '1 second' where id = $1", [b.id]);
    slots = await availableSlots({ salonId: F.s1, serviceId: F.above, artistId: F.y, day: F.day });
    expect(slots.map((s) => s.time)).toContain("10:00");
    const again = await createBooking(base({ clientId: F.c2, salonId: F.s1, artistId: F.y, serviceId: F.above, startsAt: istToDate(F.day, "10:00") }));
    expect(again.status).toBe("held");
    await q("update bookings set status = 'cancelled' where artist_id = $1", [F.y]);
  });
});

describe("2. Deposit", () => {
  it("rule: at the threshold → no deposit; above → exactly 25%", () => {
    expect(depositFor(200000, 200000, 25)).toBe(0);
    expect(depositFor(200001, 200000, 25)).toBe(50000);
    expect(depositFor(300000, 200000, 25)).toBe(75000);
  });

  it("a service priced AT the threshold is confirmed with no deposit", async () => {
    const b = await createBooking(base({ salonId: F.s1, artistId: F.y, startsAt: istToDate(F.day, "15:00") }));
    expect(b.deposit_paise).toBe(0);
    expect(b.status).toBe("confirmed");
  });

  it("a service ABOVE the threshold takes exactly 25% and is only confirmed after verified payment", async () => {
    const b = await createBooking(base({ salonId: F.s1, artistId: F.y, serviceId: F.above, startsAt: istToDate(F.day, "11:00") }));
    expect(b.deposit_paise).toBe(75000);
    expect(b.status).toBe("held");
    const pay = await startDepositPayment(b.id, F.c1);
    await expect(confirmPayment(pay.orderId, "pay_fake", "bad-signature")).rejects.toMatchObject({ code: "INVALID" });
    expect((await one<{ status: string }>("select status from bookings where id = $1", [b.id]))!.status).toBe("held");
    await confirmPayment(pay.orderId, "pay_1", mockSign(pay.orderId, "pay_1"));
    expect((await one<{ status: string }>("select status from bookings where id = $1", [b.id]))!.status).toBe("confirmed");
  });

  it("web bookings require the cancellation-policy tick", async () => {
    await expect(createBooking(base({ policyAccepted: false, startsAt: istToDate(F.day, "16:00") }))).rejects.toMatchObject({ code: "POLICY" });
  });
});

describe("3. Cancellation window", () => {
  it("rule: 25 hours before → free; 23 hours before → not", () => {
    const start = new Date("2027-01-10T10:00:00Z");
    expect(withinFreeWindow(start, new Date(start.getTime() - 25 * 3600e3), 24)).toBe(true);
    expect(withinFreeWindow(start, new Date(start.getTime() - 23 * 3600e3), 24)).toBe(false);
  });

  const day2 = () => addDays(F.day, 1);
  async function paidBooking(time: string) {
    const b = await createBooking(base({ salonId: F.s1, artistId: F.y, serviceId: F.above, startsAt: istToDate(day2(), time) }));
    const pay = await startDepositPayment(b.id, F.c1);
    await confirmPayment(pay.orderId, `pay_${time}`, mockSign(pay.orderId, `pay_${time}`));
    return { b, start: istToDate(day2(), time) };
  }

  it("cancelling 25 hours before refunds the deposit", async () => {
    const { b, start } = await paidBooking("10:00");
    const r = await cancelBooking(b.id, F.c1, new Date(start.getTime() - 25 * 3600e3));
    expect(r).toEqual({ free: true, refunded: true });
    expect((await one<{ status: string }>("select status from payments where ref_id = $1", [b.id]))!.status).toBe("refunded");
  });

  it("cancelling 23 hours before keeps the deposit", async () => {
    const { b, start } = await paidBooking("13:00");
    const r = await cancelBooking(b.id, F.c1, new Date(start.getTime() - 23 * 3600e3));
    expect(r).toEqual({ free: false, refunded: false });
    expect((await one<{ status: string }>("select status from payments where ref_id = $1", [b.id]))!.status).toBe("paid");
    expect((await one<{ status: string }>("select status from bookings where id = $1", [b.id]))!.status).toBe("cancelled");
  });

  it("rescheduling follows the same 24-hour limit", async () => {
    const b = await createBooking(base({ salonId: F.s1, artistId: F.y, startsAt: istToDate(day2(), "18:00") }));
    const start = istToDate(day2(), "18:00");
    await expect(rescheduleBooking(b.id, F.c1, istToDate(day2(), "17:00"), null, new Date(start.getTime() - 23 * 3600e3))).rejects.toMatchObject({ code: "WINDOW" });
    await expect(rescheduleBooking(b.id, F.c1, istToDate(day2(), "17:00"), null, new Date(start.getTime() - 25 * 3600e3))).resolves.toEqual({ ok: true });
  });
});

describe("4. Straightening lock", () => {
  const book = () => createBooking(base({ clientId: F.c2, salonId: F.s1, artistId: F.y, serviceId: F.straight, startsAt: istToDate(addDays(F.day, 1), "15:00") }));

  it("cannot be booked without a passed strand test", async () => {
    await expect(book()).rejects.toMatchObject({ code: "LOCKED" });
  });
  it("still locked after a FAILED strand test", async () => {
    await q("insert into consultations (client_id, consultation_completed, strand_test) values ($1, true, 'fail')", [F.c2]);
    await expect(book()).rejects.toMatchObject({ code: "LOCKED" });
  });
  it("unlocked once staff record a completed consultation and a passed strand test", async () => {
    await q("insert into consultations (client_id, consultation_completed, strand_test, recorded_at) values ($1, true, 'pass', now() + interval '1 second')", [F.c2]);
    await expect(book()).resolves.toMatchObject({ status: "confirmed" });
  });
});

describe("5. Member discounts", () => {
  it("0% for guests, 10% for members, 15% within 30 days of a completed visit, never added together", async () => {
    expect((await discountFor(null)).percent).toBe(0);
    const u = (await one<{ id: string }>("insert into users (email) values ('m@example.com') returning id"))!.id;
    expect((await discountFor(u)).percent).toBe(10);
    // A completed visit 40 days ago doesn't count…
    await q(
      `insert into bookings (client_id, client_name, salon_id, artist_id, service_id, starts_at, ends_at, price_paise, duration_min, status)
       values ($1,'m',$2,$3,$4, now() - interval '40 days', now() - interval '40 days' + interval '1 hour', 1, 60, 'completed')`,
      [u, F.s1, F.y, F.atThreshold],
    );
    expect((await discountFor(u)).percent).toBe(10);
    // …one 5 days ago does, and the result is 15%, not 25%.
    await q(
      `insert into bookings (client_id, client_name, salon_id, artist_id, service_id, starts_at, ends_at, price_paise, duration_min, status)
       values ($1,'m',$2,$3,$4, now() - interval '5 days', now() - interval '5 days' + interval '1 hour', 1, 60, 'completed')`,
      [u, F.s1, F.y, F.atThreshold],
    );
    expect((await discountFor(u)).percent).toBe(15);
  });
});

describe("6. Gallery consent", () => {
  it("a photo without consent can never be published or appear publicly; withdrawing consent hides it at once", async () => {
    const id = (await one<{ id: string }>("insert into gallery_photos (image_path, alt) values ('g/a.webp','a') returning id"))!.id;
    // Trying to publish without consent leaves it unpublished (the database forces it).
    await q("update gallery_photos set published = true where id = $1", [id]);
    expect((await one<{ published: boolean }>("select published from gallery_photos where id = $1", [id]))!.published).toBe(false);
    expect(await q("select id from public_gallery where id = $1", [id])).toHaveLength(0);
    await q("update gallery_photos set client_consent = true, published = true where id = $1", [id]);
    expect(await q("select id from public_gallery where id = $1", [id])).toHaveLength(1);
    await q("update gallery_photos set client_consent = false where id = $1", [id]);
    expect(await q("select id from public_gallery where id = $1", [id])).toHaveLength(0);
    expect((await one<{ published: boolean }>("select published from gallery_photos where id = $1", [id]))!.published).toBe(false);
  });
});

import { afterAll } from "vitest";
afterAll(async () => pool().end());
