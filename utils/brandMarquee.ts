// File: /utils/brandMarquee.ts
// Timing for the homepage brand marquee: a fixed scrolling speed, so a long brand list is not played faster.

/** Seconds each brand card takes to pass; about 55px per second for the card sizes used. */
export const MARQUEE_SECONDS_PER_BRAND = 3;
/** Never faster than the original strip of ten brands (30s). */
export const MARQUEE_MIN_SECONDS = 30;

export function getMarqueeDurationSeconds(brandCount: number): number {
  const count = Number.isFinite(brandCount) && brandCount > 0 ? Math.floor(brandCount) : 0;
  return Math.max(MARQUEE_MIN_SECONDS, count * MARQUEE_SECONDS_PER_BRAND);
}
