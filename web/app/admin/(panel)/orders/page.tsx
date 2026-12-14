import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { staffOrLogin, str } from "@/lib/admin";
import { one, q } from "@/lib/db";
import { inr } from "@/lib/money";
import { formatDateLong } from "@/lib/time";
import { ORDER_STATUSES } from "@/lib/shop";

export const metadata: Metadata = { title: "Admin · Orders", robots: { index: false } };

const MANUAL = ["paid", "packed", "shipped", "ready_for_pickup", "completed", "cancelled"];

async function setStatus(form: FormData) {
  "use server";
  const u = await staffOrLogin();
  const id = str(form, "id");
  const status = str(form, "status");
  if (!MANUAL.includes(status)) return;
  const o = await one<{ pickup_salon_id: string | null; status: string }>("select pickup_salon_id, status from orders where id = $1", [id]);
  if (!o || (u.role !== "owner" && o.pickup_salon_id !== u.salon_id)) return;
  if (o.status === "pending_payment" || o.status === "expired") return; // unpaid orders can't be moved on by hand
  await q("update orders set status = $2, updated_at = now() where id = $1", [id, status]);
  revalidatePath("/admin/orders");
}

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const u = await staffOrLogin();
  const { status } = await searchParams;
  const filter = status && (ORDER_STATUSES as readonly string[]).includes(status) ? status : null;
  const rows = await q<{
    id: string; code: string; status: string; name: string; phone: string; email: string | null; fulfilment: string; salon: string | null;
    address: { line1: string; line2?: string; city: string; state: string; pincode: string } | null; total_paise: number; discount_percent: number; created_at: Date; items: string;
  }>(
    `select o.id, o.code, o.status, o.name, o.phone, o.email, o.fulfilment, s.name salon, o.address, o.total_paise, o.discount_percent, o.created_at,
            (select string_agg(oi.name || ' × ' || oi.qty, ', ') from order_items oi where oi.order_id = o.id) items
       from orders o left join salons s on s.id = o.pickup_salon_id
      where ($1::uuid is null or o.pickup_salon_id = $1) and ($2::text is null or o.status = $2) and o.status <> 'expired'
      order by o.created_at desc limit 200`,
    [u.role === "owner" ? null : u.salon_id, filter],
  );
  return (
    <>
      <h1 className="admin-h">Orders</h1>
      {u.role !== "owner" && <p className="muted">Showing pickup orders for your salon.</p>}
      <nav className="chips" aria-label="Filter by status">
        <a className="chip" aria-current={!filter} href="/admin/orders">All</a>
        {["paid", "packed", "shipped", "ready_for_pickup", "completed", "pending_payment", "cancelled"].map((s) => (
          <a key={s} className="chip" aria-current={filter === s} href={`/admin/orders?status=${s}`}>{s.replace(/_/g, " ")}</a>
        ))}
      </nav>
      {rows.length === 0 ? <p className="empty-state">No orders.</p> : (
        <div className="table-wrap admin-card">
          <table className="table">
            <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Delivery</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td>{o.code}<br /><span className="muted">{formatDateLong(o.created_at)}</span></td>
                  <td>{o.name}<br /><a href={`tel:${o.phone}`}>{o.phone}</a>{o.email && <><br />{o.email}</>}</td>
                  <td>{o.items}</td>
                  <td>{o.fulfilment === "pickup" ? `Pickup: ${o.salon}` : o.address ? `${o.address.line1}${o.address.line2 ? ", " + o.address.line2 : ""}, ${o.address.city}, ${o.address.state} ${o.address.pincode}` : "—"}</td>
                  <td>{inr(o.total_paise)}{o.discount_percent ? <><br /><span className="muted">{o.discount_percent}% member</span></> : null}</td>
                  <td>
                    {["pending_payment", "expired"].includes(o.status) ? <span className="badge">{o.status.replace(/_/g, " ")}</span> : (
                      <form action={setStatus} className="cluster">
                        <input type="hidden" name="id" value={o.id} />
                        <label className="sr-only" htmlFor={`st-${o.id}`}>Status for {o.code}</label>
                        <select id={`st-${o.id}`} name="status" className="select" defaultValue={o.status} style={{ width: 170 }}>
                          {MANUAL.filter((s) => o.fulfilment === "pickup" ? s !== "shipped" : s !== "ready_for_pickup").map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                        </select>
                        <button className="btn btn-dark btn-sm">Save</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
