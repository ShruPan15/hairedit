// Pure business rules. Every money/time decision the site makes goes through here, on the server.

/** Deposit: `percent`% of the price, only when the price is STRICTLY above the threshold. */
export function depositFor(pricePaise: number, thresholdPaise: number | null, percent: number): number {
  if (thresholdPaise === null) return 0; // owner has not set a threshold yet → no deposits
  if (pricePaise <= thresholdPaise) return 0;
  return Math.round((pricePaise * percent) / 100);
}

/** Free cancellation / reschedule: allowed when at least `windowHours` remain before the start. */
export function withinFreeWindow(startsAt: Date, now: Date, windowHours: number): boolean {
  return startsAt.getTime() - now.getTime() >= windowHours * 3_600_000;
}

export type DiscountTier = "guest" | "member" | "recent_visit";

/** Member discounts never stack: the best single tier applies. */
export function discountPercent(tier: DiscountTier, memberPct: number, recentPct: number): number {
  if (tier === "recent_visit") return Math.max(recentPct, memberPct);
  if (tier === "member") return memberPct;
  return 0;
}

export function applyDiscount(subtotalPaise: number, pct: number): number {
  return Math.round((subtotalPaise * pct) / 100);
}

/** Intervals are [start, end) in minutes; returns true when they overlap. */
export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}
