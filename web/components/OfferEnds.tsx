/** "Ends 31 Dec 2026" from a YYYY-MM-DD date. */
export function OfferEnds({ date }: { date: string }) {
  const d = new Date(date + "T00:00:00+05:30");
  return <span>Ends {d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}</span>;
}
