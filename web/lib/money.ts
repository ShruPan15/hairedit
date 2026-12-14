/** Formats paise as Indian rupees, e.g. 125000 → "₹1,250". Shows paise only when present. */
export function inr(paise: number): string {
  const rupees = paise / 100;
  return "₹" + rupees.toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 });
}
export const toPaise = (rupees: number | string) => Math.round(Number(rupees) * 100);
