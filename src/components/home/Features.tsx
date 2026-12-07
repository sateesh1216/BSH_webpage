import { useMemo, useState } from "react";
import { MapPin, X, ChevronDown, ArrowRight, Car, ImageOff, Sparkles,  ShieldCheck, } from "lucide-react";
const arakuImg = "/assets/Home Page/Araku-taxi-service-Packages-bshtaxiservices.webp";
const lambasingiImg = "/assets/Home Page/lambasingi-taxi-service-Packages-bshtaxiservices.webp";
const simhachalamImg = "/assets/Home Page/temples-taxi-service-Packages-bshtaxiservices.webp";
const Airport = "/assets/Home Page/vizag-airport-taxi-services-bshtaxiservices.webp";
const RKbeach = "/assets/Home Page/Rkbeach-taxi-service-Packages-bshtaxiservices.webp";
const Vanjangi = "/assets/Home Page/vanajangi-taxi-services-bshtaxiservices.webp";
import { useBooking } from "../booking/BookingContext";
import { carIdFromName, getPayQuote, type TourId } from "../../lib/bookingPay";
import { CreditCard } from "lucide-react";
/**
 * BSH Taxi Services — "Explore Destinations" + "Estimate Your Fare"
 * -------------------------------------------------------------
 * PRICING MODEL CHANGE:
 *  - Fares are now STATIC, not calculated. Each destination defines a
 *    fixed price per vehicle (see `pay` on each Destination below),
 *    instead of deriving fare from distance × per-km rate.
 *  - "Distance" is still shown as informational context, but no longer
 *    feeds into the fare calculation.
 *  - To add/change a fare: edit TOUR_FARES (BookingWizard) or data/payFares.ts.
 *    Every vehicle name used in `vehicles` should have an entry there;
 *    if one is missing, the UI shows "--" for that combination.
 *
 * BOOKING BEHAVIOR:
 *  - "Book This Ride" no longer simulates a fake local booking. It opens
 *    the shared <InstantBookingCard> modal (via BookingContext), with
 *    the currently selected origin, destination, and vehicle pre-filled.
 *  - Functional behavior otherwise unchanged: clicking a destination card
 *    sets "To" and looks up the static fare for the selected vehicle;
 *    fare updates when destination or vehicle changes.
 *
 * RESPONSIVE NOTES:
 *  - Layout stacks to a single column below `lg`, with the fare estimator
 *    rendering under the destinations grid on phones/tablets.
 *  - The two-column field/summary split inside the estimator collapses to
 *    one column below `sm`, with a horizontal divider swapped in for the
 *    vertical one so the sections still read as separated.
 *  - Paddings, gaps, type sizes and tap targets scale down at the `xs`/`sm`
 *    breakpoints so nothing crowds or clips on narrow screens (~320px+).
 */

type Destination = {
  title: string;
  // distanceKm: number;
  image: string;
  /**
   * How this card is booked / paid. Fares come from ONE place so the price
   * shown here is exactly what Pay Now charges:
   *  - tour    -> TOUR_FARES (BookingWizard)       e.g. Araku, Vizag Local
   *  - fixed   -> HOME_DESTINATION_FARES (data/payFares.ts)
   *  - airport -> AIRPORT_ONEWAY_FARES (data/payFares.ts)
   */
  pay:
    | { service: "Tour"; tourId: TourId }
    | { service: "Outstation"; fareKey: string }
    | { service: "Airport" };
};

type Vehicle = {
  name: string;
  seats: number;
};

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1465447142348-e9952c393450?w=600&auto=format&fit=crop&q=60";

const vehicles: Vehicle[] = [
  { name: "Dzire", seats: 4 },
  { name: "Ertiga", seats: 6 },
  { name: "Innova Crysta", seats: 7 },
  { name: "Tempo Traveller", seats: 17 },
  // Book Now only (no fixed fare on the payment server) - fare is confirmed on call.
  { name: "Toyota Innova", seats: 7 },
  { name: "Fortuner", seats: 7 },
  { name: "12 Seater", seats: 12 },
  { name: "Urbania", seats: 16 },
];

