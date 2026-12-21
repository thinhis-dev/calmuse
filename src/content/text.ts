/** Zero-width characters Facebook inserts into labels (it writes "Sponsored" as "Sponsored\u200B"). */
const ZERO_WIDTH = /[\u200B-\u200D\u2060\uFEFF]/g;

/** Trims, removes zero-width characters and collapses whitespace, so labels compare reliably. */
export function normalizeLabel(text: string | null | undefined): string {
  return (text ?? '').replace(ZERO_WIDTH, '').replace(/\s+/g, ' ').trim();
}
