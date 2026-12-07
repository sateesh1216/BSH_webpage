// =============================================================================
// Shared helpers for "Book Now" + "Pay Now" outside the home BookingWizard.
// Uses the SAME fare tables and the SAME backend calls as the home page, so
// every page behaves identically. The browser never sends the price - the
// server decides the amount from planA + vehicle_key.
// =============================================================================
import {
  CAR_TYPES,
  LOCAL_FARES,
  LOCAL_PACKAGES,
  TOUR_FARES,
  TOUR_PACKAGES,
  type CarId,
  type LocalPackageId,
  type TourId,
} from "../components/booking/BookingWizard";
import type { TabKey } from "../data/bookingConfig";
import { destinationFare } from "../data/destinationPayFares";
import {
  airportFare,
  findOutstationSlug,
  homeDestinationFare,
  isVizagCityPlace,
  outstationRoundFare,
} from "../data/payFares";
import type { BookingPayload, PayNowPayload } from "./api";

export type { CarId, LocalPackageId, TourId };

/**
 * Map any car / vehicle name used across the site to the payment car id.
 * Returns undefined when the vehicle has no fixed fare on the server
 * (e.g. Fortuner, plain Innova) - those are Book Now only, never Pay Now,
 * so a customer can never be charged the wrong car's fare.
 */
export function carIdFromName(name?: string | null): CarId | undefined {
  const n = (name ?? "").toLowerCase();
  if (!n) return undefined;
  if (n.includes("crysta")) return "innova_crysta";
  if (n.includes("tempo") || n.includes("traveller") || n.includes("traveler")) return "tempo_traveller";
  if (n.includes("fortuner")) return undefined;
  if (n.includes("ertiga") || n.includes("suv")) return "suv";
  if (n.includes("dzire") || n.includes("etios") || n.includes("sedan") || n.includes("swift")) return "sedan";
  return undefined;
}

/** Fixed local fare (server table) for a car NAME + local package, or null. */
export function localFareFor(carName?: string | null, pkg: LocalPackageId = "pkg8_80"): number | null {
  const id = carIdFromName(carName);
  return id ? LOCAL_FARES[id]?.[pkg] ?? null : null;
}

/** "8hr-80km" / "8hr - 80km" / "8 Hours" -> "pkg8_80" ; 10hr -> "pkg10_100". */
export function localPackageFromLabel(label?: string | null): LocalPackageId | undefined {
  const s = (label ?? "").toLowerCase().replace(/[\s_-]/g, "");
  if (s.startsWith("8hr") || s.startsWith("8hour") || s.includes("80km")) return "pkg8_80";
  if (s.startsWith("10hr") || s.startsWith("10hour") || s.includes("100km")) return "pkg10_100";
  return undefined;
}

export const SERVICE_TYPE_LABEL: Record<TabKey, string> = {
  Local: "Local Taxi",
  Outstation: "Outstation Cab",
  Airport: "Airport Taxi",
  Tour: "Tour Package",
};

/**
 * Service types that CAN be paid online. Local / Tour are always fixed-fare.
 * Outstation / Airport are payable only when a fixed fare exists for the trip
 * (see getPayQuote) - otherwise the customer uses Book Now.
 */
export function isPayable(service: TabKey): boolean {
  return service === "Local" || service === "Tour" || service === "Outstation" || service === "Airport";
}

export interface PayQuote {
  /** Amount in rupees that will be shown AND charged. */
  fare: number;
  planA: string;
  vehicle_key: string;
}

export interface PayQuoteInput {
  service: TabKey;
  carId?: CarId;
  localPackageId: LocalPackageId;
  tourId: TourId;
  /** Outstation drop text (free text typed / pre-filled). */
  drop?: string;
  roundTrip?: boolean;
  /** Airport: the non-airport end of the trip. */
  airportOther?: string;
  /** Home-page destination card key (lambasingi | vanjangi | simhachalam). */
  fareKey?: string;
  /** Destination page slug; its own fleetPrices are the fixed fare. */
  destSlug?: string;
}

/**
 * Single place that answers "can this trip be paid online, for how much, and
 * which server fare key?". Returns null => show Book Now only.
 */
