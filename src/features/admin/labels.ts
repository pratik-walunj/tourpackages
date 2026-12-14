import type { EnquiryStatus, EnquiryType, IntegrationStatus, PaymentState, PaymentStatus, QuotationStatus, SupportStatus } from "@/generated/prisma/enums";

export const ENQUIRY_STATUS: Record<EnquiryStatus, string> = { NEW: "New", CONTACTED: "Contacted", QUALIFIED: "Qualified", QUOTED: "Quoted", WON: "Won", LOST: "Lost", SPAM: "Spam" };
export const ENQUIRY_TYPE: Record<EnquiryType, string> = { QUICK: "Quick enquiry", CUSTOM_TRIP: "Custom trip", CALLBACK: "Callback", PACKAGE: "Package", QUOTE: "Quote", CONTACT: "Contact form" };
export const QUOTE_STATUS: Record<QuotationStatus, string> = { DRAFT: "Draft", SENT: "Sent", ACCEPTED: "Accepted", DECLINED: "Changes requested", EXPIRED: "Expired or withdrawn" };
export const PAYMENT_STATUS: Record<PaymentStatus, string> = { CREATED: "Started", CAPTURED: "Received", FAILED: "Failed", REVIEW: "Needs checking" };
export const PAYMENT_STATE: Record<PaymentState, string> = { UNPAID: "Not paid", ADVANCE_PAID: "Advance paid", PAID: "Paid in full", PARTIALLY_REFUNDED: "Partly refunded", REFUNDED: "Refunded" };
export const SUPPORT_STATUS: Record<SupportStatus, string> = { OPEN: "Open", IN_PROGRESS: "In progress", RESOLVED: "Resolved" };
export const EVENT_STATUS: Record<IntegrationStatus, string> = { PENDING: "Waiting", SENT: "Sent", FAILED: "Retrying", DEAD: "Failed", SKIPPED: "Not sent (no CRM)" };
