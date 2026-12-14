import "server-only";
import { redirect } from "next/navigation";
import { currentUser, type User } from "./auth";

/** Every admin page and action calls one of these first. */
export async function staffOrLogin(): Promise<User> {
  const u = await currentUser();
  if (!u || (u.role !== "staff" && u.role !== "owner")) redirect("/admin/login");
  return u;
}

export async function ownerOnly(): Promise<User> {
  const u = await staffOrLogin();
  if (u.role !== "owner") redirect("/admin?error=" + encodeURIComponent("Only the owner can change that."));
  return u;
}

/** The salon a staff member may act on. Owners may pass any salon id. */
export function scopeSalon(u: User, requested: string | null | undefined): string | null {
  if (u.role === "owner") return requested || null;
  return u.salon_id;
}

export function assertSalon(u: User, salonId: string | null | undefined) {
  if (u.role !== "owner" && (!salonId || salonId !== u.salon_id)) throw new Error("FORBIDDEN: other salon");
}

// Small helpers for reading forms.
export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const opt = (f: FormData, k: string) => str(f, k) || null;
export const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";
export const int = (f: FormData, k: string) => {
  const n = Number(str(f, k));
  return Number.isFinite(n) ? Math.round(n) : null;
};
/** Rupees typed by staff → paise. Empty → null. */
export const rupees = (f: FormData, k: string) => {
  const v = str(f, k).replace(/[,₹\s]/g, "");
  if (!v) return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error(`${k}: not a valid amount`);
  return Math.round(n * 100);
};
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60);
