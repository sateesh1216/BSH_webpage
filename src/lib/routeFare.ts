// =============================================================================
// UNIVERSAL ROUTE FARE  -  "type From + To, see the fare"
// -----------------------------------------------------------------------------
// One resolver used by the home booking module, the booking popup and the
// route pages, so the same From -> To always gives the same price.
//
//   * Outstation: fixed ROUND-TRIP fares for routes between Vizag and a known
//     destination (Araku, Srikakulam, Bobbili, Tirupati, Simhachalam ...).
//     Either direction works (Vizag -> Araku or Araku -> Vizag).
//   * Airport:    fixed one-way fare for transfers inside Vizag city.
//   * Anything else -> null  => the UI says "fare confirmed on call".
//
// No amount is ever sent to the server; it only receives planA + vehicle_key
// and prices the trip itself (backend webFares.json).
// This file must NOT import BookingWizard (avoids a circular import).
// =============================================================================
import {
  airportFare,
  findOutstationSlug,
  isVizagCityPlace,
  outstationRoundFare,
  OUTSTATION_ROUND_FARES,
  type PayCarId,
} from "../data/payFares";
import { DEST_PAY_FARES, destinationFare } from "../data/destinationPayFares";

export interface RouteQuote {
  fare: number;
  /** Server fare key (planA). */
  planA: string;
  vehicle_key: PayCarId;
  /** Human label of the matched destination, e.g. "Araku". */
  label: string;
}

// ---- destination-page routes that are not in the outstation price list ----
const NOT_A_ROUTE = new Set(["vizag-local", "vizag-airport"]);
const GENERIC_WORDS = new Set(["temple", "hills", "hill", "valley", "taxi"]);

function destAliases(slug: string): string[] {
  const words = slug.split("-");
  const core = words.filter((w) => !GENERIC_WORDS.has(w)).join(" ");
  return Array.from(new Set([words.join(" "), core].filter((a) => a.length >= 4)));
}

const DEST_ROUTES: { slug: string; aliases: string[] }[] = Object.keys(DEST_PAY_FARES)
  .filter((slug) => !NOT_A_ROUTE.has(slug) && !(`vizag-to-${slug}-taxi` in OUTSTATION_ROUND_FARES))
  .map((slug) => ({ slug, aliases: destAliases(slug) }));

const clean = (t?: string | null) =>
  (t ?? "").toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();

function findDestSlug(text?: string | null): string | null {
  const t = clean(text);
  if (t.length < 4) return null;
  for (const r of DEST_ROUTES) if (r.aliases.some((a) => t.includes(a))) return r.slug;
  return null;
}

type Match = { kind: "out"; slug: string } | { kind: "dest"; slug: string };

function matchPlace(text?: string | null): Match | null {
  const out = findOutstationSlug(text);
  if (out) return { kind: "out", slug: out };
  const dest = findDestSlug(text);
  if (dest) return { kind: "dest", slug: dest };
  return null;
}

const nice = (slug: string) =>
  slug
    .replace(/^vizag-to-/, "")
    .replace(/-taxi$/, "")
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

/**
 * Which fixed-fare route (if any) do From and To describe?
 * One end must be Vizag (or blank = default Vizag pickup), the other a known destination.
 */
export function matchFixedRoute(from?: string | null, to?: string | null): Match | null {
  const fromBlank = clean(from).length === 0;
  const toBlank = clean(to).length === 0;
  const toMatch = matchPlace(to);
  const fromMatch = matchPlace(from);

  // a "Vizag end" is a Vizag city place that is NOT itself a destination (e.g. Simhachalam)
  const vizagEnd = (t?: string | null) => isVizagCityPlace(t) && !matchPlace(t);

  // Vizag -> destination
  if (toMatch && (fromBlank || vizagEnd(from))) return toMatch;
  // destination -> Vizag (return journey)
  if (fromMatch && (toBlank || vizagEnd(to))) return fromMatch;
  return null;
}

function routeFareFor(m: Match, car: PayCarId): { fare: number; planA: string } | null {
  if (m.kind === "out") {
    const fare = outstationRoundFare(m.slug, car);
    return fare == null ? null : { fare, planA: `out_round:${m.slug}` };
  }
  const fare = destinationFare(m.slug, car);
  return fare == null ? null : { fare, planA: `dest:${m.slug}` };
}

/** Fixed fares exist for ROUND trips only. Returns null for one-way. */
export function quoteRoute(i: {
  from?: string | null;
  to?: string | null;
  carId?: PayCarId;
  roundTrip: boolean;
}): RouteQuote | null {
  if (!i.carId || !i.roundTrip) return null;
  const m = matchFixedRoute(i.from, i.to);
  if (!m) return null;
  const f = routeFareFor(m, i.carId);
  return f ? { ...f, vehicle_key: i.carId, label: nice(m.slug) } : null;
}

/** For hints: this From/To has a fixed round-trip fare (even if one-way is selected). */
export function routeHasFixedRoundFare(from?: string | null, to?: string | null): string | null {
  const m = matchFixedRoute(from, to);
  return m ? nice(m.slug) : null;
}

/** Airport transfer inside Vizag city (the non-airport end is entered by the customer). */
export function quoteAirport(i: { other?: string | null; carId?: PayCarId }): RouteQuote | null {
  if (!i.carId || !isVizagCityPlace(i.other)) return null;
  const fare = airportFare(i.carId);
  return fare == null ? null : { fare, planA: "airport_oneway", vehicle_key: i.carId, label: "Airport transfer" };
}
