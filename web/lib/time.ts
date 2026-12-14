// India Standard Time helpers. IST is a fixed UTC+05:30 (no daylight saving), so plain arithmetic is safe.
export const IST_OFFSET_MIN = 330;
export const TZ = "Asia/Kolkata";

/** "2026-12-20" + "10:30" (IST wall clock) → Date (UTC instant). */
export function istToDate(day: string, hhmm: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MIN * 60_000);
}

/** Date → "YYYY-MM-DD" in IST. */
export function istDay(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MIN * 60_000).toISOString().slice(0, 10);
}

/** Date → "HH:MM" in IST. */
export function istTime(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MIN * 60_000).toISOString().slice(11, 16);
}

/** Weekday 0–6 (Sunday = 0) of an IST calendar day. */
export function weekdayOf(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function hhmm(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function formatDateLong(date: Date): string {
  return date.toLocaleDateString("en-IN", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
}
