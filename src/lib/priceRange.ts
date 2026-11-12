/**
 * Tidies the API's priceRange text for display.
 *
 * Some listings store a plain rupee amount but label it in Lakhs or Crores,
 * so the API sends "₹ 9500000 Lakhs - 12000000 Lakhs" (really ₹95 L to ₹1.2 Cr).
 * A value that is too large to be a Lakh or Crore count is read as rupees and
 * shown as L or Cr. An identical min and max shows once.
 */
function rupees(n: number): string {
  if (n >= 1e7) return `${+(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `${+(n / 1e5).toFixed(2)} L`;
  return n.toLocaleString("en-IN");
}

function part(raw: string): string {
  const m = raw.trim().match(/^₹?\s*([\d,.]+)\s*([A-Za-z]*)$/);
  if (!m) return raw.trim().replace(/^₹\s*/, "");
  const n = parseFloat(m[1].replace(/,/g, ""));
  const unit = m[2].toLowerCase();
  if (!isFinite(n)) return raw.trim();
  if (unit.startsWith("l")) return n >= 1000 ? rupees(n) : `${+n.toFixed(2)} L`;
  if (unit.startsWith("c")) return n >= 1000 ? rupees(n) : `${+n.toFixed(2)} Cr`;
  if (!unit) return rupees(n);
  return `${m[1]} ${m[2]}`;
}

export function prettyPriceRange(range: string | null | undefined): string {
  if (!range) return "";
  const sides = range.split(/\s+-\s+/);
  if (sides.length > 2) return range;
  const [a, b] = sides.map(part);
  return b === undefined || a === b ? `₹ ${a}` : `₹ ${a} to ${b}`;
}
