/**
 * Pure browser-safe pricing preview helper.
 * Authoritative pricing & integrity signatures are ALWAYS recomputed on the server.
 */
export function calculateBookingPricing(params: {
  packagePriceUsd: number;
  addonsPriceUsd: number;
  depositPercentage: number;
  exchangeRateCop: number;
}) {
  const roundTwo = (v: number) => Math.round(v * 100) / 100;
  const packagePriceUsd = roundTwo(params.packagePriceUsd);
  const addonsPriceUsd = roundTwo(params.addonsPriceUsd);
  const totalPriceUsd = roundTwo(packagePriceUsd + addonsPriceUsd);
  const depositAmountUsd = roundTwo(
    (totalPriceUsd * params.depositPercentage) / 100
  );
  const balanceDueUsd = roundTwo(totalPriceUsd - depositAmountUsd);
  const depositAmountCop = Math.round(
    depositAmountUsd * params.exchangeRateCop
  );
  const depositAmountCopCents = depositAmountCop * 100;

  return {
    packagePriceUsd,
    addonsPriceUsd,
    totalPriceUsd,
    depositPercentage: params.depositPercentage,
    depositAmountUsd,
    balanceDueUsd,
    exchangeRateCop: params.exchangeRateCop,
    depositAmountCop,
    depositAmountCopCents,
  };
}
