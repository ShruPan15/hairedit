import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { one, q } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { inr } from "@/lib/money";
import { PageHead } from "@/components/Todo";

export const metadata: Metadata = { title: "Order", robots: { index: false } };

const LABEL: Record<string, string> = {
  pending_payment: "Awaiting payment", paid: "Paid — we're preparing it", packed: "Packed", shipped: "Shipped",
  ready_for_pickup: "Ready for pickup", completed: "Completed", cancelled: "Cancelled", expired: "Payment not completed",
};

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await currentUser();
  const o = await one<{ code: string; status: string; user_id: string | null; fulfilment: string; salon: string | null; subtotal_paise: number; discount_percent: number; discount_paise: number; shipping_paise: number; total_paise: number }>(
    "select o.code, o.status, o.user_id, o.fulfilment, s.name salon, o.subtotal_paise, o.discount_percent, o.discount_paise, o.shipping_paise, o.total_paise from orders o left join salons s on s.id = o.pickup_salon_id where o.id = $1",
    [id],
  );
  if (!o || (o.user_id && o.user_id !== user?.id)) notFound();
  const items = await q<{ name: string; qty: number; unit_price_paise: number }>("select name, qty, unit_price_paise from order_items where order_id = $1", [id]);
  return (
    <div className="wrap page" style={{ maxWidth: 720 }}>
      <PageHead eyebrow={`Order ${o.code}`} title={o.status === "paid" ? "Thank you for your order" : LABEL[o.status]} lede={o.fulfilment === "pickup" ? `Pickup from ${o.salon}. We'll let you know when it's ready.` : "We'll ship it to the address you gave."} />
      <div className="card stack-sm">
        <p><span className="badge">{LABEL[o.status]}</span></p>
        {items.map((i) => <div key={i.name} className="row-between"><span>{i.name} × {i.qty}</span><span>{inr(i.unit_price_paise * i.qty)}</span></div>)}
        <dl className="totals">
          <dt>Subtotal</dt><dd>{inr(o.subtotal_paise)}</dd>
          <dt>Member discount ({o.discount_percent}%)</dt><dd className="save">−{inr(o.discount_paise)}</dd>
          <dt>{o.fulfilment === "pickup" ? "Pickup" : "Shipping"}</dt><dd>{o.shipping_paise ? inr(o.shipping_paise) : "Free"}</dd>
          <dt className="grand">Total</dt><dd className="grand">{inr(o.total_paise)}</dd>
        </dl>
      </div>
    </div>
  );
}
