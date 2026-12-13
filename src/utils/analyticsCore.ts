import type { AppView } from './appRoute';
import { OFFER_PRICE_NGN } from './orderPricing';

export const GP9_ITEM_ID = 'HAINOTEKO-GP9-COMBO';
export const GP9_ITEM_NAME = 'HainoTeko GP-9 Valued Combo (5-Piece Box)';
export const STORE_CURRENCY = 'NGN';

const GA4_ID_PATTERN = /^G-[A-Z0-9]{6,16}$/;

export interface GaItemPayload {
  item_id: string;
  item_name: string;
  item_brand?: string;
  item_category?: string;
  item_variant?: string;
  price?: number;
  quantity?: number;
}

export interface WatchAnalyticsInput {
  id: string;
  modelCode: string;
  collectionLabel: string;
  name: string;
  colorway: string;
}

export function isValidGaMeasurementId(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim().toUpperCase();
  if (!trimmed || trimmed.includes('XXXX') || trimmed.includes('PLACEHOLDER')) {
    return false;
  }
  return GA4_ID_PATTERN.test(trimmed);
}

export function resolveGaMeasurementId(
  envMeasurementId: string | null | undefined,
  firebaseMeasurementId: string | null | undefined,
): string | null {
  const candidates = [envMeasurementId, firebaseMeasurementId];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const normalized = candidate.trim().toUpperCase();
    if (isValidGaMeasurementId(normalized)) {
      return normalized;
    }
  }
  return null;
}

export function shouldTrackView(view: AppView): boolean {
  return view !== 'admin';
}

export function getPageMetadataForView(view: AppView): {
  path: string;
  title: string;
} {
  if (view === 'shop') {
    return {
      path: '/shop',
      title: 'Tichora Store — Luxury Wristwatches & WhatsApp Pricing',
    };
  }
  if (view === 'admin') {
    return {
      path: '/admin',
      title: 'Tichora Store — Admin Dashboard',
    };
  }
  return {
    path: '/',
    title: 'HainoTeko GP-9 Valued Combo — Dual Smartwatch & Executive Gift Set',
  };
}

export function buildPageViewParams(view: AppView, origin?: string): Record<string, unknown> {
  const meta = getPageMetadataForView(view);
  const cleanOrigin = origin ? origin.replace(/\/+$/, '') : '';
  return {
    page_path: meta.path,
    page_title: meta.title,
    ...(cleanOrigin ? { page_location: `${cleanOrigin}${meta.path}` } : {}),
  };
}

export function buildBeginCheckoutParams(
  quantity: number,
  total: number,
  sourceView: AppView = 'sales',
): Record<string, unknown> {
  const safeQuantity = Number.isFinite(quantity) && quantity >= 1 ? Math.floor(quantity) : 1;
  return {
    currency: STORE_CURRENCY,
    value: total,
    checkout_source: sourceView,
    items: [
      {
        item_id: GP9_ITEM_ID,
        item_name: GP9_ITEM_NAME,
        item_brand: 'HainoTeko Germany',
        item_category: 'Smartwatch Combo',
        price: OFFER_PRICE_NGN,
        quantity: safeQuantity,
      } satisfies GaItemPayload,
    ],
  };
}

export function buildPurchaseParams(input: {
  orderCode: string;
  quantity: number;
  total: number;
  deliveryFee: number;
  paymentMethod: string;
  zoneLabel: string;
}): Record<string, unknown> {
  const safeQuantity =
    Number.isFinite(input.quantity) && input.quantity >= 1 ? Math.floor(input.quantity) : 1;
  return {
    transaction_id: input.orderCode,
    currency: STORE_CURRENCY,
    value: input.total,
    shipping: input.deliveryFee,
    payment_type: input.paymentMethod,
    delivery_zone: input.zoneLabel,
    items: [
      {
        item_id: GP9_ITEM_ID,
        item_name: GP9_ITEM_NAME,
        item_brand: 'HainoTeko Germany',
        item_category: 'Smartwatch Combo',
        price: OFFER_PRICE_NGN,
        quantity: safeQuantity,
      } satisfies GaItemPayload,
    ],
  };
}

export function buildWatchViewItemParams(watch: WatchAnalyticsInput): Record<string, unknown> {
  return {
    currency: STORE_CURRENCY,
    items: [
      {
        item_id: watch.modelCode || watch.id,
        item_name: watch.name,
        item_brand: watch.collectionLabel,
        item_category: 'Luxury Wristwatch',
        item_variant: watch.colorway,
      } satisfies GaItemPayload,
    ],
  };
}

export function buildViewItemListParams(
  collectionId: string,
  collectionLabel: string,
): Record<string, unknown> {
  return {
    item_list_id: collectionId,
    item_list_name: collectionLabel,
  };
}

export function buildWhatsAppLeadParams(input: {
  source: string;
  watch?: WatchAnalyticsInput;
  orderCode?: string;
  value?: number;
}): Record<string, unknown> {
  return {
    lead_source: input.source,
    channel: 'whatsapp',
    currency: STORE_CURRENCY,
    ...(typeof input.value === 'number' ? { value: input.value } : {}),
    ...(input.orderCode ? { transaction_id: input.orderCode } : {}),
    ...(input.watch
      ? {
          item_id: input.watch.modelCode || input.watch.id,
          item_name: input.watch.name,
          item_brand: input.watch.collectionLabel,
        }
      : {}),
  };
}
