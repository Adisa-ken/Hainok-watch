import firebaseConfig from '../../firebase-applet-config.json';
import type { AppView } from './appRoute';
import {
  buildBeginCheckoutParams,
  buildPageViewParams,
  buildPurchaseParams,
  buildViewItemListParams,
  buildWatchViewItemParams,
  buildWhatsAppLeadParams,
  getPageMetadataForView,
  resolveGaMeasurementId,
  shouldTrackView,
  type WatchAnalyticsInput,
} from './analyticsCore';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GTAG_SCRIPT_ID = 'tichora-ga4-gtag';
let activeMeasurementId: string | null = null;
let initialized = false;

function getConfiguredMeasurementId(): string | null {
  const envId =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)
      : undefined;
  return resolveGaMeasurementId(envId, firebaseConfig.measurementId);
}

function sendGaEvent(eventName: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined' || !activeMeasurementId || typeof window.gtag !== 'function') {
    return;
  }
  window.gtag('event', eventName, params ?? {});
}

export function initGoogleAnalytics(): string | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  if (initialized) {
    return activeMeasurementId;
  }

  initialized = true;
  activeMeasurementId = getConfiguredMeasurementId();
  if (!activeMeasurementId) {
    return null;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };

  window.gtag('js', new Date());
  window.gtag('config', activeMeasurementId, {
    send_page_view: false,
    anonymize_ip: true,
  });

  if (!document.getElementById(GTAG_SCRIPT_ID)) {
    const script = document.createElement('script');
    script.id = GTAG_SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(activeMeasurementId)}`;
    document.head.appendChild(script);
  }

  return activeMeasurementId;
}

export function trackPageView(view: AppView): void {
  if (typeof document !== 'undefined') {
    document.title = getPageMetadataForView(view).title;
  }
  if (!shouldTrackView(view)) {
    return;
  }
  initGoogleAnalytics();
  const origin = typeof window !== 'undefined' ? window.location.origin : undefined;
  sendGaEvent('page_view', buildPageViewParams(view, origin));
}

export function trackBeginCheckout(
  quantity: number,
  total: number,
  sourceView: AppView = 'sales',
): void {
  initGoogleAnalytics();
  sendGaEvent('begin_checkout', buildBeginCheckoutParams(quantity, total, sourceView));
}

export function trackPurchaseOrder(input: {
  orderCode: string;
  quantity: number;
  total: number;
  deliveryFee: number;
  paymentMethod: string;
  zoneLabel: string;
}): void {
  initGoogleAnalytics();
  sendGaEvent('purchase', buildPurchaseParams(input));
}

export function trackWatchQuickView(watch: WatchAnalyticsInput): void {
  initGoogleAnalytics();
  sendGaEvent('view_item', buildWatchViewItemParams(watch));
}

export function trackCollectionFilter(collectionId: string, collectionLabel: string): void {
  initGoogleAnalytics();
  sendGaEvent('view_item_list', buildViewItemListParams(collectionId, collectionLabel));
}

export function trackWhatsAppLead(input: {
  source: string;
  watch?: WatchAnalyticsInput;
  orderCode?: string;
  value?: number;
}): void {
  initGoogleAnalytics();
  sendGaEvent('generate_lead', buildWhatsAppLeadParams(input));
}
