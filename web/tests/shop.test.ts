// Shop: server-side prices and discounts, stock that can't be oversold, payment verification.
import { beforeAll, describe, expect, it } from "vitest";
import { resetDb } from "./setup-db";
import { seed } from "./fixtures";
import { one } from "@/lib/db";
import { confirmPayment } from "@/lib/booking";
import { mockSign } from "@/lib/payments";
import { placeOrder, quote } from "@/lib/shop";
import { setSetting } from "@/lib/settings";

let F: Awaited<ReturnType<typeof seed>>;
let p1: string;
const buyer = () => ({ name: "Client", phone: "+919000000001", fulfilment: "pickup" as const, pickupSalonId: F.s1 });

beforeAll(async () => {
  await resetDb();
  F = await seed();
  p1 = (await one<{ id: string }>(
    "insert into products (slug, brand, name, category, price_paise, stock) values ('tp','Brand','Test Product','Shampoo',100000,3) returning id",
  ))!.id;
});

describe("Shop", () => {
  it("prices come from the database, and the saving is shown: guest 0%, member 10%", async () => {
    const guest = await quote([{ productId: p1, qty: 2 }], null, "pickup");
    expect(guest.subtotalPaise).toBe(200000);
    expect(guest.discountPaise).toBe(0);
    const member = await quote([{ productId: p1, qty: 2 }], F.c2, "pickup");
    expect(member.discountPercent).toBe(10);
    expect(member.discountPaise).toBe(20000);
    expect(member.totalPaise).toBe(180000);
  });

  it("shipping uses the fee set in Admin, and isn't offered until one is set", async () => {
    const none = await quote([{ productId: p1, qty: 1 }], null, "ship");
    expect(none.problems.join()).toMatch(/Shipping isn't available/);
    await setSetting("shipping_fee_paise", 9900);
    const withFee = await quote([{ productId: p1, qty: 1 }], null, "ship");
    expect(withFee.shippingPaise).toBe(9900);
    expect(withFee.totalPaise).toBe(109900);
  });

  it("stock can't be oversold: 3 in stock, two people order 2 each at once → one succeeds", async () => {
    const results = await Promise.allSettled([
      placeOrder([{ productId: p1, qty: 2 }], F.c1, buyer()),
      placeOrder([{ productId: p1, qty: 2 }], F.c2, buyer()),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await one<{ stock: number }>("select stock from products where id=$1", [p1]))!.stock).toBe(1);
  });

  it("an order is marked paid only after the payment signature verifies", async () => {
    const o = await placeOrder([{ productId: p1, qty: 1 }], F.c1, buyer());
    await expect(confirmPayment(o.orderId, "pay_fake", "bad-signature")).rejects.toThrow();
    expect((await one<{ status: string }>("select status from orders where id=$1", [o.id]))!.status).toBe("pending_payment");
    await confirmPayment(o.orderId, "pay_ok", mockSign(o.orderId, "pay_ok"));
    expect((await one<{ status: string }>("select status from orders where id=$1", [o.id]))!.status).toBe("paid");
  });
});
