import { useState, type ElementType, type ReactNode } from "react";
import {
  MapPin,
  Calendar as CalendarIcon,
  Clock,
  User,
  Phone,
  Mail,
  MessageCircle,
  ShieldCheck,
  Car,
  Check,
  Users,
  CreditCard,
  Send,
  Loader2,
  AlertCircle,
  ArrowLeftRight,
  Navigation,
  Plane,
  Briefcase,
  ArrowRight,
  Zap,
} from "lucide-react";

import LocationAutocomplete, {
  POPULAR_PICKUP_PLACES,
  POPULAR_DROP_PLACES,
} from "./LocationAutocomplete";
import { useBooking } from "./BookingContext";
import {
  SUPPORT_PHONE,
  SUPPORT_PHONE_DISPLAY,
  makeBookingId,
  type TabKey,
} from "../../data/bookingConfig";
import { routeHasFixedRoundFare } from "../../lib/routeFare";
import { destinationDisplayPrice } from "../../data/destinationPayFares";
import { submitEnquiry, startPayNow, ApiError, type BookingPayload } from "../../lib/api";
import {
  CAR_TYPES,
  LOCAL_PACKAGES,
  TOUR_PACKAGES,
  SERVICE_TYPE_LABEL,
  carIdFromName,
  cleanIndianMobile,
  formatINR,
  getPayQuote,
  validateContact,
  type CarId,
  type LocalPackageId,
  type TourId,
} from "../../lib/bookingPay";

/**
 * Vehicles that are Book Now only (the payment server has no fixed fare id for
 * them). Together with CAR_TYPES this is the complete fleet. Images reuse the
 * closest existing photo - swap in real photos when available.
 */
const imgOf = (id: string) => CAR_TYPES.find((c) => c.id === id)!.image;
const EXTRA_VEHICLES = [
  { id: "innova", name: "Toyota Innova", subtitle: "Spacious MPV", image: imgOf("innova_crysta"), seats: 7, fleetName: "Innova" },
  { id: "fortuner", name: "Toyota Fortuner", subtitle: "Premium luxury SUV", image: imgOf("innova_crysta"), seats: 7, fleetName: "Fortuner" },
  { id: "twelve_seater", name: "12 Seater Tempo", subtitle: "Mid-size groups", image: imgOf("tempo_traveller"), seats: 12, fleetName: "12 Seater" },
  { id: "urbania", name: "Force Urbania", subtitle: "Luxury group travel", image: imgOf("tempo_traveller"), seats: 16, fleetName: "Urbania" },
] as const;
type ExtraId = (typeof EXTRA_VEHICLES)[number]["id"];

function extraIdFromName(name?: string | null): ExtraId | undefined {
  const n = (name ?? "").toLowerCase();
  if (!n) return undefined;
  if (n.includes("fortuner")) return "fortuner";
  if (n.includes("urbania")) return "urbania";
  if (n.includes("12")) return "twelve_seater";
  if (n.includes("innova") && !n.includes("crysta")) return "innova";
  return undefined;
}

interface InstantBookingCardProps {
  /** Pre-filled when opened from a specific fleet card's "Book Now". */
  vehicleName?: string;
  /** Pre-filled pickup text, e.g. from the fare estimator's "From" field. */
  initialPickup?: string;
  /** Pre-filled drop text, e.g. from the fare estimator's selected destination. */
  initialDrop?: string;
  onClose: () => void;
}

// text-base (16px) below sm: avoids iOS Safari auto-zoom on input focus.
const INPUT_TEXT = "text-base sm:text-sm";
const LABEL_CLS = "mb-1.5 block text-xs font-semibold text-slate-600";
const BOX_CLS =
  "flex items-center gap-3 rounded-xl border bg-white px-3.5 py-3 shadow-sm transition-all duration-150 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10";
const BOX_OK = "border-slate-300";
const BOX_BAD = "border-red-400 ring-4 ring-red-100";
const ICON_CLS = "flex h-5 w-5 shrink-0 items-center justify-center text-primary";

const SERVICES: { key: TabKey; label: string; icon: ElementType; sub: string }[] = [
  { key: "Local", label: "Local", icon: Car, sub: "City hourly" },
  { key: "Outstation", label: "Outstation", icon: Navigation, sub: "One way / round" },
  { key: "Airport", label: "Airport", icon: Plane, sub: "Pickup & drop" },
  { key: "Tour", label: "Tour", icon: Briefcase, sub: "Packages" },
];

const STEPS = ["Trip", "Ride", "Confirm"];

