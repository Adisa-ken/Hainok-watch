import { formatNaira, type StoreGp9Pricing } from './orderPricing';

export const PRICING_LIMITS = {
  gp9Min: 1000,
  gp9Max: 5000000,
  deliveryFeeMin: 0,
  deliveryFeeMax: 500000,
  watchPriceMin: 1000,
  watchPriceMax: 50000000,
  customPriceLabelMax: 40,
} as const;

export interface CatalogWatchPriceRecord {
  watchId: string;
  modelCode: string;
  priceNgn: number;
  regularPriceNgn: number;
}

export interface Gp9PricingFormDraft {
  regularPriceRaw: string;
  offerPriceRaw: string;
  lagosIslandFeeRaw: string;
  lagosMainlandFeeRaw: string;
  outsideLagosFeeRaw: string;
}

export function parseNairaInput(raw: string): number | null {
  const normalized = raw.replace(/[₦,\s]/g, '').trim();
  if (!normalized || !/^\d+$/.test(normalized)) {
    return null;
  }
  const value = Number.parseInt(normalized, 10);
  if (!Number.isSafeInteger(value)) {
    return null;
  }
  return value;
}

export function validateGp9PricingInput(
  draft: Gp9PricingFormDraft,
): { ok: true; payload: StoreGp9Pricing } | { ok: false; error: string } {
  const regularPriceNgn = parseNairaInput(draft.regularPriceRaw);
  const offerPriceNgn = parseNairaInput(draft.offerPriceRaw);
  const lagosIslandFee = parseNairaInput(draft.lagosIslandFeeRaw);
  const lagosMainlandFee = parseNairaInput(draft.lagosMainlandFeeRaw);
  const outsideLagosFee = parseNairaInput(draft.outsideLagosFeeRaw);

  if (
    regularPriceNgn === null ||
    regularPriceNgn < PRICING_LIMITS.gp9Min ||
    regularPriceNgn > PRICING_LIMITS.gp9Max
  ) {
    return {
      ok: false,
      error: `Regular GP-9 price must be between ${formatNaira(PRICING_LIMITS.gp9Min)} and ${formatNaira(PRICING_LIMITS.gp9Max)}.`,
    };
  }

  if (
    offerPriceNgn === null ||
    offerPriceNgn < PRICING_LIMITS.gp9Min ||
    offerPriceNgn > PRICING_LIMITS.gp9Max
  ) {
    return {
      ok: false,
      error: `Offer GP-9 price must be between ${formatNaira(PRICING_LIMITS.gp9Min)} and ${formatNaira(PRICING_LIMITS.gp9Max)}.`,
    };
  }

  if (offerPriceNgn > regularPriceNgn) {
    return {
      ok: false,
      error: 'GP-9 offer price cannot be higher than the regular compare-at price.',
    };
  }

  const fees: Array<{ label: string; value: number | null }> = [
    { label: 'Lagos Island delivery fee', value: lagosIslandFee },
    { label: 'Lagos Mainland delivery fee', value: lagosMainlandFee },
    { label: 'Outside Lagos delivery fee', value: outsideLagosFee },
  ];

  for (const fee of fees) {
    if (
      fee.value === null ||
      fee.value < PRICING_LIMITS.deliveryFeeMin ||
      fee.value > PRICING_LIMITS.deliveryFeeMax
    ) {
      return {
        ok: false,
        error: `${fee.label} must be between ₦0 and ${formatNaira(PRICING_LIMITS.deliveryFeeMax)}.`,
      };
    }
  }

  return {
    ok: true,
    payload: {
      regularPriceNgn,
      offerPriceNgn,
      lagosIslandFee: lagosIslandFee!,
      lagosMainlandFee: lagosMainlandFee!,
      outsideLagosFee: outsideLagosFee!,
    },
  };
}

export function validateCatalogWatchPriceInput(input: {
  watchId: string;
  modelCode: string;
  priceRaw: string;
  regularPriceRaw?: string;
}): { ok: true; payload: CatalogWatchPriceRecord } | { ok: false; error: string } {
  const watchId = input.watchId.trim();
  const modelCode = input.modelCode.trim();

  if (!/^[A-Za-z0-9_-]{2,64}$/.test(watchId)) {
    return { ok: false, error: 'Invalid catalog watch identifier.' };
  }
  if (!/^[A-Za-z0-9_-]{2,24}$/.test(modelCode)) {
    return { ok: false, error: 'Invalid watch model code.' };
  }

  const priceNgn = parseNairaInput(input.priceRaw);
  if (
    priceNgn === null ||
    priceNgn < PRICING_LIMITS.watchPriceMin ||
    priceNgn > PRICING_LIMITS.watchPriceMax
  ) {
    return {
      ok: false,
      error: `Selling price must be between ${formatNaira(PRICING_LIMITS.watchPriceMin)} and ${formatNaira(PRICING_LIMITS.watchPriceMax)}.`,
    };
  }

  const regularRaw = (input.regularPriceRaw ?? '').trim();
  let regularPriceNgn = 0;
  if (regularRaw.length > 0) {
    const parsedRegular = parseNairaInput(regularRaw);
    if (parsedRegular === null) {
      return {
        ok: false,
        error: 'Compare-at price must be a whole Naira number or left blank.',
      };
    }
    if (parsedRegular > 0 && parsedRegular < priceNgn) {
      return {
        ok: false,
        error: 'Compare-at price must be at least equal to the selling price (or left blank).',
      };
    }
    if (parsedRegular > PRICING_LIMITS.watchPriceMax) {
      return {
        ok: false,
        error: `Compare-at price cannot exceed ${formatNaira(PRICING_LIMITS.watchPriceMax)}.`,
      };
    }
    regularPriceNgn = parsedRegular;
  }

  return {
    ok: true,
    payload: {
      watchId,
      modelCode,
      priceNgn,
      regularPriceNgn,
    },
  };
}

export function normalizeCustomWatchPriceLabel(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^\d[\d,\s]*$/.test(trimmed)) {
    const parsed = parseNairaInput(trimmed);
    if (parsed !== null && parsed > 0) {
      return formatNaira(parsed).slice(0, PRICING_LIMITS.customPriceLabelMax);
    }
  }
  return trimmed.slice(0, PRICING_LIMITS.customPriceLabelMax);
}
