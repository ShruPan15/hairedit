import Link from "next/link";
import type { Metadata } from "next";
import { products, productFacets, stockLabel } from "@/lib/catalog";
import { currentUser } from "@/lib/auth";
import { discountFor } from "@/lib/shop";
import { inr } from "@/lib/money";
import { PageHead } from "@/components/Todo";
import { ProductImage } from "@/components/ProductImage";

export const metadata: Metadata = { title: "Shop", description: "Professional hair care from Hair Edit. Ship in India or pick up in salon." };

type SP = { brand?: string; category?: string; concern?: string };

export default async function Shop({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await currentUser();
  const [list, facets, disc] = await Promise.all([products(sp), productFacets(), discountFor(user?.id ?? null)]);
  const href = (k: keyof SP, v?: string) => {
    const p = new URLSearchParams();
    const n = { ...sp, [k]: v };
    for (const [key, val] of Object.entries(n)) if (val) p.set(key, val);
    const s = p.toString();
    return s ? `/shop?${s}` : "/shop";
  };
  const group = (label: string, k: keyof SP, values: string[]) =>
    values.length > 0 && (
      <div className="filter-group">
        <span className="label">{label}</span>
        <nav className="chips" aria-label={`Filter by ${label.toLowerCase()}`}>
          <Link className="chip" aria-current={!sp[k]} href={href(k)}>All</Link>
          {values.sort().map((v) => <Link key={v} className="chip" aria-current={sp[k] === v} href={href(k, v)}>{v}</Link>)}
        </nav>
      </div>
    );
  return (
    <div className="wrap page">
      <PageHead
        eyebrow="Shop"
        title="Professional care, at home"
        lede={user ? `As a member you get ${disc.percent}% off — applied in your bag.` : <>Ship in India or pick up in salon. <Link href="/sign-in?next=/shop">Sign in or join free</Link> for member discounts.</>}
      />
      <div className="shop-layout">
        <aside aria-label="Filters">
          {group("Brand", "brand", facets.brands)}
          {group("Category", "category", facets.categories)}
          {group("Hair concern", "concern", facets.concerns)}
        </aside>
        <section aria-label="Products">
          {list.length === 0 ? (
            <div className="empty-state"><p className="h3">{Object.values(sp).some(Boolean) ? "No products match these filters" : "Products coming soon"}</p>{Object.values(sp).some(Boolean) && <Link href="/shop">Clear filters</Link>}</div>
          ) : (
            <ul className="product-grid">
              {list.map((p) => {
                const st = stockLabel(p.stock);
                return (
                  <li key={p.id}>
                    <Link className="p-card" href={`/shop/${p.slug}`}>
                      <ProductImage path={p.image_path} alt={`${p.brand} ${p.name}`} />
                      <span className="p-brand">{p.brand}</span>
                      <span className="p-name">{p.name}</span>
                      <span className="muted">{p.size}</span>
                      <span className="cluster"><strong>{inr(p.price_paise)}</strong><span className={`badge badge-${st.tone}`}>{st.text}</span></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