function Field({
  id,
  label,
  icon: Icon,
  invalid,
  children,
}: {
  id: string;
  label: string;
  icon: ElementType;
  invalid?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className={LABEL_CLS}>
        {label}
      </label>
      <div className={`${BOX_CLS} ${invalid ? BOX_BAD : BOX_OK}`}>
        <span className={ICON_CLS}>
          <Icon size={16} />
        </span>
        {children}
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <span className="shrink-0 text-white/50">{label}</span>
      <span className="text-right font-semibold text-white">{value || "—"}</span>
    </div>
  );
}

const AIRPORT = "Visakhapatnam Airport (VTZ)";

function formatTime12h(t: string) {
  const [hStr, mStr] = t.split(":");
  const h = Number(hStr);
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${period}`;
}

export default function InstantBookingCard({
  vehicleName,
  initialPickup,
  initialDrop,
  onClose,
}: InstantBookingCardProps) {
  const { trip, preset } = useBooking();

  const [service, setService] = useState<TabKey>(
    () => preset.service ?? ((trip.tripType as TabKey) || "Outstation")
  );
  const [carId, setCarId] = useState<CarId | undefined>(
    () => (preset.carId as CarId | undefined) ?? carIdFromName(vehicleName)
  );
  const [localPackageId, setLocalPackageId] = useState<LocalPackageId>(
    () => (preset.localPackageId as LocalPackageId | undefined) ?? LOCAL_PACKAGES[0].id
  );
  const [tourId, setTourId] = useState<TourId>(
    () => (preset.tourId as TourId | undefined) ?? TOUR_PACKAGES[0].id
  );

  const todayIso = new Date().toISOString().split("T")[0];
  const [pickup, setPickup] = useState(initialPickup?.trim() ? initialPickup : "Visakhapatnam");
  const [drop, setDrop] = useState(initialDrop ?? "");
  const [roundTrip, setRoundTrip] = useState(() => Boolean(preset.roundTrip));
  const [airportDirection, setAirportDirection] = useState<"fromAirport" | "toAirport">("fromAirport");
  const [airportOther, setAirportOther] = useState(() => preset.airportOther ?? "");
  const [date, setDate] = useState(todayIso);
  const [time, setTime] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const [busy, setBusy] = useState<null | "pay" | "enquiry">(null);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [step, setStep] = useState(0);
  const [sentRef, setSentRef] = useState<string | null>(null);

  const [otherId, setOtherId] = useState<ExtraId | undefined>(() =>
    (preset.carId as CarId | undefined) ? undefined : extraIdFromName(vehicleName)
  );
  const extra = EXTRA_VEHICLES.find((v) => v.id === otherId) ?? null;
  const car = CAR_TYPES.find((c) => c.id === carId) ?? extra ?? null;
  const hasVehicle = Boolean(carId || otherId);
  const tourPkg = TOUR_PACKAGES.find((t) => t.id === tourId) ?? TOUR_PACKAGES[0];
  const localPkg = LOCAL_PACKAGES.find((p) => p.id === localPackageId) ?? LOCAL_PACKAGES[0];
  // Home-page destination fare only applies while the customer keeps that
  // service + destination; changing either falls back to normal rules.
  const fareKey =
    preset.fareKey && service === "Outstation" && drop.trim() === (initialDrop ?? "").trim()
      ? preset.fareKey
      : undefined;
  // Destination-page fare: valid only while the customer keeps the page's service + destination.
  const destSlug =
    preset.destSlug &&
    service === preset.service &&
    (service !== "Outstation" || drop.trim() === (initialDrop ?? "").trim())
      ? preset.destSlug
      : undefined;
  const quoteInput = { service, localPackageId, tourId, pickup, drop, roundTrip, airportOther, fareKey, destSlug };
  const quote = getPayQuote({ ...quoteInput, carId });
  const payable = quote !== null;
  const fare = quote ? quote.fare : null;
  // Book-Now-only vehicles can still show the destination page's printed price.
  const extraPrice = (v: (typeof EXTRA_VEHICLES)[number]) =>
    destSlug ? destinationDisplayPrice(destSlug, v.fleetName) : null;
  const shownFare: number | null = fare ?? (extra ? extraPrice(extra) : null);
  // Fares shown on the vehicle list (per car) use the same resolver.
  const fareForCar = (id: CarId) => getPayQuote({ ...quoteInput, carId: id })?.fare ?? null;
  // Local / Tour are always fixed-fare; Outstation / Airport only when a fixed fare exists.
  const hasFixedFares = service === "Local" || service === "Tour" || CAR_TYPES.some((c) => fareForCar(c.id) !== null);

  const airportPickup = airportDirection === "fromAirport" ? AIRPORT : airportOther;
  const airportDrop = airportDirection === "fromAirport" ? airportOther : AIRPORT;

  function changeService(next: TabKey) {
    setService(next);
    setError(null);
  }

  // ---- validation (same rules as the home wizard) ----
  function validateTripFields(): string | null {
    if (service === "Local" && pickup.trim().length < 3) return "Please enter a pickup location.";
    if (service === "Outstation") {
      if (pickup.trim().length < 3) return "Please enter a pickup location.";
      if (drop.trim().length < 3) return "Please enter a drop location.";
    }
    if (service === "Airport" && airportOther.trim().length < 3)
      return airportDirection === "fromAirport"
        ? "Please enter a drop location."
        : "Please enter a pickup location.";
    if (!date) return "Please choose a travel date.";
    if (service !== "Tour" && !time) return "Please choose a pickup time.";
    return null;
  }

  function validateTrip(): string | null {
    return validateTripFields() ?? (!hasVehicle ? "Please choose a vehicle." : null);
  }

  function validateAll(): string | null {
    const problem = validateTrip() ?? validateContact({ name, mobile: phone, email });
    if (problem) setSubmitted(true);
    return problem;
  }

  // Inline field state (red highlight only after the first failed attempt)
  const badName = submitted && name.trim().length < 2;
  const badPhone = submitted && !cleanIndianMobile(phone);
  const badEmail = submitted && email.trim() !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const badTime = submitted && service !== "Tour" && !time;

  function buildPayload(): BookingPayload {
    const base = {
      customer_name: name.trim(),
      mobile: phone.trim(),
      customer_email: email.trim() || undefined,
      vehicle: car?.name,
      passengers: car?.seats,
      travel_date: date,
      travel_time: time || undefined,
    };
    if (service === "Local") {
      return {
        ...base,
        service_type: SERVICE_TYPE_LABEL.Local,
        pickup_location: pickup.trim(),
        drop_location: pickup.trim(),
        notes: `Local package: ${localPkg.label}. ${shownFare !== null ? `Fare shown on website: ${formatINR(shownFare)}.` : "Fare to be confirmed on call."} Booked from website.`,
      };
    }
    if (service === "Outstation") {
      return {
        ...base,
        service_type: SERVICE_TYPE_LABEL.Outstation,
        pickup_location: pickup.trim(),
        drop_location: drop.trim(),
        notes: `${roundTrip ? "Round Trip" : "One Way"}. ${shownFare !== null ? `Fare shown on website: ${formatINR(shownFare)}.` : "Fare to be confirmed on call."} Booked from website.`,
      };
    }
    if (service === "Airport") {
      return {
        ...base,
        service_type: SERVICE_TYPE_LABEL.Airport,
        pickup_location: airportPickup.trim(),
        drop_location: airportDrop.trim(),
        notes: `${airportDirection === "fromAirport" ? "Airport to City" : "City to Airport"}. ${shownFare !== null ? `Fare shown on website: ${formatINR(shownFare)}.` : "Fare to be confirmed on call."} Booked from website.`,
      };
    }
    return {
      ...base,
      service_type: SERVICE_TYPE_LABEL.Tour,
      tour_package_type: tourPkg.name,
      notes: `Tour: ${tourPkg.name} (${tourPkg.days}D/${tourPkg.nights}N). ${shownFare !== null ? `Fare shown on website: ${formatINR(shownFare)}.` : "Fare to be confirmed on call."} Booked from website.`,
    };
  }

  // ---- Book Now -> POST /api/enquiries ----
  async function handleEnquiry() {
    if (busy) return;
    const problem = validateAll();
    if (problem) return setError(problem);
    setError(null);
    setBusy("enquiry");
    try {
      const res = await submitEnquiry(buildPayload());
      setSentRef(res.enquiry?.enquiry_number ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to send your booking request.");
    } finally {
      setBusy(null);
    }
  }

  // ---- Pay Now -> POST /api/payments/booking-now -> gateway ----
  async function handlePayNow() {
    if (busy) return;
    const problem = validateAll();
    if (problem) return setError(problem);
    if (!quote) {
      return setError(
        service === "Outstation"
          ? "Pay Now is available for Round Trip on fixed-fare routes. For this trip please use Book Now and we will confirm the fare."
          : service === "Airport"
            ? "Pay Now is available for airport transfers within Vizag city. For this trip please use Book Now."
            : "Pay Now is available only for fixed-fare trips. Please use Book Now."
      );
    }
    const plan = { planA: quote.planA, vehicle_key: quote.vehicle_key };
    const payFare = quote.fare;
    setError(null);
    setBusy("pay");
    try {
      const res = await startPayNow({ ...buildPayload(), ...plan });
      // Safety: never send the customer to the gateway for an amount other than the one shown.
      const charged = Number(res.payment?.amount ?? res.quote?.amount);
      if (Number.isFinite(charged) && charged !== payFare && charged !== payFare * 100) {
        throw new Error(
          `The payable amount (₹${Math.round(charged).toLocaleString("en-IN")}) does not match the fare shown (${formatINR(payFare)}). Payment was not started - please use Book Now and we will confirm.`
        );
      }
      if (!/^https?:\/\//i.test(res.redirectUrl || "")) {
        throw new Error("Could not open the payment page. Please try again.");
      }
      window.location.assign(res.redirectUrl);
      // keep "Redirecting..." state - the browser is leaving this page
    } catch (e) {
      setBusy(null);
      if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 429) {
        setError(`${e.message} If this keeps happening, please tap Book Now and we will confirm your fare on call.`);
      } else {
        setError(e instanceof Error ? e.message : "Unable to start the payment.");
      }
    }
  }

  // ---- WhatsApp (unchanged behaviour) ----
  function handleWhatsApp() {
    const problem = validateAll();
    if (problem) return setError(problem);
    setError(null);
    const p = buildPayload();
    const lines = [
      "Hi BSH Taxi Services, I'd like to book a ride:",
      `*Booking ID:* ${makeBookingId()}`,
      `*Name:* ${name.trim()}`,
      `*Phone:* ${phone.trim()}`,
      `*Service:* ${p.service_type}`,
      service === "Tour" ? `*Package:* ${tourPkg.name}` : null,
      service === "Local" ? `*Package:* ${localPkg.label}` : null,
      p.pickup_location ? `*Pickup:* ${p.pickup_location}` : null,
      service !== "Local" && p.drop_location ? `*Drop:* ${p.drop_location}` : null,
      `*Date:* ${date}`,
      time ? `*Time:* ${formatTime12h(time)}` : null,
      car ? `*Preferred Vehicle:* ${car.name}` : null,
      shownFare !== null ? `*Fare:* ${formatINR(shownFare)}` : null,
      "Please confirm my booking.",
    ].filter(Boolean);
    window.open(
      `https://wa.me/${SUPPORT_PHONE}?text=${encodeURIComponent(lines.join("\n"))}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  // ---- Success screen after Book Now ----
  if (sentRef !== null) {
    const recapRows: [string, string][] = [
      [
        "Trip",
        service === "Tour"
          ? tourPkg.name
          : service === "Local"
            ? "Local city trip"
            : `${service === "Airport" ? airportPickup : pickup} → ${service === "Airport" ? airportDrop : drop}`,
      ],
      ["When", date ? `${date}${time ? " · " + formatTime12h(time) : ""}` : ""],
      ["Ride", car?.name ?? ""],
      ["Fare", shownFare !== null ? formatINR(shownFare) : "Confirmed on call"],
    ];
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-white px-6 py-12 text-center">
        <div className="bk-check grid h-20 w-20 place-items-center rounded-full bg-emerald-500 text-white shadow-xl shadow-emerald-500/30">
          <Check size={40} strokeWidth={3} />
        </div>
        <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900">Booking request sent!</h3>
        <p className="mt-1 text-sm text-slate-500">Our team will call you shortly to confirm.</p>
        {sentRef && (
          <div className="mt-5 rounded-xl border-2 border-dashed border-slate-200 px-6 py-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Reference</p>
            <p className="text-lg font-extrabold tracking-wide text-slate-900">{sentRef}</p>
          </div>
        )}
        <p className="mt-4 max-w-xs text-sm text-slate-500">
          {name.trim().split(" ")[0]}, we will call{" "}
          <span className="font-bold text-slate-800">{cleanIndianMobile(phone)}</span>.
        </p>
        <div className="mt-4 w-full max-w-xs divide-y divide-slate-100 rounded-xl bg-slate-50 px-4 py-1 text-left ring-1 ring-slate-200">
          {recapRows
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 py-2 text-xs">
                <span className="text-slate-500">{k}</span>
                <span className="text-right font-semibold text-slate-800">{v}</span>
              </div>
            ))}
        </div>
        <a
          href={`tel:+${SUPPORT_PHONE}`}
          className="mt-3 flex items-center gap-2 py-1 text-sm font-semibold text-slate-600"
        >
          <Phone size={15} /> Need it sooner? Call {SUPPORT_PHONE_DISPLAY}
        </a>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full max-w-xs rounded-xl bg-slate-900 py-3.5 text-sm font-bold text-white"
        >
          Done
        </button>
        <button
          type="button"
          onClick={handleWhatsApp}
          className="mt-2 flex items-center gap-2 py-2 text-sm font-semibold text-emerald-600"
        >
          <MessageCircle size={16} /> Also chat on WhatsApp
        </button>
      </div>
    );
  }

  const spinner = <Loader2 size={18} className="animate-spin" />;
  const rideLabel = car?.name ?? null;
  const routeFrom = service === "Airport" ? airportPickup : pickup;
  const routeTo =
    service === "Local" ? "Local city trip" : service === "Tour" ? tourPkg.name : service === "Airport" ? airportDrop : drop;
  const whenLabel = date ? `${date}${time ? " · " + formatTime12h(time) : ""}` : null;

  function goNext() {
    if (step === 0) {
      const p = validateTripFields();
      if (p) {
        setSubmitted(true);
        return setError(p);
      }
    }
    if (step === 1 && !hasVehicle) return setError("Please choose a vehicle.");
    setError(null);
    setStep((s) => Math.min(2, s + 1));
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
      {/* ===================== SUMMARY PANE ===================== */}
      <aside className="relative shrink-0 overflow-hidden bg-slate-900 text-white sm:flex sm:w-[300px] sm:flex-col sm:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-primary/40 blur-3xl"
        />

        {/* mobile compact strip */}
        <div className="relative flex items-center justify-between gap-3 px-5 py-3 pr-16 sm:hidden">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">
              {preset.intent === "pay" ? "Pay & Book" : "Instant Booking"}
            </p>
            <p className="truncate text-sm font-extrabold">{SERVICES.find((s) => s.key === service)?.label} trip</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">Fare</p>
            <p className="text-base font-extrabold">{shownFare !== null ? formatINR(shownFare) : hasFixedFares && !hasVehicle ? "Choose a ride" : "On call"}</p>
          </div>
        </div>

        {/* desktop full panel */}
        <div className="relative hidden flex-col p-6 sm:flex">
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-white/80">
            <Zap size={11} className="fill-white" />
            {preset.intent === "pay" ? "Pay & Book" : "Instant Booking"}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight">
            {vehicleName ?? "Your ride, confirmed in minutes"}
          </h2>

          <div className="mt-5 grid h-28 place-items-center rounded-2xl bg-white/5 ring-1 ring-white/10">
            {car ? (
              <img src={car.image} alt={car.name} className="h-24 w-auto object-contain drop-shadow-xl" />
            ) : (
              <Car size={44} className="text-white/25" />
            )}
          </div>

          <div className="mt-4 divide-y divide-dashed divide-white/15">
            <SummaryRow label="Service" value={SERVICES.find((s) => s.key === service)?.label} />
            <SummaryRow label="From" value={routeFrom} />
            <SummaryRow label={service === "Tour" ? "Package" : "To"} value={routeTo} />
            {service === "Local" && <SummaryRow label="Package" value={localPkg.label} />}
            <SummaryRow label="When" value={whenLabel} />
            <SummaryRow label="Ride" value={rideLabel} />
          </div>
        </div>

        <div className="relative hidden p-6 pt-0 sm:block">
          <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/10">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">
              {shownFare !== null ? "Total fare" : "Fare"}
            </p>
            {shownFare !== null ? (
              <p className="text-3xl font-extrabold tracking-tight">{formatINR(shownFare)}</p>
            ) : hasFixedFares && !hasVehicle ? (
              <p className="text-base font-medium text-white/50">Choose a ride</p>
            ) : (
              <p className="text-lg font-bold text-amber-300">Confirmed on call</p>
            )}
            <p className="mt-1 text-[11px] text-white/50">Tolls, parking &amp; waiting extra.</p>
          </div>
          <a
            href={`tel:+${SUPPORT_PHONE}`}
            className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white"
          >
            <Phone size={12} /> {SUPPORT_PHONE_DISPLAY}
          </a>
        </div>
      </aside>

      {/* ===================== MAIN PANE ===================== */}
      <div className="flex min-h-0 flex-1 flex-col bg-white">
        {/* Stepper */}
        <ol className="flex shrink-0 items-center gap-2 border-b border-slate-100 px-5 py-3.5 pr-16 sm:px-8 sm:pr-16">
          {STEPS.map((label, i) => {
            const done = i < step;
            const active = i === step;
            return (
              <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
                <button
                  type="button"
                  disabled={i > step}
                  onClick={() => i < step && setStep(i)}
                  className="flex items-center gap-2 disabled:cursor-default"
                >
                  <span
                    className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold transition-colors ${
                      done
                        ? "bg-emerald-500 text-white"
                        : active
                          ? "bg-primary text-white ring-4 ring-primary/15"
                          : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {done ? <Check size={14} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={`text-xs font-bold ${active ? "text-slate-900" : "text-slate-400"}`}>{label}</span>
                </button>
                {i < STEPS.length - 1 && (
                  <span className={`h-0.5 flex-1 rounded-full ${done ? "bg-emerald-500" : "bg-slate-100"}`} />
                )}
              </li>
            );
          })}
        </ol>

        {/* Step content */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-8">
          {/* -------- STEP 1: TRIP -------- */}
          {step === 0 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-lg font-extrabold tracking-tight text-slate-900">What kind of trip?</h3>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {SERVICES.map(({ key, label, icon: Icon, sub }) => {
                    const active = service === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => changeService(key)}
                        className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all active:scale-[0.98] ${
                          active
                            ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <span
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${
                            active ? "bg-primary text-white" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <Icon size={18} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-bold text-slate-900">{label}</span>
                          <span className="block truncate text-[11px] text-slate-500">{sub}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3.5">
                {service === "Local" && (
                  <>
                    <LocationAutocomplete
                      id="instant-pickup"
                      label="Pickup Location"
                      value={pickup}
                      onChange={setPickup}
                      placeholder="Enter pickup location"
                      icon={MapPin}
                      limitToVizag
                      popularPlaces={POPULAR_PICKUP_PLACES}
                    />
                    <div>
                      <span className={LABEL_CLS}>Package</span>
                      <div className="grid grid-cols-2 gap-2.5">
                        {LOCAL_PACKAGES.map((p) => {
                          const active = localPackageId === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setLocalPackageId(p.id)}
                              className={`rounded-xl border p-3 text-left transition-all ${
                                active
                                  ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                                  : "border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              <span className="block text-sm font-bold text-slate-900">{p.label}</span>
                              <span className="block text-[11px] text-slate-500">{p.description}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                {service === "Outstation" && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { v: false, l: "One Way" },
                        { v: true, l: "Round Trip" },
                      ].map((o) => (
                        <button
                          key={o.l}
                          type="button"
                          onClick={() => setRoundTrip(o.v)}
                          className={`rounded-xl border py-2.5 text-sm font-bold transition-all ${
                            roundTrip === o.v
                              ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/20"
                              : "border-slate-200 text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          {o.l}
                        </button>
                      ))}
                    </div>
                    {!roundTrip && routeHasFixedRoundFare(pickup, drop) && (
                      <p className="-mt-1 text-xs font-medium text-primary">
                        Fixed fare available for {routeHasFixedRoundFare(pickup, drop)} round trip.{" "}
                        <button type="button" onClick={() => setRoundTrip(true)} className="font-bold underline">
                          Show round trip fare
                        </button>
                      </p>
                    )}
                    <LocationAutocomplete
                      id="instant-pickup"
                      label="Pickup Location"
                      value={pickup}
                      onChange={setPickup}
                      placeholder="Enter pickup location"
                      icon={MapPin}
                      limitToVizag
                      popularPlaces={POPULAR_PICKUP_PLACES}
                    />
                    <LocationAutocomplete
                      id="instant-drop"
                      label="Drop Location"
                      value={drop}
                      onChange={setDrop}
                      placeholder="Enter drop location"
                      icon={MapPin}
                      popularPlaces={POPULAR_DROP_PLACES}
                    />
                  </>
                )}

                {service === "Airport" && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setAirportDirection((d) => (d === "fromAirport" ? "toAirport" : "fromAirport"))
                      }
                      className="flex w-full items-center justify-between rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm font-bold text-primary"
                    >
                      <span className="flex items-center gap-2">
                        <Plane size={16} />
                        {airportDirection === "fromAirport" ? "Airport → City" : "City → Airport"}
                      </span>
                      <ArrowLeftRight size={16} />
                    </button>
                    <LocationAutocomplete
                      id="instant-airport-other"
                      label={airportDirection === "fromAirport" ? "Drop Location" : "Pickup Location"}
                      value={airportOther}
                      onChange={setAirportOther}
                      placeholder="Enter location in Vizag"
                      icon={MapPin}
                      limitToVizag
                      popularPlaces={POPULAR_PICKUP_PLACES}
                    />
                  </>
                )}

                {service === "Tour" && (
                  <div>
                    <span className={LABEL_CLS}>Tour package</span>
                    <div className="space-y-2">
                      {TOUR_PACKAGES.map((tp) => {
                        const active = tourId === tp.id;
                        return (
                          <button
                            key={tp.id}
                            type="button"
                            onClick={() => setTourId(tp.id)}
                            className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                              active
                                ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                                : "border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            <span
                              className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
                                active ? "border-primary bg-primary text-white" : "border-slate-300"
                              }`}
                            >
                              {active && <Check size={11} strokeWidth={4} />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold text-slate-900">{tp.name}</span>
                              <span className="block truncate text-[11px] text-slate-500">{tp.description}</span>
                            </span>
                            <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">
                              {tp.days}D/{tp.nights}N
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className={`grid gap-3 ${service === "Tour" ? "" : "grid-cols-2"}`}>
                  <Field id="instant-date" label="Travel date" icon={CalendarIcon}>
                    <input
                      id="instant-date"
                      type="date"
                      min={todayIso}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className={`w-full min-w-0 bg-transparent font-medium text-slate-800 outline-none ${INPUT_TEXT}`}
                    />
                  </Field>
                  {service !== "Tour" && (
                    <Field id="instant-time" label="Pickup time" icon={Clock} invalid={badTime}>
                      <input
                        id="instant-time"
                        type="time"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className={`w-full min-w-0 bg-transparent font-medium text-slate-800 outline-none ${INPUT_TEXT}`}
                      />
                    </Field>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* -------- STEP 2: RIDE -------- */}
          {step === 1 && (
            <div>
              <h3 className="text-lg font-extrabold tracking-tight text-slate-900">Choose your vehicle</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {hasFixedFares
                  ? "Fixed fares for your selected trip."
                  : service === "Outstation"
                    ? "Fare for this trip is confirmed on call. Tip: Round Trip on fixed routes (Araku, Srikakulam...) can be paid online."
                    : "Fare for this trip is confirmed on call."}
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[...CAR_TYPES, ...EXTRA_VEHICLES].map((v) => {
                  const isCore = CAR_TYPES.some((c) => c.id === v.id);
                  const active = isCore ? carId === v.id : otherId === v.id;
                  const price = isCore
                    ? fareForCar(v.id as CarId)
                    : extraPrice(v as (typeof EXTRA_VEHICLES)[number]);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        if (isCore) {
                          setCarId(v.id as CarId);
                          setOtherId(undefined);
                        } else {
                          setCarId(undefined);
                          setOtherId(v.id as ExtraId);
                        }
                        setError(null);
                      }}
                      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition-all duration-150 active:scale-[0.99] ${
                        active
                          ? "border-primary shadow-lg shadow-primary/15 ring-2 ring-primary/25"
                          : "border-slate-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                      }`}
                    >
                      {active && (
                        <span className="absolute right-2.5 top-2.5 z-10 grid h-6 w-6 place-items-center rounded-full bg-primary text-white shadow">
                          <Check size={13} strokeWidth={3} />
                        </span>
                      )}
                      <span className="grid h-28 place-items-center bg-linear-to-b from-slate-100 to-white">
                        <img
                          src={v.image}
                          alt={v.name}
                          loading="lazy"
                          className="h-24 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
                        />
                      </span>
                      <span className="flex items-end justify-between gap-2 p-3.5">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-extrabold text-slate-900">{v.name}</span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                            <Users size={11} /> {v.seats} seats · AC
                          </span>
                        </span>
                        {price !== null && (
                          <span className="shrink-0 text-base font-extrabold text-primary">{formatINR(price)}</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* -------- STEP 3: CONFIRM -------- */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-lg font-extrabold tracking-tight text-slate-900">Your details</h3>
                <p className="mt-0.5 text-xs text-slate-500">We use these to confirm your booking and send the receipt.</p>
              </div>

              <div className="space-y-3.5">
                <Field id="instant-name" label="Full name" icon={User} invalid={badName}>
                  <input
                    id="instant-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    autoComplete="name"
                    maxLength={100}
                    className={`w-full min-w-0 bg-transparent font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400 ${INPUT_TEXT}`}
                  />
                </Field>
                {badName && <p className="-mt-2 text-xs font-medium text-red-500">Please enter your full name.</p>}
                <Field id="instant-phone" label="Mobile number" icon={Phone} invalid={badPhone}>
                  <input
                    id="instant-phone"
                    value={phone}
                    onChange={(e) => {
                      // digits only; drop a pasted +91 / 91 prefix and a leading 0
                      let d = e.target.value.replace(/\D/g, "");
                      if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
                      if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
                      setPhone(d.slice(0, 10));
                    }}
                    placeholder="10 digit mobile number"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    aria-invalid={badPhone}
                    className={`w-full min-w-0 bg-transparent font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400 ${INPUT_TEXT}`}
                  />
                </Field>
                {badPhone && (
                  <p className="-mt-2 text-xs font-medium text-red-500">Enter a valid 10-digit mobile number.</p>
                )}
                <Field id="instant-email" label="Email (optional)" icon={Mail} invalid={badEmail}>
                  <input
                    id="instant-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="For payment receipt"
                    autoComplete="email"
                    className={`w-full min-w-0 bg-transparent font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400 ${INPUT_TEXT}`}
                  />
                </Field>
                {badEmail && <p className="-mt-2 text-xs font-medium text-red-500">Enter a valid email address.</p>}
              </div>

              {/* how the two options differ — removes the "which button?" doubt */}
              <div className="grid gap-2 sm:grid-cols-2">
                {payable && fare !== null && (
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-primary">
                      <CreditCard size={13} /> Pay Now
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                      Pay {formatINR(fare)} securely online. Your booking is confirmed once the payment succeeds.
                    </p>
                  </div>
                )}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <Send size={13} /> Book Now
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                    No payment now. Our team calls you to confirm your ride{shownFare === null ? " and fare" : ""}.
                  </p>
                </div>
              </div>

              {/* compact summary on mobile (desktop has the side pane) */}
              <div className="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200 sm:hidden">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">Trip summary</p>
                {[
                  ["Service", SERVICES.find((s) => s.key === service)?.label],
                  ["From", routeFrom],
                  [service === "Tour" ? "Package" : "To", routeTo],
                  ["When", whenLabel],
                  ["Ride", rideLabel],
                  ["Fare", shownFare !== null ? formatINR(shownFare) : "Confirmed on call"],
                ].map(([k, v]) => (
                  <div key={k as string} className="flex justify-between gap-3 py-1 text-xs">
                    <span className="text-slate-500">{k}</span>
                    <span className="text-right font-semibold text-slate-800">{v || "—"}</span>
                  </div>
                ))}
              </div>

              <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck size={13} className="shrink-0" />
                Secure booking. Tolls, parking &amp; waiting charges (if any) are extra.
              </p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="shrink-0 border-t border-slate-100 bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-8">
          {error && (
            <p className="mb-2.5 flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              <AlertCircle size={14} className="mt-0.5 shrink-0" /> {error}
            </p>
          )}

          {step < 2 ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition-colors hover:bg-slate-50 disabled:invisible"
              >
                Back
              </button>
              <button
                type="button"
                onClick={goNext}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-extrabold text-white shadow-lg shadow-primary/25 transition-all hover:bg-primary-hover active:scale-[0.99]"
              >
                Continue <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl border border-slate-200 px-5 py-3.5 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Back
                </button>
                {payable ? (
                  <button
                    type="button"
                    disabled={busy !== null || fare === null}
                    onClick={handlePayNow}
                    className="bk-shimmer relative flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary py-3.5 text-[15px] font-extrabold text-white shadow-lg shadow-primary/30 transition-all hover:bg-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy === "pay" ? (
                      <>
                        {spinner} Redirecting...
                      </>
                    ) : (
                      <>
                        <CreditCard size={18} /> Pay Now {formatINR(fare)}
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={handleEnquiry}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-[15px] font-extrabold text-white shadow-lg shadow-primary/30 transition-all hover:bg-primary-hover active:scale-[0.99] disabled:opacity-60"
                  >
                    {busy === "enquiry" ? (
                      <>
                        {spinner} Sending...
                      </>
                    ) : (
                      <>
                        <Send size={16} /> Book Now
                      </>
                    )}
                  </button>
                )}
              </div>
              <div className={`grid gap-2 ${payable ? "grid-cols-2" : "grid-cols-1"}`}>
                {payable && (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={handleEnquiry}
                    className="flex items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/5 py-3 text-sm font-bold text-primary transition-colors hover:bg-primary/10 disabled:opacity-60"
                  >
                    {busy === "enquiry" ? (
                      <>
                        {spinner} Sending...
                      </>
                    ) : (
                      <>
                        <Send size={15} /> Book Now
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleWhatsApp}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3 text-sm font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
                >
                  <MessageCircle size={16} /> WhatsApp
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
