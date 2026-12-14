import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { bool, int, opt, ownerOnly, rupees, slugify, str } from "@/lib/admin";
import { q } from "@/lib/db";
import { saveImage } from "@/lib/storage";
import { inr } from "@/lib/money";
import { stockLabel } from "@/lib/catalog";
import { ProductImage } from "@/components/ProductImage";

export const metadata: Metadata = { title: "Admin · Products", robots: { index: false } };

async function saveProduct(form: FormData) {
  "use server";
  await ownerOnly();
  const id = opt(form, "id");
  let error: string | null = null;
  try {
    const name = str(form, "name"), brand = str(form, "brand"), category = str(form, "category");
    const price = rupees(form, "price");
    if (!name || !brand || !category || price === null) throw new Error("Brand, name, category and price are required.");
    const file = form.get("image");
    const image = file instanceof File && file.size > 0 ? await saveImage("products", file) : null;
    const concerns = str(form, "concerns").split(",").map((s) => s.trim()).filter(Boolean);
    const vals = [slugify(str(form, "slug") || `${brand} ${name} ${str(form, "size")}`), brand, name, opt(form, "size"), category, concerns, opt(form, "description"), price, Math.max(0, int(form, "stock") ?? 0), bool(form, "active")];
    if (id) {
      await q("update products set slug=$2, brand=$3, name=$4, size=$5, category=$6, concerns=$7, description=$8, price_paise=$9, stock=$10, active=$11, image_path=coalesce($12, image_path) where id=$1", [id, ...vals, image]);
    } else {
      await q("insert into products (slug, brand, name, size, category, concerns, description, price_paise, stock, active, image_path) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)", [...vals, image]);
    }
  } catch (e) {
    error = /duplicate key/.test((e as Error).message) ? "That web address (slug) is already used." : (e as Error).message;
  }
  if (error) redirect("/admin/products?error=" + encodeURIComponent(error));
  revalidatePath("/shop");
  redirect("/admin/products?ok=1");
}

async function adjustStock(form: FormData) {
  "use server";
  await ownerOnly();
  const delta = int(form, "delta") ?? 0;
  await q("update products set stock = greatest(0, stock + $2) where id = $1", [str(form, "id"), delta]);
  revalidatePath("/admin/products");
}

export default async function Products({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  await ownerOnly();
  const sp = await searchParams;
  const list = await q<{ id: string; slug: string; brand: string; name: string; size: string | null; category: string; concerns: string[]; description: string | null; price_paise: number; stock: number; image_path: string | null; active: boolean }>(
    "select id, slug, brand, name, size, category, concerns, description, price_paise, stock, image_path, active from products order by active desc, brand, name",
  );
  const form = (p?: (typeof list)[number]) => {
    const k = p?.id ?? "new";
    return (
      <form action={saveProduct} className="stack">
        {p && <input type="hidden" name="id" value={p.id} />}
        <div className="admin-grid">
          <div className="field"><label htmlFor={`b-${k}`}>Brand</label><input id={`b-${k}`} name="brand" className="input" defaultValue={p?.brand} required list="brands" /></div>
          <div className="field"><label htmlFor={`n-${k}`}>Name</label><input id={`n-${k}`} name="name" className="input" defaultValue={p?.name} required /></div>
          <div className="field"><label htmlFor={`sz-${k}`}>Size</label><input id={`sz-${k}`} name="size" className="input" defaultValue={p?.size ?? ""} placeholder="250 ml" /></div>
          <div className="field"><label htmlFor={`c-${k}`}>Category</label><input id={`c-${k}`} name="category" className="input" defaultValue={p?.category} required placeholder="Shampoo" /></div>
          <div className="field"><label htmlFor={`pr-${k}`}>Price (₹)</label><input id={`pr-${k}`} name="price" className="input" inputMode="decimal" defaultValue={p ? p.price_paise / 100 : ""} required /></div>
          <div className="field"><label htmlFor={`st-${k}`}>Stock</label><input id={`st-${k}`} name="stock" type="number" min={0} className="input" defaultValue={p?.stock ?? 0} /></div>
          <div className="field"><label htmlFor={`co-${k}`}>Hair concerns (comma separated)</label><input id={`co-${k}`} name="concerns" className="input" defaultValue={p?.concerns.join(", ")} placeholder="Frizz, Dryness" /></div>
          <div className="field"><label htmlFor={`sl-${k}`}>Web address (slug)</label><input id={`sl-${k}`} name="slug" className="input" defaultValue={p?.slug} /></div>
        </div>
        <div className="field"><label htmlFor={`d-${k}`}>Description</label><textarea id={`d-${k}`} name="description" className="textarea" style={{ minHeight: "4rem" }} defaultValue={p?.description ?? ""} /></div>
        <div className="field">
          <label htmlFor={`img-${k}`}>Photo {p?.image_path ? "(upload to replace)" : ""}</label>
          <input id={`img-${k}`} name="image" type="file" accept="image/*" className="input" />
          <span className="hint">Use your own or the brand&rsquo;s official product photo. It&rsquo;s compressed automatically.</span>
        </div>
        <label className="check"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} /> Show in shop</label>
        <button className="btn btn-dark btn-sm" style={{ justifySelf: "start" }}>{p ? "Save product" : "Add product"}</button>
      </form>
    );
  };
  return (
    <>
      <h1 className="admin-h">Products &amp; stock</h1>
      {sp.error && <p className="alert alert-error" role="alert">{sp.error}</p>}
      {sp.ok && <p className="alert alert-ok" role="status">Saved.</p>}
      <datalist id="brands"><option value="L'Oréal Professionnel" /><option value="Kérastase" /><option value="Moroccanoil" /></datalist>
      {list.length > 0 && (
        <div className="table-wrap admin-card">
          <table className="table">
            <thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Adjust</th></tr></thead>
            <tbody>{list.map((p) => {
              const st = stockLabel(p.stock);
              return (
                <tr key={p.id} className={p.active ? "" : "muted-row"}>
                  <td>{p.brand} — {p.name} {p.size && <span className="muted">{p.size}</span>}</td>
                  <td>{inr(p.price_paise)}</td>
                  <td><span className={`badge badge-${st.tone}`}>{p.stock}</span></td>
                  <td>
                    <form action={adjustStock} className="cluster"><input type="hidden" name="id" value={p.id} />
                      <label className="sr-only" htmlFor={`dl-${p.id}`}>Change stock of {p.name} by</label>
                      <input id={`dl-${p.id}`} name="delta" type="number" className="input" style={{ width: 90 }} placeholder="+5" />
                      <button className="btn btn-outline btn-sm">Apply</button>
                    </form>
                  </td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
      {list.map((p) => (
        <details key={p.id} className="admin-card">
          <summary className="h3" style={{ cursor: "pointer" }}>Edit: {p.brand} — {p.name}</summary>
          <div style={{ maxWidth: 160 }}><ProductImage path={p.image_path} alt={p.name} /></div>
          {form(p)}
        </details>
      ))}
      <section className="admin-card"><h2 className="h3">Add a product</h2>{form()}</section>
    </>
  );
}
