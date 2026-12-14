import "server-only";
import { cookies } from "next/headers";
import type { CartLine } from "./shop";

const COOKIE = "he_bag";

/** The bag holds only product ids and quantities. Prices are always worked out on the server. */
export async function readBag(): Promise<CartLine[]> {
  try {
    const raw = (await cookies()).get(COOKIE)?.value;
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr)
      ? arr.filter((l) => typeof l?.productId === "string" && /^[0-9a-f-]{36}$/.test(l.productId) && Number.isInteger(l.qty) && l.qty > 0).slice(0, 30)
      : [];
  } catch {
    return [];
  }
}

export async function writeBag(lines: CartLine[]) {
  (await cookies()).set(COOKIE, JSON.stringify(lines.filter((l) => l.qty > 0)), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30, secure: process.env.NODE_ENV === "production",
  });
}

export async function bagCount() {
  return (await readBag()).reduce((a, l) => a + l.qty, 0);
}
