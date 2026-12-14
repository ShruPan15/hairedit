"use server";
import { redirect } from "next/navigation";
import { currentUser, normaliseTarget } from "@/lib/auth";
import { BookingError, createBooking } from "@/lib/booking";
import { q } from "@/lib/db";

export type BookState = { error?: string };

export async function bookAction(_: BookState, form: FormData): Promise<BookState> {
  const user = await currentUser();
  if (!user) return { error: "Please sign in first." };
  const name = String(form.get("name") ?? "").trim();
  const phoneRaw = String(form.get("phone") ?? "").trim();
  const phone = phoneRaw ? normaliseTarget(phoneRaw) : null;
  if (!name) return { error: "Please add your name." };
  if (phoneRaw && phone?.kind !== "phone") return { error: "Please enter a valid 10-digit mobile number." };
  const startsAt = new Date(String(form.get("startsAt")));
  if (isNaN(startsAt.getTime())) return { error: "Please choose a time." };

  let result;
  try {
    result = await createBooking({
      clientId: user.id,
      clientName: name,
      clientPhone: phone?.value ?? user.phone,
      salonId: String(form.get("salonId")),
      serviceId: String(form.get("serviceId")),
      artistId: String(form.get("artistId")),
      startsAt,
      policyAccepted: form.get("policy") === "on",
      notes: String(form.get("notes") ?? "").slice(0, 500) || undefined,
    });
  } catch (e) {
    if (e instanceof BookingError) return { error: e.message };
    throw e;
  }
  if (!user.name) await q("update users set name = $2 where id = $1", [user.id, name]);
  redirect(result.status === "held" ? `/pay/booking/${result.id}` : `/book/done/${result.id}`);
}
