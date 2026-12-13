import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { DEFAULT_STORE_PRICING, type StoreGp9Pricing } from '../utils/orderPricing';
import type { CatalogWatchPriceRecord } from '../utils/productPricingCore';
import {
  fetchCatalogWatchPricesViaRest,
  fetchGp9PricingViaRest,
} from './firestoreRest';

const STORE_PRICING_COLLECTION = 'storePricing';
const GP9_PRICING_DOC_ID = 'gp9';
const WATCH_PRICES_COLLECTION = 'watchPrices';

let cachedGp9Pricing: StoreGp9Pricing | null = null;
let cachedWatchPrices: Record<string, CatalogWatchPriceRecord> | null = null;

export function clearPricingCache(): void {
  cachedGp9Pricing = null;
  cachedWatchPrices = null;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function mapGp9Doc(data: Record<string, unknown>): StoreGp9Pricing {
  const regular = Number(data.regularPriceNgn);
  const offer = Number(data.offerPriceNgn);
  const island = Number(data.lagosIslandFee);
  const mainland = Number(data.lagosMainlandFee);
  const outside = Number(data.outsideLagosFee);

  return {
    regularPriceNgn:
      Number.isFinite(regular) && regular >= 1000 ? regular : DEFAULT_STORE_PRICING.regularPriceNgn,
    offerPriceNgn:
      Number.isFinite(offer) && offer >= 1000 ? offer : DEFAULT_STORE_PRICING.offerPriceNgn,
    lagosIslandFee:
      Number.isFinite(island) && island >= 0 ? island : DEFAULT_STORE_PRICING.lagosIslandFee,
    lagosMainlandFee:
      Number.isFinite(mainland) && mainland >= 0
        ? mainland
        : DEFAULT_STORE_PRICING.lagosMainlandFee,
    outsideLagosFee:
      Number.isFinite(outside) && outside >= 0 ? outside : DEFAULT_STORE_PRICING.outsideLagosFee,
  };
}

function mapWatchPriceDoc(
  docId: string,
  data: Record<string, unknown>,
): CatalogWatchPriceRecord | null {
  const priceNgn = Number(data.priceNgn ?? 0);
  if (!Number.isFinite(priceNgn) || priceNgn <= 0) return null;
  const regularPriceNgn = Number(data.regularPriceNgn ?? 0);

  return {
    watchId: String(data.watchId ?? docId),
    modelCode: String(data.modelCode ?? ''),
    priceNgn: Math.round(priceNgn),
    regularPriceNgn:
      Number.isFinite(regularPriceNgn) && regularPriceNgn >= priceNgn
        ? Math.round(regularPriceNgn)
        : 0,
  };
}

export async function fetchStoreGp9Pricing(): Promise<StoreGp9Pricing> {
  if (cachedGp9Pricing !== null) {
    return cachedGp9Pricing;
  }

  try {
    const snap = await withTimeout(
      getDoc(doc(db, STORE_PRICING_COLLECTION, GP9_PRICING_DOC_ID)),
      5000,
      'Load GP-9 store pricing',
    );
    const parsed = snap.exists() ? mapGp9Doc(snap.data()) : DEFAULT_STORE_PRICING;
    cachedGp9Pricing = parsed;
    return parsed;
  } catch {
    try {
      const rest = await fetchGp9PricingViaRest(
        firebaseConfig.projectId,
        firebaseConfig.firestoreDatabaseId,
        firebaseConfig.apiKey,
      );
      const parsed = rest ?? DEFAULT_STORE_PRICING;
      cachedGp9Pricing = parsed;
      return parsed;
    } catch {
      return DEFAULT_STORE_PRICING;
    }
  }
}

export async function saveStoreGp9Pricing(pricing: StoreGp9Pricing): Promise<void> {
  const updatedBy = auth.currentUser?.email ?? auth.currentUser?.uid;
  if (!updatedBy) {
    throw new Error('You must be signed in as admin to update store pricing.');
  }

  const path = `${STORE_PRICING_COLLECTION}/${GP9_PRICING_DOC_ID}`;
  try {
    await setDoc(doc(db, STORE_PRICING_COLLECTION, GP9_PRICING_DOC_ID), {
      regularPriceNgn: Math.round(pricing.regularPriceNgn),
      offerPriceNgn: Math.round(pricing.offerPriceNgn),
      lagosIslandFee: Math.round(pricing.lagosIslandFee),
      lagosMainlandFee: Math.round(pricing.lagosMainlandFee),
      outsideLagosFee: Math.round(pricing.outsideLagosFee),
      updatedBy: updatedBy.slice(0, 128),
      updatedAt: serverTimestamp(),
    });
    cachedGp9Pricing = { ...pricing };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToAdminGp9Pricing(
  onPricing: (pricing: StoreGp9Pricing) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = `${STORE_PRICING_COLLECTION}/${GP9_PRICING_DOC_ID}`;
  return onSnapshot(
    doc(db, STORE_PRICING_COLLECTION, GP9_PRICING_DOC_ID),
    (snap) => {
      const parsed = snap.exists() ? mapGp9Doc(snap.data()) : DEFAULT_STORE_PRICING;
      cachedGp9Pricing = parsed;
      onPricing(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function fetchCatalogWatchPrices(): Promise<Record<string, CatalogWatchPriceRecord>> {
  if (cachedWatchPrices !== null) {
    return cachedWatchPrices;
  }

  try {
    const q = query(
      collection(db, WATCH_PRICES_COLLECTION),
      where('priceNgn', '>', 0),
      limit(150),
    );
    const snap = await withTimeout(getDocs(q), 5500, 'Load catalog watch prices');
    const prices: Record<string, CatalogWatchPriceRecord> = {};
    for (const docSnap of snap.docs) {
      const mapped = mapWatchPriceDoc(docSnap.id, docSnap.data());
      if (mapped) {
        prices[mapped.watchId] = mapped;
      }
    }
    cachedWatchPrices = prices;
    return prices;
  } catch {
    try {
      const rest = await fetchCatalogWatchPricesViaRest(
        firebaseConfig.projectId,
        firebaseConfig.firestoreDatabaseId,
        firebaseConfig.apiKey,
      );
      cachedWatchPrices = rest;
      return rest;
    } catch {
      return {};
    }
  }
}

export function subscribeToAdminWatchPrices(
  onPrices: (prices: Record<string, CatalogWatchPriceRecord>) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, WATCH_PRICES_COLLECTION), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const prices: Record<string, CatalogWatchPriceRecord> = {};
      for (const docSnap of snap.docs) {
        const mapped = mapWatchPriceDoc(docSnap.id, docSnap.data());
        if (mapped) {
          prices[mapped.watchId] = mapped;
        }
      }
      cachedWatchPrices = prices;
      onPrices(prices);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, WATCH_PRICES_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function saveCatalogWatchPrice(
  record: CatalogWatchPriceRecord,
): Promise<void> {
  const updatedBy = auth.currentUser?.email ?? auth.currentUser?.uid;
  if (!updatedBy) {
    throw new Error('You must be signed in as admin to update product prices.');
  }

  const path = `${WATCH_PRICES_COLLECTION}/${record.watchId}`;
  try {
    await setDoc(doc(db, WATCH_PRICES_COLLECTION, record.watchId), {
      watchId: record.watchId,
      modelCode: record.modelCode,
      priceNgn: Math.round(record.priceNgn),
      regularPriceNgn: Math.round(record.regularPriceNgn),
      updatedBy: updatedBy.slice(0, 128),
      updatedAt: serverTimestamp(),
    });
    clearPricingCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearCatalogWatchPrice(watchId: string): Promise<void> {
  const path = `${WATCH_PRICES_COLLECTION}/${watchId}`;
  try {
    await deleteDoc(doc(db, WATCH_PRICES_COLLECTION, watchId));
    clearPricingCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchSaveCatalogWatchPrices(
  records: CatalogWatchPriceRecord[],
): Promise<void> {
  if (records.length === 0) return;
  const updatedBy = auth.currentUser?.email ?? auth.currentUser?.uid;
  if (!updatedBy) {
    throw new Error('You must be signed in as admin to update product prices.');
  }

  try {
    const batch = writeBatch(db);
    for (const record of records.slice(0, 100)) {
      batch.set(doc(db, WATCH_PRICES_COLLECTION, record.watchId), {
        watchId: record.watchId,
        modelCode: record.modelCode,
        priceNgn: Math.round(record.priceNgn),
        regularPriceNgn: Math.round(record.regularPriceNgn),
        updatedBy: updatedBy.slice(0, 128),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    clearPricingCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, WATCH_PRICES_COLLECTION);
  }
}
