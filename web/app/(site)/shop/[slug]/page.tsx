import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { product, stockLabel } from "@/lib/catalog";
import { currentUser } from "@/lib/auth";
import { discountFor } from "@/lib/shop";
import { applyDiscount } from "@/lib/rules";
import { inr } from "@/lib/money";
import { ProductImage } from "@/components/ProductImage";
import { addToBag } from "../actions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await product((await params).slug);
  return p ? { title: `${p.brand} ${p.name}`, description: p.description ?? `${p.brand} ${p.name} ${p.size ?? ""} at Hair Edit.` } : {};
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await product((await params).slug);
  if (!p) notFound();
  const user = await currentUser();
  const disc = await discountFor(user?.id ?? null);
  const st = stockLabel(p.stock);
  return (
    <div className="wrap page" style={{ paddingTop: "var(--s4)" }}>
      <nav aria-label="Breadcrumb" style={{ marginBottom: "var(--s3)" }}><Link href="/shop" className="link-arrow">← Shop</Link></nav>
      <div className="product-page">
        <ProductImage path={p.image_path} alt={`${p.brand} ${p.name}`} large />
        <div className="stack">
          <p className="p-brand">{p.brand}</p>
          <h1 className="h2">{p.name}</h1>
          <p className="muted">{[p.size, p.category].filter(Boolean).join(" · ")}</p>
          <p className="cluster"><span className="h3">{inr(p.price_paise)}</span><span className={`badge badge-${st.tone}`}>{st.text}</span></p>
          {disc.percent > 0 ? (
            <p className="alert alert-ok">Your member price: <strong>{inr(p.price_paise - applyDiscount(p.price_paise, disc.percent))}</strong> ({disc.percent}% off, applied in your bag)</p>
          ) : (
            <p className="hint"><Link href={`/sign-in?next=/shop/${p.slug}`}>Join free</Link> to get member discounts.</p>
          )}
          {p.description && <p>{p.description}</p>}
          {p.concerns.length > 0 && <p className="cluster">{p.concerns.map((c) => <span key={c} className="badge">{c}</span>)}</p>}
          {p.stock > 0 ? (
            <form action={addToBag} className="cluster">
              <input type="hidden" name="productId" value={p.id} />
              <label className="field" style={{ width: 110 }}>
                <span className="label">Quantity</span>
                <select name="qty" className="select" defaultValue="1">
                  {Array.from({ length: Math.min(10, p.stock) }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
                </select>
              </label>
              <button className="btn btn-dark" style={{ alignSelf: "flex-end" }}>Add to bag</button>
            </form>
          ) : <p className="alert alert-info">Out of stock. <Link href="/contact">Ask us</Link> when it will be back.</p>}
        </div>
      </div>
    </div>
  );
}
