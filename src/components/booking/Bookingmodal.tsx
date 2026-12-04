import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { useBooking } from "./BookingContext";
import InstantBookingCard from "./Instantbookingcard";

export default function BookingModal() {
  const { isOpen, closeBooking, vehicleName, trip } = useBooking();

  // Close on Escape.
  useEffect(() => {
    if (!isOpen) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeBooking();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, closeBooking]);

  // Lock background scroll while the modal is open.
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-9999 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Instant booking"
    >
      {/* Backdrop - click outside to close */}
      <div
        aria-hidden
        onClick={closeBooking}
        className="bk-backdrop absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />

      {/* Bottom sheet on mobile, wide two-pane dialog from sm up */}
      <div className="bk-sheet relative flex h-[92vh] w-full flex-col overflow-hidden rounded-t-[24px] bg-white shadow-2xl sm:h-[680px] sm:max-h-[90vh] sm:max-w-4xl sm:rounded-[24px]">
        <button
          type="button"
          aria-label="Close"
          onClick={closeBooking}
          className="absolute right-3 top-3 z-30 grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-white text-slate-700 shadow-md ring-1 ring-slate-200 transition-all hover:bg-slate-100 hover:text-slate-900 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:right-4 sm:top-4"
        >
          <X size={18} strokeWidth={2.5} />
        </button>

        <InstantBookingCard
          vehicleName={vehicleName}
          initialPickup={trip.pickup}
          initialDrop={trip.drop}
          onClose={closeBooking}
        />
      </div>
    </div>,
    document.body
  );
}
