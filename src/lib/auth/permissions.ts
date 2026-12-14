export const PERMISSIONS = {
  "catalogue.manage": "Create and edit destinations, packages and itineraries",
  "pricing.manage": "Change prices, coupons and add-ons",
  "inventory.manage": "Manage departures and seats",
  "content.manage": "Edit guides, FAQs, pages, media and homepage",
  "reviews.manage": "Moderate reviews",
  "seo.manage": "Edit metadata overrides and redirects",
  "leads.manage": "View and work on enquiries and support requests",
  "quotes.manage": "Create and send quotations",
  "bookings.manage": "View and manage bookings",
  "payments.manage": "View payments and record refunds",
  "customers.view": "View customer records",
  "settings.manage": "Change website settings",
  "staff.manage": "Manage staff accounts and roles",
  "audit.view": "View audit logs and integration events",
} as const;
export type Permission = keyof typeof PERMISSIONS;

const all = Object.keys(PERMISSIONS) as Permission[];
export const ROLES: Record<string, { name: string; permissions: Permission[] }> = {
  owner: { name: "Owner", permissions: all },
  manager: { name: "Operations manager", permissions: all.filter((p) => !["staff.manage", "settings.manage"].includes(p)) },
  sales: { name: "Sales executive", permissions: ["leads.manage", "quotes.manage", "customers.view", "bookings.manage"] },
  editor: { name: "Content editor", permissions: ["catalogue.manage", "content.manage", "seo.manage", "reviews.manage"] },
  accounts: { name: "Accounts", permissions: ["payments.manage", "bookings.manage", "customers.view"] },
};
