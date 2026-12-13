import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { commitOrderViaRest } from './firestoreRest';
import type { CheckoutFormInput, DeliveryZoneId } from '../utils/orderPricing';

export type OrderStatus = 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'cancelled';

export interface StoredCustomerOrder {
  id: string;
  orderCode: string;
  fullName: string;
  phone: string;
  address: string;
  deliveryZone: DeliveryZoneId;
  zoneLabel: string;
  quantity: number;
  unitOfferPrice: number;
  deliveryFee: number;
  total: number;
  paymentMethod: CheckoutFormInput['paymentMethod'];
  note: string;
  status: OrderStatus;
  syncedToSheet: boolean;
  createdAtMs: number;
}

export interface SheetsSyncConfig {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  sheetName: string;
  updatedBy: string;
}

const ORDERS_COLLECTION = 'orders';
const SHEETS_CONFIG_DOC_PATH = 'adminConfig/googleSheets';

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  return Date.now();
}

export interface CreateOrderRecordInput {
  orderCode: string;
  customer: CheckoutFormInput;
  zoneLabel: string;
  unitOfferPrice: number;
  deliveryFee: number;
  total: number;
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

export async function createCustomerOrder(input: CreateOrderRecordInput): Promise<string> {
  const randomToken = Math.random().toString(36).slice(2, 8);
  const orderId = `ord_${Date.now()}_${randomToken}`;
  const path = `${ORDERS_COLLECTION}/${orderId}`;

  const orderCode = input.orderCode.trim().slice(0, 16);
  const fullName = input.customer.fullName.trim().slice(0, 100);
  const phone = input.customer.phone.trim().slice(0, 20);
  const address = input.customer.address.trim().slice(0, 250);
  const deliveryZone = input.customer.deliveryZone;
  const zoneLabel = input.zoneLabel.trim().slice(0, 60);
  const quantity = input.customer.quantity;
  const unitOfferPrice = input.unitOfferPrice;
  const deliveryFee = input.deliveryFee;
  const total = input.total;
  const paymentMethod = input.customer.paymentMethod;
  const note = (input.customer.note ?? '').trim().slice(0, 300);

  const payload = {
    orderCode,
    fullName,
    phone,
    address,
    deliveryZone,
    zoneLabel,
    quantity,
    unitOfferPrice,
    deliveryFee,
    total,
    paymentMethod,
    note,
    status: 'pending' as const,
    syncedToSheet: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await withTimeout(setDoc(doc(db, ORDERS_COLLECTION, orderId), payload), 6500, 'Firestore write');
    return orderId;
  } catch (sdkError) {
    const errCode =
      typeof sdkError === 'object' && sdkError !== null && 'code' in sdkError
        ? String((sdkError as { code: unknown }).code)
        : '';

    if (errCode === 'permission-denied' || errCode === 'invalid-argument') {
      handleFirestoreError(sdkError, OperationType.CREATE, path);
    }

    try {
      await commitOrderViaRest({
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
        apiKey: firebaseConfig.apiKey,
        orderId,
        orderCode,
        fullName,
        phone,
        address,
        deliveryZone,
        zoneLabel,
        quantity,
        unitOfferPrice,
        deliveryFee,
        total,
        paymentMethod,
        note,
      });
      return orderId;
    } catch (restError) {
      handleFirestoreError(restError, OperationType.CREATE, path);
    }
  }
}

export function subscribeToOrders(
  onOrders: (orders: StoredCustomerOrder[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const ordersQuery = query(
    collection(db, ORDERS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(50),
  );

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const parsed: StoredCustomerOrder[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          orderCode: String(data.orderCode ?? ''),
          fullName: String(data.fullName ?? ''),
          phone: String(data.phone ?? ''),
          address: String(data.address ?? ''),
          deliveryZone: (data.deliveryZone as DeliveryZoneId) ?? 'lagos-island',
          zoneLabel: String(data.zoneLabel ?? ''),
          quantity: Number(data.quantity ?? 1),
          unitOfferPrice: Number(data.unitOfferPrice ?? 45000),
          deliveryFee: Number(data.deliveryFee ?? 0),
          total: Number(data.total ?? 45000),
          paymentMethod:
            data.paymentMethod === 'bank-transfer' ? 'bank-transfer' : 'cash-on-delivery',
          note: String(data.note ?? ''),
          status: (data.status as OrderStatus) ?? 'pending',
          syncedToSheet: Boolean(data.syncedToSheet),
          createdAtMs: toMillis(data.createdAt),
        };
      });
      onOrders(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ORDERS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `${ORDERS_COLLECTION}/${orderId}`;
  try {
    await updateDoc(doc(db, ORDERS_COLLECTION, orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markOrdersSynced(orderIds: string[]): Promise<void> {
  if (orderIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const orderId of orderIds) {
      batch.update(doc(db, ORDERS_COLLECTION, orderId), {
        syncedToSheet: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, ORDERS_COLLECTION);
  }
}

export async function deleteOrderRecord(orderId: string): Promise<void> {
  const path = `${ORDERS_COLLECTION}/${orderId}`;
  try {
    await deleteDoc(doc(db, ORDERS_COLLECTION, orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getSheetsConfig(): Promise<SheetsSyncConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'adminConfig', 'googleSheets'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      spreadsheetId: String(data.spreadsheetId ?? ''),
      spreadsheetTitle: String(data.spreadsheetTitle ?? ''),
      spreadsheetUrl: String(data.spreadsheetUrl ?? ''),
      sheetName: String(data.sheetName ?? ''),
      updatedBy: String(data.updatedBy ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, SHEETS_CONFIG_DOC_PATH);
  }
}

export async function saveSheetsConfig(config: SheetsSyncConfig): Promise<void> {
  try {
    await setDoc(doc(db, 'adminConfig', 'googleSheets'), {
      spreadsheetId: config.spreadsheetId.trim().slice(0, 120),
      spreadsheetTitle: config.spreadsheetTitle.trim().slice(0, 150),
      spreadsheetUrl: config.spreadsheetUrl.trim().slice(0, 300),
      sheetName: config.sheetName.trim().slice(0, 100),
      updatedBy: config.updatedBy.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SHEETS_CONFIG_DOC_PATH);
  }
}
