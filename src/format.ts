/** Display formatting. Indian digit grouping (lakh, crore) for rupees. */
const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const NUMBER = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export const formatInr = (value: number): string => INR.format(Math.round(value));
export const formatNumber = (value: number): string => NUMBER.format(value);

/** Short rupee form for tight spaces: ₹12.4 L, ₹3.1 Cr. */
export function formatInrShort(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(1)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(1)} L`;
  return formatInr(value);
}

export const formatMonths = (months: number | null): string =>
  months === null ? 'Does not pay back' : months < 1 ? 'Under 1 month' : `${formatNumber(Math.round(months))} months`;