export function getPayQuote(i: PayQuoteInput): PayQuote | null {
  if (!i.carId) return null;
  const vehicle_key = i.carId;

  // Destination page fare (price on /destinations/<slug>) wins when present.
  const destPrice = destinationFare(i.destSlug, i.carId);
  if (destPrice !== null && i.destSlug) {
    return { fare: destPrice, planA: `dest:${i.destSlug}`, vehicle_key };
  }

  if (i.service === "Local") {
    const fare = LOCAL_FARES[i.carId]?.[i.localPackageId];
    return fare == null ? null : { fare, planA: i.localPackageId, vehicle_key };
  }
  if (i.service === "Tour") {
    const fare = TOUR_FARES[i.tourId]?.[i.carId];
    return fare == null ? null : { fare, planA: i.tourId, vehicle_key };
  }
  if (i.service === "Airport") {
    if (!isVizagCityPlace(i.airportOther)) return null;
    const fare = airportFare(i.carId);
    return fare == null ? null : { fare, planA: "airport_oneway", vehicle_key };
  }
  if (i.service === "Outstation") {
    // Home-page destination card (fixed package price)
    const homeFare = homeDestinationFare(i.fareKey, i.carId);
    if (homeFare !== null && i.fareKey) {
      return { fare: homeFare, planA: `home:${i.fareKey}`, vehicle_key };
    }
    // Fixed round-trip routes (Araku, Srikakulam, Bobbili ...)
    if (!i.roundTrip) return null;
    const slug = findOutstationSlug(i.drop);
    if (!slug) return null;
    const fare = outstationRoundFare(slug, i.carId);
    return fare == null ? null : { fare, planA: `out_round:${slug}`, vehicle_key };
  }
  return null;
}

export function getFixedFare(
  service: TabKey,
  carId: CarId,
  localPackageId: LocalPackageId,
  tourId: TourId
): number | null {
  if (service === "Local") return LOCAL_FARES[carId]?.[localPackageId] ?? null;
  if (service === "Tour") return TOUR_FARES[tourId]?.[carId] ?? null;
  return null;
}

/** "₹2,400" -> 2400 (null when there is no number). */
export function rupeesFromText(text?: string | number | null): number | null {
  if (typeof text === "number") return Number.isFinite(text) ? text : null;
  const digits = (text ?? "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : null;
}

/**
 * True only when the amount a page DISPLAYS for this car + local package is
 * exactly what Pay Now will charge (the server fare table). Pay Now buttons
 * next to a displayed price use this, so the shown amount is the paid amount.
 */
export function shownFareIsPayable(
  shown: string | number | null | undefined,
  carName: string | undefined,
  localPackageId: LocalPackageId | undefined
): boolean {
  const carId = carIdFromName(carName);
  const amount = rupeesFromText(shown);
  if (!carId || !localPackageId || amount === null) return false;
  return LOCAL_FARES[carId]?.[localPackageId] === amount;
}

export function formatINR(amount: number | null | undefined) {
  if (amount === null || amount === undefined) return "—";
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function cleanIndianMobile(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  const ten = digits.length > 10 ? digits.slice(-10) : digits;
  return /^[6-9]\d{9}$/.test(ten) ? ten : null;
}

export function validateContact(c: { name: string; mobile: string; email: string }): string | null {
  if (c.name.trim().length < 2) return "Please enter your name.";
  if (!cleanIndianMobile(c.mobile)) return "Please enter a valid 10-digit mobile number.";
  const email = c.email.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Please enter a valid email address.";
  return null;
}

/** planA / vehicle_key the server needs for Pay Now (null = not payable online). */
export function getPayPlan(
  service: TabKey,
  carId: CarId,
  localPackageId: LocalPackageId,
  tourId: TourId
): Pick<PayNowPayload, "planA" | "vehicle_key"> | null {
  if (service === "Local") return { planA: localPackageId, vehicle_key: carId };
  if (service === "Tour") return { planA: tourId, vehicle_key: carId };
  return null;
}

export { CAR_TYPES, LOCAL_PACKAGES, TOUR_PACKAGES };
export type { BookingPayload };
