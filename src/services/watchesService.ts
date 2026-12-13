import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import type { CustomWatchRecord, SanitizedCustomWatchInput } from '../utils/customWatchCore';
import { fetchFeaturedWatchesViaRest } from './firestoreRest';

const WATCHES_COLLECTION = 'watches';

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  return Date.now();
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

function mapDocToWatch(id: string, data: Record<string, unknown>): CustomWatchRecord {
  const highlights = Array.isArray(data.highlights)
    ? data.highlights.map((item) => String(item)).filter(Boolean)
    : ['Factory-boxed luxury timepiece'];

  return {
    id,
    modelCode: String(data.modelCode ?? ''),
    name: String(data.name ?? ''),
    brandLabel: String(data.brandLabel ?? ''),
    colorway: String(data.colorway ?? ''),
    strapType: String(data.strapType ?? ''),
    priceLabel: String(data.priceLabel ?? ''),
    highlights: highlights.length > 0 ? highlights : ['Factory-boxed luxury timepiece'],
    image: String(data.image ?? ''),
    featuredOnLanding: Boolean(data.featuredOnLanding),
    inStock: data.inStock !== false,
    createdBy: String(data.createdBy ?? ''),
    createdAtMs: toMillis(data.createdAt),
  };
}

let cachedLandingWatches: CustomWatchRecord[] | null = null;

export function clearFeaturedWatchesCache(): void {
  cachedLandingWatches = null;
}

export async function fetchFeaturedLandingWatches(): Promise<CustomWatchRecord[]> {
  if (cachedLandingWatches !== null) {
    return cachedLandingWatches;
  }

  try {
    const q = query(
      collection(db, WATCHES_COLLECTION),
      where('featuredOnLanding', '==', true),
      limit(30),
    );
    const snap = await withTimeout(getDocs(q), 5500, 'Load featured watches');
    const items = snap.docs
      .map((docSnap) => mapDocToWatch(docSnap.id, docSnap.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    cachedLandingWatches = items;
    return items;
  } catch {
    try {
      const restItems = await fetchFeaturedWatchesViaRest(
        firebaseConfig.projectId,
        firebaseConfig.firestoreDatabaseId,
        firebaseConfig.apiKey,
      );
      cachedLandingWatches = restItems;
      return restItems;
    } catch {
      return [];
    }
  }
}

export function subscribeToAdminWatches(
  onWatches: (watches: CustomWatchRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const watchesQuery = query(collection(db, WATCHES_COLLECTION), limit(50));

  return onSnapshot(
    watchesQuery,
    (snapshot) => {
      const parsed = snapshot.docs
        .map((docSnap) => mapDocToWatch(docSnap.id, docSnap.data()))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onWatches(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, WATCHES_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createCustomWatch(input: SanitizedCustomWatchInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('You must be signed in as admin to add watches.');
  }

  const randomToken = Math.random().toString(36).slice(2, 8);
  const watchId = `watch_${Date.now()}_${randomToken}`;
  const path = `${WATCHES_COLLECTION}/${watchId}`;

  try {
    await setDoc(doc(db, WATCHES_COLLECTION, watchId), {
      modelCode: input.modelCode,
      name: input.name,
      brandLabel: input.brandLabel,
      colorway: input.colorway,
      strapType: input.strapType,
      priceLabel: input.priceLabel,
      highlights: input.highlights,
      image: input.image,
      featuredOnLanding: input.featuredOnLanding,
      inStock: input.inStock,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    clearFeaturedWatchesCache();
    return watchId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCustomWatchVisibility(
  watchId: string,
  featuredOnLanding: boolean,
): Promise<void> {
  const path = `${WATCHES_COLLECTION}/${watchId}`;
  try {
    await updateDoc(doc(db, WATCHES_COLLECTION, watchId), {
      featuredOnLanding,
      updatedAt: serverTimestamp(),
    });
    clearFeaturedWatchesCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCustomWatchStock(watchId: string, inStock: boolean): Promise<void> {
  const path = `${WATCHES_COLLECTION}/${watchId}`;
  try {
    await updateDoc(doc(db, WATCHES_COLLECTION, watchId), {
      inStock,
      updatedAt: serverTimestamp(),
    });
    clearFeaturedWatchesCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCustomWatchPriceLabel(
  watchId: string,
  priceLabel: string,
): Promise<void> {
  const path = `${WATCHES_COLLECTION}/${watchId}`;
  try {
    await updateDoc(doc(db, WATCHES_COLLECTION, watchId), {
      priceLabel: priceLabel.trim().slice(0, 40),
      updatedAt: serverTimestamp(),
    });
    clearFeaturedWatchesCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomWatch(watchId: string): Promise<void> {
  const path = `${WATCHES_COLLECTION}/${watchId}`;
  try {
    await deleteDoc(doc(db, WATCHES_COLLECTION, watchId));
    clearFeaturedWatchesCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
