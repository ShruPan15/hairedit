import Link from "next/link";
import type { Metadata } from "next";
import { readBag } from "@/lib/bag";
import { quote } from "@/lib/shop";
import { currentUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { inr } from "@/lib/money";
import { PageHead } from "@/components/Todo";
import { ProductImage } from "@/components/ProductImage";
import { updateQty } from "../shop/actions";

export const metadata: Metadata = { title: "Bag", robots: { index: false } };

export default async function Bag({ searchParams }: { searchParams: Promise<{ added?: string; error?: string; fulfilment?: string }> }) {
  const sp = await searchParams;
  const user = await currentUser();
  const fulfilment = sp.fulfilment === "pickup" ? "pickup" : "ship";
  const qt = await quote(await readBag(), user?.id ?? null, fulfilment);
  const images = qt.lines.length
    ? Object.fromEntries((await Promise.all(qt.lines.map((l) => one<{ id: string; image_path: string | null; slug: string }>("select id, image_path, slug from products where id = $1", [l.productId])))).map((p) => [p!.id, p!]))
    : {};
  return (
    <div className="wrap page">
      <PageHead eyebrow="Shop" title="Your bag" />
      {sp.added && <p className="alert alert-ok" role="status" style={{ marginBottom: "var(--s3)" }}>Added to your bag.</p>}
      {sp.error && <p className="alert alert-error" role="alert" style={{ marginBottom: "var(--s3)" }}>{sp.error}</p>}
      {qt.lines.length === 0 ? (
        <div className="empty-state"><p className="h3">Your bag is empty</p><Link className="btn btn-dark" href="/shop">Shop products</Link></div>
      ) : (
        <div className="book-layout">
          <ul aria-label="Items">
            {qt.lines.map((l) => (
              <li key={l.productId} className="bag-line">
                <ProductImage path={images[l.productId]?.image_path ?? null} alt={l.name} />
                <div className="stack-sm">
                  <span className="p-brand">{l.brand}</span>
                  <Link href={`/shop/${images[l.productId]?.slug}`} className="p-name" style={{ textDecoration: "none" }}>{l.name}</Link>
                  <span>{inr(l.unitPaise)} × {l.qty} = <strong>{inr(l.linePaise)}</strong></span>
                  {!l.ok && <span className="badge badge-out">{l.stock === 0 ? "Out of stock" : `Only ${l.stock} left`}</span>}
                  <div className="cluster">
                    <form action={updateQty} className="cluster">
                      <input type="hidden" name="productId" value={l.productId} />
                      <label className="sr-only" htmlFor={`q-${l.productId}`}>Quantity for {l.name}</label>
                      <select id={`q-${l.productId}`} name="qty" className="select" defaultValue={l.qty} style={{ width: 90 }}>
                        {Array.from({ length: Math.max(l.qty, Math.min(10, l.stock)) }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
                      </select>
                      <button className="btn btn-outline btn-sm">Update</button>
                    </form>
                    <form action={updateQty}>
                      <input type="hidden" name="productId" value={l.productId} />
                      <input type="hidden" name="qty" value="0" />
                      <button className="btn btn-outline btn-sm">Remove</button>
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <aside className="card stack" aria-label="Order summary">
            <nav className="chips" aria-label="Delivery">
              <Link className="chip" aria-current={fulfilment === "ship"} href="/bag?fulfilment=ship">Ship in India</Link>
              <Link className="chip" aria-current={fulfilment === "pickup"} href="/bag?fulfilment=pickup">Pick up in salon</Link>
            </nav>
            <dl className="totals">
              <dt>Subtotal</dt><dd>{inr(qt.subtotalPaise)}</dd>
              <dt>Member discount ({qt.discountPercent}%)</dt><dd className="save">{qt.discountPaise ? `−${inr(qt.discountPaise)}` : inr(0)}</dd>
              <dt>{fulfilment === "pickup" ? "Pickup" : "Shipping"}</dt><dd>{qt.shippingPaise === null ? "—" : qt.shippingPaise === 0 ? "Free" : inr(qt.shippingPaise)}</dd>
              <dt className="grand">Total</dt><dd className="grand">{inr(qt.totalPaise)}</dd>
            </dl>
            {qt.discountPaise > 0 && <p className="alert alert-ok">You save {inr(qt.discountPaise)} as a member.</p>}
            {!user && <p className="hint"><Link href="/sign-in?next=/bag">Sign in or join free</Link> to save with member discounts.</p>}
            {qt.problems.map((p) => <p key={p} className="alert alert-error">{p}</p>)}
            {qt.problems.length === 0 ? <Link className="btn btn-gold btn-block" href={`/checkout?fulfilment=${fulfilment}`}>Checkout</Link> : <span className="btn btn-block" aria-disabled="true" style={{ opacity: 0.5 }}>Checkout</span>}
          </aside>
        </div>
      )}
    </div>
  );
}
