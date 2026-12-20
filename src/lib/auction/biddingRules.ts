/**
 * Bidding rules and utilities for auction increments
 */

export interface BiddingTier {
  maxPrice: number;
  minIncrement: number;
  quickDeltas: number[];
}

const BIDDING_TIERS: BiddingTier[] = [
  {
    maxPrice: 10000,
    minIncrement: 500,
    quickDeltas: [500, 1000, 1500, 2000],
  },
  {
    maxPrice: 100000,
    minIncrement: 1000,
    quickDeltas: [1000, 2000, 5000, 10000],
  },
  {
    maxPrice: 1000000,
    minIncrement: 5000,
    quickDeltas: [5000, 10000, 20000],
  },
  {
    maxPrice: Infinity,
    minIncrement: 10000,
    quickDeltas: [10000, 20000, 50000],
  },
];

/**
 * Get minimum increment for a given current price
 * If marketEntryPrice is provided and < 1000, minimum increment is 500
 */
export function getMinIncrement(
  currentPrice: number,
  marketEntryPrice?: number | null,
): number {
  // Special condition: if market entry price is under 1000, minimum bid is 500
  if (marketEntryPrice != null && marketEntryPrice < 1000) {
    return 500;
  }

  const tier = BIDDING_TIERS.find((t) => currentPrice < t.maxPrice);
  return tier?.minIncrement ?? 10000;
}

/**
 * Get quick delta buttons for a given current price
 * Returns 3 quick delta options that are multiples of the minimum increment
 * If marketEntryPrice is provided and < 1000, minimum increment is 500
 */
export function getQuickDeltas(
  currentPrice: number,
  marketEntryPrice?: number | null,
): number[] {
  // Get the minimum increment first
  const minIncrement = getMinIncrement(currentPrice, marketEntryPrice);

  // Return 3 quick delta options that are multiples of minIncrement
  // These should be: 1x, 2x, and 4x (or similar progression)
  if (minIncrement === 500) {
    // Special case: if market entry price < 1000, use [500, 1000, 1500]
    if (marketEntryPrice != null && marketEntryPrice < 1000) {
      return [500, 1000, 1500];
    }
    // Otherwise standard for 500 increment
    return [500, 1000, 2000];
  } else if (minIncrement === 1000) {
    return [1000, 2000, 5000];
  } else if (minIncrement === 5000) {
    return [5000, 10000, 20000];
  } else if (minIncrement === 10000) {
    return [10000, 20000, 50000];
  }

  // Fallback: return multiples of minIncrement
  return [minIncrement, minIncrement * 2, minIncrement * 4];
}

/**
 * Validate bid increment
 * If marketEntryPrice is provided and < 1000, minimum increment is 500
 */
export function validateBidDelta(
  bidDelta: number,
  currentPrice: number,
  marketEntryPrice?: number | null,
): { valid: boolean; error?: string } {
  if (bidDelta <= 0) {
    return { valid: false, error: "الزيادة يجب أن تكون أكبر من صفر" };
  }

  const minIncrement = getMinIncrement(currentPrice, marketEntryPrice);
  if (bidDelta < minIncrement) {
    return {
      valid: false,
      error: `أقل زيادة مسموحة: ${minIncrement.toLocaleString("en-EN")}`,
    };
  }

  // Optional: Ensure delta is a multiple of minIncrement
  if (bidDelta % minIncrement !== 0) {
    return {
      valid: false,
      error: `الزيادة يجب أن تكون من مضاعفات ${minIncrement.toLocaleString("en-EN")} ر.س`,
    };
  }

  return { valid: true };
}

/** Mirrors Flutter `_availableBidOptions` for annual / yearly group live auctions. */
export function getAnnualAvailableBidOptions(highestBid: number): number[] {
  const hb = Number(highestBid);
  if (!Number.isFinite(hb) || hb < 0) {
    return [500, 1000, 2000, 5000];
  }

  const kMaxValue = Number.MAX_SAFE_INTEGER;
  if (hb >= 1_000_000 && hb <= kMaxValue) {
    return [50_000, 100_000, 200_000, 500_000];
  }
  if (hb >= 100_000 && hb <= 1_000_000) {
    return [5000, 10_000, 20_000];
  }
  if (hb >= 10_000 && hb <= 100_000) {
    return [1000, 2000, 5000, 10_000];
  }
  if (hb >= 0 && hb <= 1000) {
    return [500, 1000, 2000, 5000];
  }
  return [500, 1000, 2000, 5000];
}

/** Smallest allowed bid increment (delta on current price) for the annual tiers. */
export function getAnnualMinBidIncrement(highestBid: number): number {
  const opts = getAnnualAvailableBidOptions(highestBid);
  return Math.min(...opts);
}

export function getAnnualQuickDeltas(
  highestBid: number,
): number[] {
  return getAnnualAvailableBidOptions(highestBid);
}

/**
 * Validates increment for annual/yearly auctions (no “multiple of min” rule; Flutter uses discrete option lists).
 */
export function validateAnnualBidDelta(
  bidDelta: number,
  highestBid: number,
): { valid: true } | { valid: false; minRequiredIncrement: number } {
  if (!Number.isFinite(bidDelta) || bidDelta <= 0) {
    return { valid: false, minRequiredIncrement: getAnnualMinBidIncrement(highestBid) };
  }
  const minRequiredIncrement = getAnnualMinBidIncrement(highestBid);
  if (bidDelta < minRequiredIncrement) {
    return { valid: false, minRequiredIncrement };
  }
  return { valid: true };
}
