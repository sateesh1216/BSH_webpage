// =============================================================================
// DESTINATION PAGES  -  Pay Now fares
// Built from each destination's own `fleetPrices` (data/DestinationsData.tsx),
// so the price shown on /destinations/<slug> is exactly what Pay Now charges.
//   planA = "dest:<slug>"
// Only the 4 cars the payment server knows (sedan / suv / innova_crysta /
// tempo_traveller) can be paid online; "12 Seater" and "Urbania" stay Book Now.
// =============================================================================
import { destinations } from "./DestinationsData";
import { AIRPORT_ONEWAY_FARES, OUTSTATION_ROUND_FARES, HOME_DESTINATION_FARES } from "./payFares";
import type { FareRow, PayCarId } from "./payFares";

const FLEET_TO_CAR: Record<string, PayCarId> = {
  "Swift Dzire": "sedan",
  Ertiga: "suv",
  "Innova Crysta": "innova_crysta",
  "Tempo Traveller": "tempo_traveller",
};

export function carIdFromFleetName(name?: string | null): PayCarId | undefined {
  return name ? FLEET_TO_CAR[name] : undefined;
}

export const DEST_PAY_FARES: Record<string, Partial<FareRow>> = Object.fromEntries(
  destinations
    .filter((d) => d.fleetPrices && Object.keys(d.fleetPrices).length > 0)
    .map((d) => {
      const r: Partial<FareRow> = {};
      for (const [fleet, price] of Object.entries(d.fleetPrices ?? {})) {
        const car = FLEET_TO_CAR[fleet];
        if (car && typeof price === "number") r[car] = price;
      }
      return [d.slug, r];
    })
);

/** Price printed on a destination page for ANY fleet name (incl. 12 Seater / Urbania). Display only. */
export function destinationDisplayPrice(slug: string | undefined, fleetName: string): number | null {
  if (!slug) return null;
  const d = destinations.find((x) => x.slug === slug);
  const p = (d?.fleetPrices as Record<string, number | undefined> | undefined)?.[fleetName];
  return typeof p === "number" ? p : null;
}

export function destinationFare(slug: string | undefined, car: PayCarId | undefined): number | null {
  if (!slug || !car) return null;
  return DEST_PAY_FARES[slug]?.[car] ?? null;
}

/** Complete table the backend must hold (run: see BACKEND_CONTRACT.md). */
export function buildFullBackendFareTable(): Record<string, Partial<FareRow>> {
  const table: Record<string, Partial<FareRow>> = { airport_oneway: AIRPORT_ONEWAY_FARES };
  for (const [slug, r] of Object.entries(OUTSTATION_ROUND_FARES)) table[`out_round:${slug}`] = r;
  for (const [key, r] of Object.entries(HOME_DESTINATION_FARES)) table[`home:${key}`] = r;
  for (const [slug, r] of Object.entries(DEST_PAY_FARES)) table[`dest:${slug}`] = r;
  return table;
}