const destinations: Destination[] = [
  {
    title: "Araku Valley",
    
    image: arakuImg,
        pay: { service: "Tour", tourId: "araku_1d" },
  },
  {
    title: "Lambasingi",
    // distanceKm: 100,
    image: lambasingiImg,
        pay: { service: "Outstation", fareKey: "lambasingi" },
  },
  {
    title: "Vanjangi Hills",
    // distanceKm: 90,
    image:
      Vanjangi,
        pay: { service: "Outstation", fareKey: "vanjangi" },
  },
  {
    title: "Vizag Local Package",
    // distanceKm: 15,
    image: RKbeach,
        pay: { service: "Tour", tourId: "vizag_local_tour_package" },
  },
  {
    title: "Simhachalam Temple",
    // distanceKm: 16,
    image: simhachalamImg,
        pay: { service: "Outstation", fareKey: "simhachalam" },
  },
  {
    title: "Alluri sitarama raju international airport",
    // distanceKm: 12,
    image: Airport,
        pay: { service: "Airport" },
  },
];

const ORIGIN = "Visakhapatnam";

function SectionHeading({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "center";
}) {
  return (
    <div
      className={`flex items-center gap-2 sm:gap-2.5 ${
        align === "center" ? "justify-center" : ""
      }`}
    >
      <span className="h-3.5 w-1.5 rounded-full bg-linear-to-b from-blue-500 to-blue-700 sm:h-4" />
      <h2 className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-slate-900 sm:text-[15px] sm:tracking-[0.08em]">
        {children}
      </h2>
    </div>
  );
}

