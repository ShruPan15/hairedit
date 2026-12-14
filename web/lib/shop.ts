import "server-only";
import { one, q, tx, type Db, pool } from "./db";
import { getSettings } from "./settings";
import { applyDiscount, discountPercent, type DiscountTier } from "./rules";
import { provider } from "./payments";

export type CartLine = { productId: string; qty: number };

const RESERVE_MINUTES = 30;

/** Guest → 0%; signed-in member → member %; completed visit in the last N days → recent-visit %. */
export async function discountTierFor(userId: string | null, db: Db = pool()): Promise<DiscountTier> {
  if (!userId) return "guest";
  const s = await getSettings(db);
  const recent = await one(
    "select 1 from bookings where client_id = $1 and status = 'completed' and starts_at <= now() and starts_at > now() - make_interval(days => $2) limit 1",
    [userId, s.recent_visit_days],
    db,
  );
  return recent ? "recent_visit" : "member";
}

export async function discountFor(userId: string | null, db: Db = pool()) {
  const s = await getSettings(db);
  const tier = await discountTierFor(userId, db);
  return { tier, percent: discountPercent(tier, s.member_discount_percent, s.recent_visit_discount_percent) };
}

export type Quote = {
  lines: { productId: string; name: string; brand: string; unitPaise: number; qty: number; linePaise: number; stock: number; ok: boolean }[];
  subtotalPaise: number;
  discountTier: DiscountTier;
  discountPercent: number;
  discountPaise: number;
  shippingPaise: number | null;
  totalPaise: number;
  problems: string[];
};

/** Prices the bag on the server from current product prices and stock. Never trusts the browser. */
export async function quote(cart: CartLine[], userId: string | null, fulfilment: "ship" | "pickup", db: Db = pool()): Promise<Quote> {
  await releaseExpiredReservations(db);
  const s = await getSettings(db);
  const ids = cart.map((l) => l.productId);
  const products = ids.length
    ? await q<{ id: string; name: string; brand: string; price_paise: number; stock: number; active: boolean }>(
        "select id, name, brand, price_paise, stock, active from products where id = any($1)",
        [ids],
        db,
      )
    : [];
  const problems: string[] = [];
  const lines = cart.flatMap((l) => {
    const p = products.find((x) => x.id === l.productId);
    if (!p || !p.active) {
      problems.push("An item in your bag is no longer available.");
      return [];
    }
    const qty = Math.max(1, Math.min(20, Math.floor(l.qty)));
    const ok = p.stock >= qty;
    if (!ok) problems.push(p.stock === 0 ? `${p.name} is out of stock.` : `Only ${p.stock} of ${p.name} left.`);
    return [{ productId: p.id, name: p.name, brand: p.brand, unitPaise: p.price_paise, qty, linePaise: p.price_paise * qty, stock: p.stock, ok }];
  });
  const subtotal = lines.reduce((a, l) => a + l.linePaise, 0);
  const { tier, percent } = await discountFor(userId, db);
  const discount = applyDiscount(subtotal, percent);
  const shipping = fulfilment === "pickup" ? 0 : s.shipping_fee_paise;
  if (fulfilment === "ship" && shipping === null) problems.push("Shipping isn't available yet. Please choose pickup in salon.");
  return {
    lines,
    subtotalPaise: subtotal,
    discountTier: tier,
    discountPercent: percent,
    discountPaise: discount,
    shippingPaise: shipping,
    totalPaise: subtotal - discount + (shipping ?? 0),
    problems,
  };
}

/** Puts stock back for unpaid orders whose reservation ran out. */
export async function releaseExpiredReservations(db: Db = pool()) {
  await q(
    `with expired as (
       update orders set status = 'expired', updated_at = now()
        where status = 'pending_payment' and stock_reserved_until < now() returning id)
     update products p set stock = p.stock + oi.qty
       from order_items oi join expired e on e.id = oi.order_id
      where p.id = oi.product_id`,
    [],
    db,
  );
}

export type Checkout = {
  name: string;
  phone: string;
  email?: string | null;
  fulfilment: "ship" | "pickup";
  pickupSalonId?: string | null;
  address?: { line1: string; line2?: string; city: string; state: string; pincode: string } | null;
};

/** Creates the order, reserves stock, and opens a payment. */
export async function placeOrder(cart: CartLine[], userId: string | null, info: Checkout) {
  const order = await tx(async (c) => {
    const qt = await quote(cart, userId, info.fulfilment, c);
    if (!qt.lines.length) throw new Error("Your bag is empty.");
    if (qt.problems.length) throw new Error(qt.problems[0]);
    const o = await one<{ id: string; code: string; total_paise: number }>(
      `insert into orders (user_id, name, phone, email, fulfilment, pickup_salon_id, address, subtotal_paise, discount_percent,
                           discount_paise, shipping_paise, total_paise, status, stock_reserved_until)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'pending_payment', now() + make_interval(mins => $13))
       returning id, code, total_paise`,
      [
        userId, info.name, info.phone, info.email ?? null, info.fulfilment,
        info.fulfilment === "pickup" ? info.pickupSalonId : null,
        info.fulfilment === "ship" ? JSON.stringify(info.address) : null,
        qt.subtotalPaise, qt.discountPercent, qt.discountPaise, qt.shippingPaise ?? 0, qt.totalPaise, RESERVE_MINUTES,
      ],
      c,
    );
    for (const l of qt.lines) {
      const r = await c.query("update products set stock = stock - $2 where id = $1 and stock >= $2", [l.productId, l.qty]);
      if (r.rowCount !== 1) throw new Error(`${l.name} just sold out.`);
      await c.query("insert into order_items (order_id, product_id, name, unit_price_paise, qty) values ($1,$2,$3,$4,$5)", [
        o!.id, l.productId, `${l.brand} ${l.name}`, l.unitPaise, l.qty,
      ]);
    }
    return o!;
  });
  const p = provider();
  const { orderId } = await p.createOrder(order.total_paise, order.code);
  await q("insert into payments (kind, ref_id, provider, provider_order_id, amount_paise, status) values ('order', $1, $2, $3, $4, 'created')", [
    order.id, p.name, orderId, order.total_paise,
  ]);
  return { orderId, amountPaise: order.total_paise, provider: p.name, keyId: p.publicKey(), code: order.code, id: order.id };
}

/** Called inside the payment transaction. Re-reserves stock if the reservation had lapsed. */
export async function confirmOrderPaid(orderId: string, c: Db): Promise<boolean> {
  const o = await one<{ status: string }>("select status from orders where id = $1 for update", [orderId], c);
  if (!o) return false;
  if (o.status === "pending_payment") {
    await q("update orders set status = 'paid', stock_reserved_until = null, updated_at = now() where id = $1", [orderId], c);
    return true;
  }
  if (o.status === "expired") {
    const items = await q<{ product_id: string; qty: number }>("select product_id, qty from order_items where order_id = $1", [orderId], c);
    await q("savepoint rereserve", [], c);
    for (const i of items) {
      const r = await q<{ id: string }>("update products set stock = stock - $2 where id = $1 and stock >= $2 returning id", [i.product_id, i.qty], c);
      if (!r.length) {
        await q("rollback to savepoint rereserve", [], c); // undo partial reservations; caller refunds
        return false;
      }
    }
    await q("release savepoint rereserve", [], c);
    await q("update orders set status = 'paid', updated_at = now() where id = $1", [orderId], c);
    return true;
  }
  return false;
}

export const ORDER_STATUSES = ["pending_payment", "paid", "packed", "shipped", "ready_for_pickup", "completed", "cancelled", "expired"] as const;
