import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Place {
  name: string;
  /** Second line in the picker, as in the design ("Rangareddy, Telangana"). */
  district: string;
  /** Shown after the name on the home location pill ("Gachibowli, Hyderabad"). */
  region: string;
  lat: number;
  lng: number;
}

/** Places offered by the home location picker. Coordinates rank the nearby rail. */
export const PLACES: Place[] = [
  { name: "Hyderabad", district: "Hyderabad, Telangana", region: "Telangana", lat: 17.385, lng: 78.4867 },
  { name: "Gachibowli", district: "Rangareddy, Telangana", region: "Hyderabad", lat: 17.4401, lng: 78.3489 },
  { name: "Kokapet", district: "Rangareddy, Telangana", region: "Hyderabad", lat: 17.3936, lng: 78.3346 },
  { name: "Kollur", district: "Sangareddy, Telangana", region: "Hyderabad", lat: 17.453, lng: 78.247 },
  { name: "Kompally", district: "Medchal Malkajgiri, Telangana", region: "Hyderabad", lat: 17.5406, lng: 78.4867 },
  { name: "Kondapur", district: "Rangareddy, Telangana", region: "Hyderabad", lat: 17.469, lng: 78.364 },
  { name: "Madhapur", district: "Rangareddy, Telangana", region: "Hyderabad", lat: 17.4483, lng: 78.3915 },
  { name: "Kukatpally", district: "Medchal Malkajgiri, Telangana", region: "Hyderabad", lat: 17.4948, lng: 78.3996 },
  { name: "Miyapur", district: "Rangareddy, Telangana", region: "Hyderabad", lat: 17.4968, lng: 78.3614 },
  { name: "Bachupally", district: "Medchal Malkajgiri, Telangana", region: "Hyderabad", lat: 17.545, lng: 78.37 },
  { name: "Narsingi", district: "Rangareddy, Telangana", region: "Hyderabad", lat: 17.385, lng: 78.357 },
  { name: "Tellapur", district: "Sangareddy, Telangana", region: "Hyderabad", lat: 17.463, lng: 78.288 },
  { name: "Mokila", district: "Rangareddy, Telangana", region: "Hyderabad", lat: 17.429, lng: 78.229 },
  { name: "Shankarpally", district: "Rangareddy, Telangana", region: "Rangareddy", lat: 17.456, lng: 78.131 },
  { name: "Chevella", district: "Rangareddy, Telangana", region: "Rangareddy", lat: 17.307, lng: 78.135 },
  { name: "Patancheru", district: "Sangareddy, Telangana", region: "Hyderabad", lat: 17.533, lng: 78.2645 },
  { name: "Sangareddy", district: "Sangareddy, Telangana", region: "Telangana", lat: 17.614, lng: 78.0816 },
  { name: "Sadashivpet", district: "Sangareddy, Telangana", region: "Sangareddy", lat: 17.6203, lng: 77.9539 },
  { name: "Medchal", district: "Medchal Malkajgiri, Telangana", region: "Hyderabad", lat: 17.6297, lng: 78.4814 },
  { name: "Ghatkesar", district: "Medchal Malkajgiri, Telangana", region: "Hyderabad", lat: 17.45, lng: 78.685 },
  { name: "Uppal", district: "Medchal Malkajgiri, Telangana", region: "Hyderabad", lat: 17.4058, lng: 78.5591 },
  { name: "LB Nagar", district: "Rangareddy, Telangana", region: "Hyderabad", lat: 17.3457, lng: 78.5522 },
  { name: "Adibatla", district: "Rangareddy, Telangana", region: "Hyderabad", lat: 17.2276, lng: 78.556 },
  { name: "Shamshabad", district: "Rangareddy, Telangana", region: "Hyderabad", lat: 17.2543, lng: 78.4291 },
  { name: "Tukkuguda", district: "Rangareddy, Telangana", region: "Hyderabad", lat: 17.205, lng: 78.489 },
  { name: "Maheshwaram", district: "Rangareddy, Telangana", region: "Rangareddy", lat: 17.1336, lng: 78.437 },
  { name: "Kandukur", district: "Rangareddy, Telangana", region: "Rangareddy", lat: 17.1916, lng: 78.5531 },
  { name: "Shadnagar", district: "Rangareddy, Telangana", region: "Rangareddy", lat: 17.071, lng: 78.205 },
  { name: "Vikarabad", district: "Vikarabad, Telangana", region: "Telangana", lat: 17.3381, lng: 77.9044 },
  { name: "Bhongir", district: "Yadadri Bhuvanagiri, Telangana", region: "Yadadri", lat: 17.515, lng: 78.888 },
  { name: "Yadagirigutta", district: "Yadadri Bhuvanagiri, Telangana", region: "Yadadri", lat: 17.585, lng: 78.946 },
  { name: "Warangal", district: "Warangal, Telangana", region: "Telangana", lat: 17.9689, lng: 79.5941 },
];

export const DEFAULT_PLACE = PLACES[0];

/** Great circle distance in km. */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(bLat - aLat);
  const dLng = r(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function nearestPlace(lat: number, lng: number): Place {
  let best = PLACES[0];
  let bestD = Infinity;
  for (const p of PLACES) {
    const d = distanceKm(lat, lng, p.lat, p.lng);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

interface HomeLocationState {
  place: Place;
  setPlace: (place: Place) => void;
}

/** The visitor's chosen home location, remembered on this device. */
export const useHomeLocation = create<HomeLocationState>()(
  persist(
    (set) => ({
      place: DEFAULT_PLACE,
      setPlace: (place) => set({ place }),
    }),
    { name: "lw-home-location" },
  ),
);
