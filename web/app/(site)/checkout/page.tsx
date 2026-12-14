import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { readBag } from "@/lib/bag";
import { quote } from "@/lib/shop";
import { currentUser } from "@/lib/auth";
import { salons } from "@/lib/catalog";
import { inr } from "@/lib/money";
import { PageHead } from "@/components/Todo";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ fulfilment?: string }> }) {
  const sp = await searchParams;
  const user = await currentUser();
  const fulfilment = sp.fulfilment === "pickup" ? "pickup" : "ship";
  const bag = await readBag();
  if (!bag.length) redirect("/bag");
  const qt = await quote(bag, user?.id ?? null, fulfilment);
  const salonList = await salons();
  return (
    <div className="wrap page">
      <PageHead eyebrow="Shop" title="Checkout" lede={user ? undefined : <>Checking out as a guest. <Link href="/sign-in?next=/checkout">Sign in or join free</Link> to save as a member.</>} />
      <div className="book-layout">
        <CheckoutForm salons={salonList.map((s) => ({ id: s.id, name: s.name, address: s.address }))} initial={fulfilment} defaults={{ name: user?.name ?? "", phone: user?.phone?.replace(/^\+91/, "") ?? "", email: user?.email ?? "" }} />
        <aside className="card stack-sm" aria-label="Order summary">
          {qt.lines.map((l) => <div key={l.productId} className="row-between"><span>{l.name} × {l.qty}</span><span>{inr(l.linePaise)}</span></div>)}
          <dl className="totals">
            <dt>Subtotal</dt><dd>{inr(qt.subtotalPaise)}</dd>
            <dt>Member discount ({qt.discountPercent}%)</dt><dd className="save">{qt.discountPaise ? `−${inr(qt.discountPaise)}` : inr(0)}</dd>
            <dt>{fulfilment === "pickup" ? "Pickup" : "Shipping"}</dt><dd>{qt.shippingPaise === null ? "—" : qt.shippingPaise === 0 ? "Free" : inr(qt.shippingPaise)}</dd>
            <dt className="grand">Total</dt><dd className="grand">{inr(qt.totalPaise)}</dd>
          </dl>
        </aside>
      </div>
    </div>
  );
}
