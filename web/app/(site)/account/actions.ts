"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth";
import { BookingError, cancelBooking, rescheduleBooking } from "@/lib/booking";

export async function cancelAction(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/sign-in?next=/account");
  const id = String(form.get("id"));
  let msg: string;
  try {
    const r = await cancelBooking(id, user.id);
    msg = r.free ? (r.refunded ? "Booking cancelled. Your deposit is being refunded." : "Booking cancelled.") : "Booking cancelled. As it was within the cancellation window, the deposit was kept.";
  } catch (e) {
    msg = e instanceof BookingError ? e.message : "Something went wrong.";
  }
  revalidatePath("/account");
  redirect(`/account?msg=${encodeURIComponent(msg)}`);
}

export async function rescheduleAction(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/sign-in?next=/account");
  const id = String(form.get("id"));
  const start = new Date(String(form.get("startsAt")));
  const artist = String(form.get("artistId") || "") || null;
  try {
    await rescheduleBooking(id, user.id, start, artist);
  } catch (e) {
    const m = e instanceof BookingError ? e.message : "Something went wrong.";
    redirect(`/account/reschedule/${id}?error=${encodeURIComponent(m)}`);
  }
  redirect(`/account?msg=${encodeURIComponent("Booking moved.")}`);
}