export default function Features() {
  const { openBooking } = useBooking();
  const [vehicleName, setVehicleName] = useState(vehicles[0].name);
  const [destination, setDestination] = useState<Destination | null>(
    destinations[0]
  );
  const [origin, setOrigin] = useState<string | null>(ORIGIN);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [fallbackFailedImages, setFallbackFailedImages] = useState<Record<string, boolean>>({});

  const vehicle = useMemo(
    () => vehicles.find((v) => v.name === vehicleName) ?? vehicles[0],
    [vehicleName]
  );

  // Fare shown == fare charged: both come from getPayQuote().
  const carId = carIdFromName(vehicle.name);
  const quote = useMemo(() => {
    if (!origin || !destination) return null;
    const p = destination.pay;
    return getPayQuote({
      service: p.service,
      carId,
      localPackageId: "pkg8_80",
      tourId: p.service === "Tour" ? p.tourId : "araku_1d",
      fareKey: p.service === "Outstation" ? p.fareKey : undefined,
      drop: destination.title,
      roundTrip: true,
      // Airport fixed fare covers Vizag city transfers (pickup is Vizag here).
      airportOther: ORIGIN,
    });
  }, [origin, destination, carId]);
  const fare = quote?.fare ?? 0;

  const canBook = Boolean(origin) && Boolean(destination);

  function handleSelectDestination(d: Destination) {
    setDestination(d);
  }

  // Opens the shared InstantBookingCard modal with the estimator's current
  // selections pre-filled. intent "pay" makes Pay Now the primary action.
  function openFor(intent: "book" | "pay") {
    if (!canBook || !destination) return;
    const p = destination.pay;
    openBooking({
      vehicleName: vehicle.name,
      carId,
      pickup: origin ?? ORIGIN,
      drop: destination.title,
      resetTrip: true,
      intent,
      service: p.service,
      tourId: p.service === "Tour" ? p.tourId : undefined,
      fareKey: p.service === "Outstation" ? p.fareKey : undefined,
      roundTrip: p.service === "Outstation" ? true : undefined,
      airportOther: p.service === "Airport" ? ORIGIN : undefined,
    });
  }
  const handleBook = () => openFor("book");
  const handlePay = () => openFor("pay");

  return (
    <section className="relative w-full overflow-hidden bg-linear-to-b from-slate-50 via-slate-50 to-white py-8 sm:py-10">
      {/* Decorative background accents */}
      <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-blue-200/30 blur-3xl sm:-left-24 sm:-top-24 sm:h-72 sm:w-72" />
      <div className="pointer-events-none absolute -right-16 top-1/3 h-56 w-56 rounded-full bg-blue-100/40 blur-3xl sm:-right-24 sm:h-80 sm:w-80" />

      <div className="relative w-full px-4 sm:px-6 lg:px-10 xl:px-16">
        <div className="grid gap-5 sm:gap-8 lg:grid-cols-[1.2fr_1fr]">
          {/* ---------------- Destinations ---------------- */}
          <div className="flex flex-col rounded-2xl border border-slate-100 bg-white/90 p-4 shadow-[0_2px_20px_-4px_rgba(15,23,42,0.06)] backdrop-blur-sm transition-shadow duration-300 hover:shadow-[0_8px_30px_-6px_rgba(15,23,42,0.1)] sm:p-6 lg:p-7">
            <div className="mb-4 flex items-center justify-between sm:mb-6">
              <SectionHeading>Discover Amazing Destinations</SectionHeading>
              <a
                href="/destinations"
                className="group inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700 sm:text-sm"
              >
                View All
                <ArrowRight
                  size={14}
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </a>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              {destinations.map((d) => {
                const isActive = destination?.title === d.title;
                const imageFailed = failedImages[d.title];
                const fallbackFailed = fallbackFailedImages[d.title];
                return (
                  <button
                    key={d.title}
                    type="button"
                    onClick={() => handleSelectDestination(d)}
                    aria-pressed={isActive}
                    className={`group relative flex flex-col overflow-hidden rounded-xl bg-white text-left transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      isActive
                        ? "ring-2 ring-blue-600 shadow-lg shadow-blue-600/10"
                        : "ring-1 ring-slate-100 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/60"
                    }`}
                  >
                    <div className="relative h-24 overflow-hidden bg-slate-100 sm:h-28">
                      {fallbackFailed ? (
                        <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-300">
                          <ImageOff size={20} />
                        </div>
                      ) : (
                        <img
                          src={imageFailed ? FALLBACK_IMAGE : d.image}
                          alt={d.title}
                          loading="lazy"
                          onError={() => {
                            if (imageFailed) {
                              // The fallback image itself failed — give up and show the icon.
                              setFallbackFailedImages((prev) => ({
                                ...prev,
                                [d.title]: true,
                              }));
                            } else {
                              setFailedImages((prev) => ({
                                ...prev,
                                [d.title]: true,
                              }));
                            }
                          }}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      )}
                      {/* Gradient overlay for legibility + polish */}
                      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-slate-900/40 via-transparent to-transparent opacity-70" />

                      {/* Distance chip (informational only, not used in fare calc) */}
                      {/* <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur-sm">
                        <MapPin size={10} className="text-blue-600" />
                        {d.distanceKm} KM
                      </span> */}

                      {isActive && (
                        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white shadow ring-2 ring-white">
                          <svg
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            className="h-3 w-3"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 111.4-1.4L8.5 12l6.8-6.8a1 1 0 011.4 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </span>
                      )}
                    </div>
                    <div className="px-2.5 py-2 sm:px-3 sm:py-2.5">
                      <p className="text-[13px] font-semibold leading-tight text-slate-900 sm:text-sm">
                        {d.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400 sm:text-xs">
                        from Vizag
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ---------------- Fare estimator ---------------- */}
          <div className="flex flex-col rounded-2xl border border-slate-100 bg-white/90 p-4 shadow-[0_2px_20px_-4px_rgba(15,23,42,0.06)] backdrop-blur-sm transition-shadow duration-300 hover:shadow-[0_8px_30px_-6px_rgba(15,23,42,0.1)] sm:p-6 lg:p-7">
            <div className="mb-4 sm:mb-6">
              <SectionHeading align="center">
                Estimate Your Fare
              </SectionHeading>
            </div>

            <div className="grid flex-1 gap-x-6 gap-y-5 divide-y divide-slate-100 sm:grid-cols-2 sm:gap-y-4 sm:divide-x sm:divide-y-0">
              {/* ---- Left column: fields ---- */}
              <div className="space-y-4 sm:pr-6">
                {/* From */}
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-500">
                    From
                  </span>
                  <div
                    className={`flex items-center justify-between rounded-lg border px-3 py-2.5 transition-colors ${
                      origin
                        ? "border-slate-200 hover:border-blue-200"
                        : "border-dashed border-slate-300"
                    }`}
                  >
                    {origin ? (
                      <span className="flex items-center gap-2 text-sm text-slate-800">
                        <MapPin size={14} className="shrink-0 text-blue-600" />
                        <span className="truncate">{origin}</span>
                      </span>
                    ) : (
                      <span className="text-sm text-slate-400">
                        Enter pickup location
                      </span>
                    )}
                    {origin && (
                      <button
                        type="button"
                        aria-label="Clear pickup location"
                        onClick={() => setOrigin(null)}
                        className="shrink-0 rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  {!origin && (
                    <button
                      type="button"
                      onClick={() => setOrigin(ORIGIN)}
                      className="mt-1 text-xs font-medium text-blue-600 hover:underline"
                    >
                      Use {ORIGIN}
                    </button>
                  )}
                </label>

                {/* To */}
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-500">
                    To
                  </span>
                  <div
                    className={`flex items-center justify-between rounded-lg border px-3 py-2.5 transition-colors ${
                      destination
                        ? "border-slate-200 hover:border-blue-200"
                        : "border-dashed border-slate-300"
                    }`}
                  >
                    {destination ? (
                      <span className="flex items-center gap-2 text-sm text-slate-800">
                        <MapPin size={14} className="shrink-0 text-blue-600" />
                        <span className="truncate">{destination.title}</span>
                      </span>
                    ) : (
                      <span className="text-sm text-slate-400">
                        Pick a destination
                      </span>
                    )}
                    {destination && (
                      <button
                        type="button"
                        aria-label="Clear drop location"
                        onClick={() => setDestination(null)}
                        className="shrink-0 rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </label>

                {/* Vehicle */}
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-500">
                    Vehicle
                  </span>
                  <div className="relative">
                    <Car
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-blue-600"
                    />
                    <select
                      value={vehicleName}
                      onChange={(e) => setVehicleName(e.target.value)}
                      className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-800 transition-colors hover:border-blue-200 focus:border-blue-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      {vehicles.map((v) => (
                        <option key={v.name} value={v.name}>
                          {v.name} · {v.seats} seater
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={14}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </label>
              </div>

              {/* ---- Right column: distance / fare / book ---- */}
              <div className="flex flex-col space-y-4 pt-5 sm:space-y-5 sm:pl-6 sm:pt-0">
                {/* Fare Card */}
                <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-blue-600 via-blue-700 to-indigo-700 p-4 text-center shadow-xl shadow-blue-600/20 sm:p-5">
                  {/* Background Decoration */}
                  <Sparkles
                    size={60}
                    className="absolute -right-3 -top-3 text-white/10"
                  />

                  <div className="absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
                  <div className="absolute -right-8 bottom-0 h-20 w-20 rounded-full bg-white/10 blur-xl" />

                  <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-100 sm:text-xs">
                    Fixed Fare
                  </p>

                  <h2 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {fare ? `₹${fare.toLocaleString("en-IN")}` : carId ? "--" : "On call"}
                  </h2>

                  <p className="mt-1 text-xs text-blue-100">
                    No Hidden Charges
                  </p>
                </div>

                {/* Book Button — opens the InstantBookingCard modal, pre-filled */}
                <button
                  type="button"
                  disabled={!canBook}
                  onClick={handleBook}
                  className={`group flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold text-white transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
                    !canBook
                      ? "cursor-not-allowed bg-slate-300"
                      : "bg-linear-to-r from-blue-600 to-blue-700 shadow-lg shadow-blue-600/25 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/30 active:translate-y-0"
                  }`}
                >
                  {!canBook ? (
                    "Select Pickup & Drop"
                  ) : (
                    <>
                      Book This Ride
                      <ArrowRight
                        size={16}
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>

                {/* Pay Now — same fixed fare as shown above */}
                {canBook && quote && (
                  <button
                    type="button"
                    onClick={handlePay}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-blue-600 bg-white py-3 text-sm font-semibold text-blue-700 transition-all duration-300 hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <CreditCard size={16} />
                    Pay Now ₹{quote.fare.toLocaleString("en-IN")}
                  </button>
                )}

                {/* Secure Booking Card */}
                <div className="rounded-2xl border border-blue-100 bg-linear-to-r from-slate-50 to-blue-50 p-3.5 sm:p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 sm:h-10 sm:w-10">
                      <ShieldCheck className="h-4.5 w-4.5 text-blue-600 sm:h-5 sm:w-5" />
                    </div>

                    <div>
                      <h4 className="text-sm font-semibold text-slate-800">
                        100% Secure Booking
                      </h4>

                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Your information is encrypted and completely safe with BSH Taxi
                        Services.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}