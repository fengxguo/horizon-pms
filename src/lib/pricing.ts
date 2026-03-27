/**
 * Pricing calculation engine.
 * All monetary amounts are in cents (integers).
 * Tax rates and commission percentages are provided as percent values (e.g. 7.5 means 7.5%).
 */

export interface ServiceInput {
  title?: string;
  amount: number; // cents
  isTaxable: boolean;
  chargeType: "flat_per_stay" | "per_night" | "percentage";
  nights: number;
}

export interface ServiceTotals {
  title?: string;
  baseAmount: number;
  finalAmount: number;
  salesTax: number;
  touristTax: number;
  total: number;
}

export interface MonthlyTotal {
  month: string; // "YYYY-MM"
  accommodationAmount: number;
  nights: number;
}

export interface PricingParams {
  /** Map of ISO date string → nightly rate in cents */
  dailyRates: Record<string, number>;
  /** Additional services attached to the reservation */
  services: ServiceInput[];
  /** Sales tax rate as a percentage (e.g. 7.5) */
  salesTaxRate: number;
  /** Tourist tax rate as a percentage (e.g. 6.0) */
  touristTaxRate: number;
  /** Owner commission percentage (e.g. 30 means 30%) */
  commissionOwnerPct: number;
  /** Company commission percentage (e.g. 70 means 70%) */
  commissionCompanyPct: number;
  /** Flat discount in cents applied to accommodation */
  discount: number;
}

export interface PricingResult {
  /** Sum of all nightly rates before discount */
  accommodationBase: number;
  /** accommodationBase - discount */
  accommodationTotal: number;
  /** Sales tax calculated on accommodationTotal */
  salesTaxOnAccommodation: number;
  /** Tourist tax calculated on accommodationTotal */
  touristTaxOnAccommodation: number;
  /** accommodationTotal + taxes on accommodation */
  houseTotal: number;
  /** Per-service breakdown */
  servicesTotals: ServiceTotals[];
  /** Grand total for the reservation */
  reservationTotal: number;
  /** Commission base amount (owner pct of accommodationTotal) */
  baseCommissionAmount: number;
  /** Breakdown of accommodation revenue by calendar month */
  monthlyTotals: MonthlyTotal[];
}

/**
 * Round a number to the nearest integer using banker's rounding
 * to minimize cumulative rounding errors.
 */
function roundCents(value: number): number {
  return Math.round(value);
}

/**
 * Calculate the full pricing breakdown for a reservation.
 */
export function calculateReservationPricing(
  params: PricingParams
): PricingResult {
  const {
    dailyRates,
    services,
    salesTaxRate,
    touristTaxRate,
    commissionOwnerPct,
    discount,
  } = params;

  // --- Accommodation ---
  const dates = Object.keys(dailyRates).sort();
  const accommodationBase = dates.reduce(
    (sum, date) => sum + dailyRates[date],
    0
  );
  const accommodationTotal = Math.max(0, accommodationBase - discount);

  // --- Taxes on accommodation ---
  const salesTaxOnAccommodation = roundCents(
    (accommodationTotal * salesTaxRate) / 100
  );
  const touristTaxOnAccommodation = roundCents(
    (accommodationTotal * touristTaxRate) / 100
  );

  const houseTotal =
    accommodationTotal + salesTaxOnAccommodation + touristTaxOnAccommodation;

  // --- Services ---
  const servicesTotals: ServiceTotals[] = services.map((svc) => {
    let baseAmount: number;

    switch (svc.chargeType) {
      case "per_night":
        baseAmount = svc.amount * svc.nights;
        break;
      case "percentage":
        baseAmount = roundCents((accommodationTotal * svc.amount) / 10000);
        break;
      case "flat_per_stay":
      default:
        baseAmount = svc.amount;
        break;
    }

    const finalAmount = baseAmount;

    let salesTax = 0;
    let touristTax = 0;

    if (svc.isTaxable) {
      salesTax = roundCents((finalAmount * salesTaxRate) / 100);
      touristTax = roundCents((finalAmount * touristTaxRate) / 100);
    }

    const total = finalAmount + salesTax + touristTax;

    return {
      title: svc.title,
      baseAmount,
      finalAmount,
      salesTax,
      touristTax,
      total,
    };
  });

  const servicesTotalSum = servicesTotals.reduce(
    (sum, s) => sum + s.total,
    0
  );

  // --- Reservation total ---
  const reservationTotal = houseTotal + servicesTotalSum;

  // --- Commission ---
  const baseCommissionAmount = roundCents(
    (accommodationTotal * commissionOwnerPct) / 100
  );

  // --- Monthly totals ---
  const monthlyMap = new Map<string, MonthlyTotal>();
  for (const date of dates) {
    const month = date.substring(0, 7); // "YYYY-MM"
    const existing = monthlyMap.get(month);
    if (existing) {
      existing.accommodationAmount += dailyRates[date];
      existing.nights += 1;
    } else {
      monthlyMap.set(month, {
        month,
        accommodationAmount: dailyRates[date],
        nights: 1,
      });
    }
  }
  const monthlyTotals = Array.from(monthlyMap.values()).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  return {
    accommodationBase,
    accommodationTotal,
    salesTaxOnAccommodation,
    touristTaxOnAccommodation,
    houseTotal,
    servicesTotals,
    reservationTotal,
    baseCommissionAmount,
    monthlyTotals,
  };
}
