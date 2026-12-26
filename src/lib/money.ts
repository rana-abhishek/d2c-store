const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** Paise as a rupee string, e.g. 123400 -> "₹1,234". Whole rupees only; fractions are rounded down. */
export function formatPaise(paise: number): string {
  const rupees = Math.floor(Math.max(0, Number.isFinite(paise) ? paise : 0) / 100);
  return `₹${inr.format(rupees)}`;
}
