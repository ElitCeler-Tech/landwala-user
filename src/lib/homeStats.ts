/**
 * Live numbers for the home page and the header's Buy menu: listing counts per
 * property type, the busiest localities and one featured listing. Each request
 * runs once per page load and is shared by everything that asks for it.
 */
import { contentApi, propertiesApi, Property } from "@/lib/api";
import { FALLBACK_PROPERTY_TYPES, propertyTypeValue } from "@/lib/buyFilters";

function once<T>(load: () => Promise<T>): () => Promise<T> {
  let p: Promise<T> | null = null;
  return () => {
    if (!p) {
      p = load().catch((err) => {
        p = null;
        throw err;
      });
    }
    return p;
  };
}

/** Property type values: the admin's filter options when they load, else the fallback list. */
export const loadPropertyTypes = once(async (): Promise<string[]> => {
  try {
    const data = await contentApi.getFilterOptions();
    const values = (data["property_type"] ?? []).map((o) => o.value).filter(Boolean);
    if (values.length) return Array.from(new Set(values.map(propertyTypeValue)));
  } catch {
    // fall through to the fallback list
  }
  return FALLBACK_PROPERTY_TYPES;
});

export interface TypeCount {
  /** Value sent to the API and stored on listings. */
  value: string;
  count: number;
}

/** Listing count per property type (GET /properties?propertyType=...&limit=1, meta.total). */
export const loadTypeCounts = once(async (): Promise<TypeCount[]> => {
  const types = await loadPropertyTypes();
  return Promise.all(
    types.map(async (value) => {
      try {
        const r = await propertiesApi.getProperties({ propertyType: value, limit: 1, page: 1 });
        return { value, count: r.meta?.total ?? r.data?.length ?? 0 };
      } catch {
        return { value, count: 0 };
      }
    }),
  );
});

/** Every active listing, in one request (the site has a few dozen). */
export const loadAllListings = once(async (): Promise<{ total: number; data: Property[] }> => {
  const r = await propertiesApi.getProperties({ limit: 100, page: 1 });
  return { total: r.meta?.total ?? r.data?.length ?? 0, data: r.data ?? [] };
});

/** One listing with a photo for the Buy menu: featured first, else the newest with a photo. */
export const loadFeaturedListing = once(async (): Promise<Property | null> => {
  try {
    const r = await propertiesApi.getFeaturedListings({ limit: 10, page: 1 });
    const hit = (r.data ?? []).find((p) => p.images?.length);
    if (hit) return hit;
  } catch {
    // try the plain list
  }
  const all = await loadAllListings();
  return all.data.find((p) => p.images?.length) ?? null;
});

/**
 * Localities we can place on the Hyderabad map (public/v2/map_hyd.jpg).
 * x and y are percentages of the map; the first five are the design's pins,
 * the rest follow the same scale (about 366 % per degree of longitude and
 * 329 % per degree of latitude, Uppal at 82.1, 25.4).
 */
export interface LocalityDef {
  name: string;
  area: string;
  x: number;
  y: number;
  /** Extra spellings found in addresses. */
  match?: string[];
}

export const LOCALITIES: LocalityDef[] = [
  { name: "Uppal", area: "East Hyderabad", x: 82.1, y: 25.4 },
  { name: "Dilsukhnagar", area: "East Hyderabad", x: 69.5, y: 37.6, match: ["Dilsukh Nagar"] },
  { name: "Srisailam Highway", area: "South Hyderabad", x: 65.5, y: 79.6 },
  { name: "Kothapet", area: "East Hyderabad", x: 75.6, y: 38.3, match: ["Chaitanyapuri"] },
  { name: "Shamshabad", area: "Near the airport", x: 20, y: 77.1 },
  { name: "Saroornagar", area: "East Hyderabad", x: 72.8, y: 41.9 },
  { name: "LB Nagar", area: "East Hyderabad", x: 79.4, y: 44.9, match: ["L B Nagar", "L.B. Nagar"] },
  { name: "Meerpet", area: "South East Hyderabad", x: 70.6, y: 54.6 },
  { name: "Nampally", area: "Central Hyderabad", x: 48.4, y: 29.8 },
  { name: "Tukkuguda", area: "South Hyderabad", x: 56.4, y: 91.5 },
  { name: "Narsingi", area: "West Hyderabad", x: 8.1, y: 32.1 },
];

/** Short plural names for the locality chips ("5 Houses", "1 Villa"). */
const SHORT: Record<string, [string, string]> = {
  "Open Plots": ["Plot", "Plots"],
  "Residential House": ["House", "Houses"],
  Apartments: ["Flat", "Flats"],
  Villas: ["Villa", "Villas"],
  Farmhouse: ["Farm House", "Farm Houses"],
  "Agriculture Land": ["Farm Land", "Farm Lands"],
  Farmlands: ["Farmland", "Farmlands"],
};

/**
 * A price we can trust: the unit agrees with the number (16 L, 3.19 Cr).
 * Many listings store rupees with a Lakh or Crore label, so those are skipped.
 */
function sanePriceRupees(p: Property): number | null {
  const n = Number(p.minPrice);
  const unit = (p.minPriceUnit || "").toLowerCase();
  if (!isFinite(n) || n <= 0 || n >= 1000) return null;
  if (unit.startsWith("l")) return n * 1e5;
  if (unit.startsWith("c")) return n * 1e7;
  return null;
}

function rupeesLabel(n: number): string {
  if (n >= 1e7) return `₹ ${+(n / 1e7).toFixed(2)} Cr`;
  return `₹ ${+(n / 1e5).toFixed(2)} L`;
}

export interface LocalityStat extends LocalityDef {
  count: number;
  /** Chips under the name: type counts, then a starting price when one is reliable. */
  chips: { text: string; price?: boolean }[];
}

function matches(def: LocalityDef, p: Property): boolean {
  const hay = `${p.locationAddress ?? ""} ${p.title ?? ""}`.toLowerCase();
  return [def.name, ...(def.match ?? [])].some((n) => hay.includes(n.toLowerCase()));
}

/** The localities with the most listings right now, busiest first. */
export const loadLocalities = once(async (): Promise<LocalityStat[]> => {
  const { data } = await loadAllListings();
  const stats = LOCALITIES.map((def) => {
    const hits = data.filter((p) => matches(def, p));
    const byType = new Map<string, number>();
    for (const p of hits) {
      const t = p.category ? propertyTypeValue(p.category) : "";
      if (t) byType.set(t, (byType.get(t) ?? 0) + 1);
    }
    const chips: LocalityStat["chips"] = [...byType.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([t, n]) => {
        const s = SHORT[t] ?? [t, t];
        return { text: `${n} ${n === 1 ? s[0] : s[1]}` };
      });
    const prices = hits.map(sanePriceRupees).filter((n): n is number => n != null);
    if (prices.length) chips.push({ text: `From ${rupeesLabel(Math.min(...prices))}`, price: true });
    return { ...def, count: hits.length, chips };
  });
  return stats
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
});
