// =============================================================================
// PAY NOW FARES  -  Outstation / Airport / "Discover Amazing Destinations"
// -----------------------------------------------------------------------------
// Local + Tour fares already live in BookingWizard (LOCAL_FARES / TOUR_FARES)
// and are mirrored by the backend. THIS file adds the fixed fares for the other
// services, so the website can show the price AND charge the same price.
//
// RULES
//  * The browser never sends an amount. It sends planA + vehicle_key and the
//    server looks up the price. So every key below MUST also exist in the
//    backend fare table  ->  see BACKEND_FARE_TABLE.json  (generated from this
//    file) and BACKEND_CONTRACT.md in the project root.
//  * Change a price here  =>  change it in the backend table too.
//  * This file has no imports from BookingWizard on purpose (no circular deps).
// =============================================================================
import { outstationPrices, type VehicleSlug } from "./Outstationprices";

export type PayCarId = "sedan" | "suv" | "innova_crysta" | "tempo_traveller";
export type FareRow = Record<PayCarId, number>;

const row = (sedan: number, suv: number, innova_crysta: number, tempo_traveller: number): FareRow => ({
  sedan,
  suv,
  innova_crysta,
  tempo_traveller,
});

// ---------------------------------------------------------------------------
// 1. OUTSTATION - round-trip fixed fares (built from data/Outstationprices.ts,
//    so the price on the route page == the price Pay Now charges).
//    planA = "out_round:<route-slug>"
// ---------------------------------------------------------------------------
const VEHICLE_SLUG_TO_CAR: Record<VehicleSlug, PayCarId> = {
  "swift-dzire": "sedan",
  ertiga: "suv",
  "innova-crysta": "innova_crysta",
  "tempo-traveller": "tempo_traveller",
};

export const OUTSTATION_ROUND_FARES: Record<string, FareRow> = Object.fromEntries(
  Object.entries(outstationPrices).map(([slug, prices]) => {
    const r = {} as FareRow;
    (Object.keys(prices) as VehicleSlug[]).forEach((v) => {
      r[VEHICLE_SLUG_TO_CAR[v]] = prices[v];
    });
    return [slug, r];
  })
);

/** "vizag-to-araku-taxi" -> "araku" ; "vizag-to-srimukhalingam-taxi" -> "srimukhalingam" */
function aliasFromSlug(slug: string): string {
  return slug.replace(/^vizag-to-/, "").replace(/-taxi$/, "").replace(/-/g, " ").trim();
}

/** Finds a fixed-fare outstation route from free text such as "Araku Valley". */
export function findOutstationSlug(text?: string | null): string | null {
  const t = (text ?? "").toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  if (t.length < 3) return null;
  for (const slug of Object.keys(OUTSTATION_ROUND_FARES)) {
    if (t.includes(aliasFromSlug(slug))) return slug;
  }
  return null;
}

export function outstationRoundFare(slug: string, car: PayCarId): number | null {
  return OUTSTATION_ROUND_FARES[slug]?.[car] ?? null;
}

// ---------------------------------------------------------------------------
// 2. AIRPORT - one-way fixed fare for transfers inside Vizag city
//    (same numbers the Airport page and the home page already show).
//    planA = "airport_oneway"
// ---------------------------------------------------------------------------
export const AIRPORT_ONEWAY_FARES: FareRow = row(2500, 3000, 3500, 8000);

export function airportFare(car: PayCarId): number | null {
  return AIRPORT_ONEWAY_FARES[car] ?? null;
}

const VIZAG_CITY_HINTS = [
  "vizag",
  "visakhapatnam",
  "visakapatnam",
  "vishakhapatnam",
  "rtc complex",
  "railway station",
  "mvp",
  "dwaraka",
  "dwarka nagar",
  "gajuwaka",
  "madhurawada",
  "rushikonda",
  "simhachalam",
  "pendurthi",
  "yendada",
  "beach road",
  "rk beach",
  "kailasagiri",
  "siripuram",
  "jagadamba",
  "seethammadhara",
  "maharanipeta",
  "nad junction",
  "gopalapatnam",
  "bheemili",
];

/** The fixed airport fare only covers trips inside Vizag city. */
export function isVizagCityPlace(text?: string | null): boolean {
  const t = (text ?? "").toLowerCase();
  if (t.trim().length < 3) return false;
  return VIZAG_CITY_HINTS.some((h) => t.includes(h));
}

// ---------------------------------------------------------------------------
// 3. HOME PAGE "Discover Amazing Destinations" cards that are NOT covered by an
//    existing Tour fare. (Araku + Vizag Local use the existing Tour fares.)
//    planA = "home:<key>"
// ---------------------------------------------------------------------------
export type HomeFareKey = "lambasingi" | "vanjangi" | "simhachalam";

export const HOME_DESTINATION_FARES: Record<HomeFareKey, FareRow> = {
  lambasingi: row(5500, 7400, 8500, 13000),
  vanjangi: row(5500, 7400, 8500, 13000),
  simhachalam: row(1500, 2000, 2500, 5000),
};

export function homeDestinationFare(key: string | undefined, car: PayCarId | undefined): number | null {
  if (!key || !car) return null;
  return HOME_DESTINATION_FARES[key as HomeFareKey]?.[car] ?? null;
}

// ---------------------------------------------------------------------------
// Backend snapshot - copy this into the server fare table.
// ---------------------------------------------------------------------------
export function buildBackendFareTable(): Record<string, FareRow> {
  const table: Record<string, FareRow> = { airport_oneway: AIRPORT_ONEWAY_FARES };
  for (const [slug, r] of Object.entries(OUTSTATION_ROUND_FARES)) table[`out_round:${slug}`] = r;
  for (const [key, r] of Object.entries(HOME_DESTINATION_FARES)) table[`home:${key}`] = r;
  return table;
}
