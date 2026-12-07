import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import {
  TRIP_CONFIG,
  VEHICLES,
  makeDefaultTrip,
  type TabKey,
  type TripDetails,
  type Vehicle,
} from "../../data/bookingConfig";

export type { TabKey } from "../../data/bookingConfig";

type OpenBookingOptions = {

  vehicleName?: string;

  pickup?: string;

  drop?: string;

  resetTrip?: boolean;

  /** "pay" = opened from a Pay Now button (Pay Now is the primary action). */
  intent?: "book" | "pay";
  /** Service to pre-select inside the booking modal. */
  service?: TabKey;
  /** Local package id, e.g. "pkg8_80" | "pkg10_100". */
  localPackageId?: string;
  /** Tour package id, e.g. "araku_1d". */
  tourId?: string;
  /** Car id used by the payment API: sedan | suv | innova_crysta | tempo_traveller. */
  carId?: string;
  /** Home-page destination fare key (lambasingi | vanjangi | simhachalam). */
  fareKey?: string;
  /** Pre-select Round Trip for outstation fixed fares. */
  roundTrip?: boolean;
  /** Airport: the non-airport end (pickup or drop) when already known. */
  airportOther?: string;
  /** Destination page slug (data/DestinationsData) - enables that page's Pay Now fare. */
  destSlug?: string;
};

export type BookingPreset = Pick<
  OpenBookingOptions,
  "intent" | "service" | "localPackageId" | "tourId" | "carId" | "fareKey" | "roundTrip" | "airportOther" | "destSlug"
>;

type BookingContextValue = {
  trip: TripDetails;

  setTrip: (updater: (prev: TripDetails) => TripDetails) => void;
  vehicleName?: string;
  vehicle: Vehicle | null;
  selectedVehicleId?: string;
  setSelectedVehicleId: (id: string | undefined) => void;
  config: (typeof TRIP_CONFIG)[TabKey];
  setTripType: (tab: TabKey) => void;
  setTripOption: (option: string) => void;
  setPickup: (value: string) => void;
  setDrop: (value: string) => void;
  setDepartureDate: (value: string) => void;
  setPassengers: (value: string) => void;
  /** Extra hints passed by the last openBooking() call (Pay Now / package / car). */
  preset: BookingPreset;
  isOpen: boolean;
  openBooking: (options?: OpenBookingOptions) => void;
  closeBooking: () => void;
};

const BookingContext = createContext<BookingContextValue | null>(null);

export function useBooking() {
  const ctx = useContext(BookingContext);
  if (!ctx) {
    throw new Error("useBooking must be used within a <BookingProvider>");
  }
  return ctx;
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const [trip, setTrip] = useState<TripDetails>(makeDefaultTrip);
  const [vehicleName, setVehicleName] = useState<string | undefined>(undefined);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | undefined>(undefined);
  const [isOpen, setIsOpen] = useState(false);
  const [preset, setPreset] = useState<BookingPreset>({});

  const tripType: TabKey = (trip.tripType as TabKey) in TRIP_CONFIG ? (trip.tripType as TabKey) : "Outstation";
  const config = TRIP_CONFIG[tripType];

  const vehicle = useMemo(
    () => VEHICLES.find((v) => v.id === selectedVehicleId) ?? null,
    [selectedVehicleId]
  );

  function setTripType(tab: TabKey) {
    setTrip((prev) => ({ ...prev, tripType: tab, tripOption: TRIP_CONFIG[tab].tripOptions[0] }));
  }

  function setTripOption(tripOption: string) {
    setTrip((prev) => ({ ...prev, tripOption }));
  }

  function setPickup(pickup: string) {
    setTrip((prev) => ({ ...prev, pickup }));
  }

  function setDrop(drop: string) {
    setTrip((prev) => ({ ...prev, drop }));
  }

  function setDepartureDate(travelDate: string) {
    setTrip((prev) => ({ ...prev, travelDate }));
  }

  function setPassengers(passengers: string) {
    setTrip((prev) => ({ ...prev, passengers }));
  }

  function openBooking(options?: OpenBookingOptions) {
    if (options?.resetTrip) {
      setTrip(makeDefaultTrip());
    }


    if (options?.pickup !== undefined) {
      setTrip((prev) => ({ ...prev, pickup: options.pickup! }));
    }
    if (options?.drop !== undefined) {
      setTrip((prev) => ({ ...prev, drop: options.drop! }));
    }

    setVehicleName(options?.vehicleName);
    setPreset({
      intent: options?.intent,
      service: options?.service,
      localPackageId: options?.localPackageId,
      tourId: options?.tourId,
      carId: options?.carId,
      fareKey: options?.fareKey,
      roundTrip: options?.roundTrip,
      airportOther: options?.airportOther,
      destSlug: options?.destSlug,
    });

    if (options?.vehicleName) {
      const match = VEHICLES.find(
        (v) => v.name.toLowerCase() === options.vehicleName!.toLowerCase()
      );
      setSelectedVehicleId(match?.id);
    } else {
      setSelectedVehicleId(undefined);
    }

    setIsOpen(true);
  }

  function closeBooking() {
    setIsOpen(false);
  }

  const value: BookingContextValue = {
    trip,
    setTrip,
    vehicleName,
    vehicle,
    selectedVehicleId,
    setSelectedVehicleId,
    config,
    setTripType,
    setTripOption,
    setPickup,
    setDrop,
    setDepartureDate,
    setPassengers,
    preset,
    isOpen,
    openBooking,
    closeBooking,
  };

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}