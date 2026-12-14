"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { readBag, writeBag } from "@/lib/bag";
import { one } from "@/lib/db";
import { currentUser, normaliseTarget } from "@/lib/auth";
import { placeOrder, type Checkout } from "@/lib/shop";

export async function addToBag(form: FormData) {
  const id = String(form.get("productId"));
  const qty = Math.max(1, Math.min(20, Number(form.get("qty") ?? 1) | 0));
  const p = await one<{ stock: number }>("select stock from products where id = $1 and active", [id]);
  if (!p || p.stock <= 0) redirect(`/bag?error=${encodeURIComponent("That product is out of stock.")}`);
  const bag = await readBag();
  const line = bag.find((l) => l.productId === id);
  if (line) line.qty = Math.min(p.stock, line.qty + qty);
  else bag.push({ productId: id, qty: Math.min(p.stock, qty) });
  await writeBag(bag);
  revalidatePath("/", "layout");
  redirect("/bag?added=1");
}

export async function updateQty(form: FormData) {
  const id = String(form.get("productId"));
  const qty = Math.max(0, Math.min(20, Number(form.get("qty")) | 0));
  const bag = (await readBag()).map((l) => (l.productId === id ? { ...l, qty } : l));
  await writeBag(bag);
  revalidatePath("/", "layout");
}

export type CheckoutState = { error?: string };

export async function checkoutAction(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  const user = await currentUser();
  const bag = await readBag();
  const fulfilment = form.get("fulfilment") === "pickup" ? "pickup" : "ship";
  const phone = normaliseTarget(String(form.get("phone") ?? ""));
  if (phone?.kind !== "phone") return { error: "Please enter a valid 10-digit mobile number." };
  const name = String(form.get("name") ?? "").trim();
  if (!name) return { error: "Please add your name." };
  const info: Checkout = { name, phone: phone.value, email: String(form.get("email") ?? "").trim() || null, fulfilment };
  if (fulfilment === "pickup") {
    info.pickupSalonId = String(form.get("salonId") ?? "");
    if (!/^[0-9a-f-]{36}$/.test(info.pickupSalonId)) return { error: "Please choose a salon for pickup." };
  } else {
    const a = { line1: String(form.get("line1") ?? "").trim(), line2: String(form.get("line2") ?? "").trim(), city: String(form.get("city") ?? "").trim(), state: String(form.get("state") ?? "").trim(), pincode: String(form.get("pincode") ?? "").trim() };
    if (!a.line1 || !a.city || !a.state) return { error: "Please complete your delivery address." };
    if (!/^[1-9]\d{5}$/.test(a.pincode)) return { error: "Please enter a valid 6-digit PIN code." };
    info.address = a;
  }
  let order;
  try {
    order = await placeOrder(bag, user?.id ?? null, info);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await writeBag([]);
  redirect(`/pay/order/${order.id}`);
}
