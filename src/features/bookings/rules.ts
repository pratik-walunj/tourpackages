/**
 * Instant booking needs approved pricing and real inventory. Demonstration packages can
 * be booked instantly only with the mock gateway, so no real money is ever taken for them.
 */
export function canBookInstantly(
  pkg: { bookingMode: string; isDemo: boolean; priceVerified: boolean },
  rates: { verified: boolean },
  provider: string | undefined,
) {
  if (pkg.bookingMode !== "INSTANT" || !provider) return false;
  return provider === "mock" || (!pkg.isDemo && pkg.priceVerified && rates.verified);
}
