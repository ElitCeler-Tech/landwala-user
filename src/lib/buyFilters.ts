/**
 * Fallback filter option lists for the Buy Property search, kept in step with
 * the app's buy_property_screen.dart. They are shown until GET /filter-options
 * (admin managed) resolves, and if that request fails. Group keys match the
 * backend's FILTER_OPTION_GROUPS.
 */

/**
 * Values sent to the API as propertyType. They must match what listings store
 * in `category` (and the admin's GET /filter-options property_type group), so
 * "Farmhouse" and "Agriculture Land", not the older "Farm House" and
 * "Agriculture Lands" that matched no listing. Show them with propertyTypeLabel.
 */
export const FALLBACK_PROPERTY_TYPES = [
  "Open Plots",
  "Residential House",
  "Apartments",
  "Villas",
  "Farmhouse",
  "Agriculture Land",
  "Farmlands",
];

/** Old or alternate spellings mapped to the value listings are saved with. */
const PROPERTY_TYPE_ALIASES: Record<string, string> = {
  "farm house": "Farmhouse",
  "farmhouse": "Farmhouse",
  "agriculture lands": "Agriculture Land",
  "agriculture land": "Agriculture Land",
  "agricultural land": "Agriculture Land",
};

/** The API value for a property type, whatever spelling it arrived in. */
export function propertyTypeValue(type: string): string {
  return PROPERTY_TYPE_ALIASES[type.trim().toLowerCase()] ?? type;
}

/** Display labels where the stored value reads badly ("Farmhouse" shows as "Farm House"). */
const PROPERTY_TYPE_LABELS: Record<string, string> = {
  Farmhouse: "Farm House",
};

export function propertyTypeLabel(type: string): string {
  const value = propertyTypeValue(type);
  return PROPERTY_TYPE_LABELS[value] ?? value;
}


export const FALLBACK_FACINGS = [
  "East",
  "West",
  "North",
  "South",
  "North-East",
  "North-West",
  "South-East",
  "South-West",
];

export const FALLBACK_BHK_OPTIONS = [
  "1 BHK",
  "2 BHK",
  "3 BHK",
  "4 BHK",
  "5+ BHK",
];

export const FALLBACK_PLOT_SIZES_DEFAULT = [
  "0-100",
  "100-200",
  "200-300",
  "300-500",
  "500-1000",
  "1000+",
];
export const FALLBACK_PLOT_SIZES_AGRI = [
  "1 Gunta",
  "2-5 Guntas",
  "5-10 Guntas",
  "1 Acre",
  "2-5 Acres",
  "5+ Acres",
];
export const FALLBACK_PLOT_SIZES_FARM = [
  "1-3 Guntas",
  "3-5 Guntas",
  "5-10 Guntas",
  "1 Acre",
  "2+ Acres",
];
export const FALLBACK_PLOT_SIZES_RESIDENTIAL = [
  "100-200 Sq.Yds",
  "200-300 Sq.Yds",
  "300-500 Sq.Yds",
  "500+ Sq.Yds",
  "800-1200 Sft",
  "1200-2000 Sft",
  "2000+ Sft",
];
export const FALLBACK_PLOT_SIZES_APARTMENTS = [
  "500-1000 Sft",
  "1000-1500 Sft",
  "1500-2000 Sft",
  "2000-3000 Sft",
  "3000+ Sft",
];
export const FALLBACK_PLOT_SIZES_VILLAS = [
  "100-200 Sq.Yds",
  "200-500 Sq.Yds",
  "1000-2000 Sft",
  "2000-3000 Sft",
  "3000+ Sft",
];

export const FALLBACK_PRICE_RANGES = [
  "Under ₹25 Lakh",
  "₹25-50 Lakh",
  "₹50 Lakh - 1 Cr",
  "₹1-2 Cr",
  "₹2-5 Cr",
  "Above ₹5 Cr",
];

export interface PriceBounds {
  minPrice: number | null;
  maxPrice: number | null;
}

export const FALLBACK_PRICE_RANGE_BOUNDS: Record<string, PriceBounds> = {
  "Under ₹25 Lakh": { minPrice: null, maxPrice: 2500000 },
  "₹25-50 Lakh": { minPrice: 2500000, maxPrice: 5000000 },
  "₹50 Lakh - 1 Cr": { minPrice: 5000000, maxPrice: 10000000 },
  "₹1-2 Cr": { minPrice: 10000000, maxPrice: 20000000 },
  "₹2-5 Cr": { minPrice: 20000000, maxPrice: 50000000 },
  "Above ₹5 Cr": { minPrice: 50000000, maxPrice: null },
};

/** Bounds of a fallback price range, or the given numbers if it is missing. */
function fallbackBounds(range: string, min: number, max: number): PriceBounds {
  const b = FALLBACK_PRICE_RANGE_BOUNDS[range];
  return b ? { minPrice: b.minPrice, maxPrice: b.maxPrice } : { minPrice: min, maxPrice: max };
}

/** Plot size list depends on the selected property type, as in the app. */
export function plotSizesForType(
  type: string,
  lists: {
    default: string[];
    agri: string[];
    farm: string[];
    residential: string[];
    apartments: string[];
    villas: string[];
  },
): string[] {
  const value = propertyTypeValue(type);
  if (value === "Agriculture Land") return lists.agri;
  if (value === "Farmlands" || value === "Farmhouse") return lists.farm;
  if (type === "Residential House") return lists.residential;
  if (type === "Apartments") return lists.apartments;
  if (type === "Villas") return lists.villas;
  return lists.default;
}

/**
 * Home "Find property in your budget" tabs. Bounds are in rupees, the same
 * units as FALLBACK_PRICE_RANGE_BOUNDS and GET /properties minPrice/maxPrice.
 */
export const HOME_BUDGETS: { key: string; tag: string; label: string; minPrice: number | null; maxPrice: number | null }[] = [
  { key: "u20", tag: "STARTER", label: "Under ₹ 20 L", minPrice: null, maxPrice: 2000000 },
  { key: "20-50", tag: "VALUE", label: "₹ 20 L to 50 L", minPrice: 2000000, maxPrice: 5000000 },
  { key: "50-1", tag: "FAMILY", label: "₹ 50 L to 1 Cr", ...fallbackBounds("₹50 Lakh - 1 Cr", 5000000, 10000000) },
  { key: "1-3", tag: "PREMIUM", label: "₹ 1 Cr to 3 Cr", minPrice: 10000000, maxPrice: 30000000 },
  { key: "3+", tag: "LUXURY", label: "Above ₹ 3 Cr", minPrice: 30000000, maxPrice: null },
];
