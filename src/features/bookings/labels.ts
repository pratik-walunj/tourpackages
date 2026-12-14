import type { BookingKind, BookingStatus } from "@/generated/prisma/enums";

export const BOOKING_STATUS: Record<BookingStatus, { short: string; title: string; text: string }> = {
  REQUESTED: { short: "Requested", title: "We have received your request", text: "This is not a confirmed booking yet. We are checking availability, and will send you a quotation. You have not been charged." },
  AWAITING_PAYMENT: { short: "Awaiting payment", title: "Complete your payment", text: "Your booking will be confirmed once the payment has been verified." },
  CONFIRMED: { short: "Confirmed", title: "Your booking is confirmed", text: "Your payment has been verified. We will share the details and contacts before you travel." },
  CANCELLATION_REQUESTED: { short: "Cancellation requested", title: "Cancellation requested", text: "We are working out the charges and will contact you before cancelling anything." },
  CANCELLED: { short: "Cancelled", title: "This booking is cancelled", text: "Any refund due is listed below." },
  COMPLETED: { short: "Completed", title: "We hope you enjoyed your trip", text: "This booking is complete." },
  EXPIRED: { short: "Expired", title: "The hold on your seats has ended", text: "Payment was not completed in time, so the seats were released. You have not been charged." },
};

type Named = { package?: { title: string; isDemo?: boolean } | null; title: string; isDemo: boolean };
/** Tours take their name from the package. Hotel and vehicle bookings carry their own. */
export const bookingTitle = (b: Pick<Named, "package" | "title">) => b.package?.title ?? b.title;
export const isSample = (b: Named) => b.package?.isDemo ?? b.isDemo;
export const BOOKING_KIND: Record<BookingKind, string> = { PACKAGE: "Tour", HOTEL: "Hotel", VEHICLE: "Vehicle" };
/** What was asked for, as label and value pairs saved with the booking. */
export const bookingDetails = (v: unknown) => (Array.isArray(v) ? (v as [string, string][]) : []);
