export interface FirestoreRestOrderInput {
  projectId: string;
  databaseId: string;
  apiKey: string;
  orderId: string;
  orderCode: string;
  fullName: string;
  phone: string;
  address: string;
  deliveryZone: string;
  zoneLabel: string;
  quantity: number;
  unitOfferPrice: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  note: string;
}

export function buildOrderRestCommitEndpoint(
  projectId: string,
  databaseId: string,
  apiKey: string,
): string {
  const encodedProject = encodeURIComponent(projectId);
  const encodedDb = encodeURIComponent(databaseId);
  const encodedKey = encodeURIComponent(apiKey);
  return `https://firestore.googleapis.com/v1/projects/${encodedProject}/databases/${encodedDb}/documents:commit?key=${encodedKey}`;
}

export function buildOrderRestCommitBody(input: FirestoreRestOrderInput): {
  writes: Array<{
    update: {
      name: string;
      fields: Record<string, { stringValue?: string; integerValue?: string; booleanValue?: boolean }>;
    };
    currentDocument: { exists: false };
    updateTransforms: Array<{ fieldPath: string; setToServerValue: 'REQUEST_TIME' }>;
  }>;
} {
  const documentName = `projects/${input.projectId}/databases/${input.databaseId}/documents/orders/${input.orderId}`;
  return {
    writes: [
      {
        update: {
          name: documentName,
          fields: {
            orderCode: { stringValue: input.orderCode },
            fullName: { stringValue: input.fullName },
            phone: { stringValue: input.phone },
            address: { stringValue: input.address },
            deliveryZone: { stringValue: input.deliveryZone },
            zoneLabel: { stringValue: input.zoneLabel },
            quantity: { integerValue: String(Math.floor(input.quantity)) },
            unitOfferPrice: { integerValue: String(Math.floor(input.unitOfferPrice)) },
            deliveryFee: { integerValue: String(Math.floor(input.deliveryFee)) },
            total: { integerValue: String(Math.floor(input.total)) },
            paymentMethod: { stringValue: input.paymentMethod },
            note: { stringValue: input.note },
            status: { stringValue: 'pending' },
            syncedToSheet: { booleanValue: false },
          },
        },
        currentDocument: { exists: false },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
      },
    ],
  };
}

export async function commitOrderViaRest(
  input: FirestoreRestOrderInput,
  timeoutMs = 6500,
): Promise<void> {
  const endpoint = buildOrderRestCommitEndpoint(input.projectId, input.databaseId, input.apiKey);
  const body = buildOrderRestCommitBody(input);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Firestore REST write failed (${response.status}): ${errText}`);
    }
  } finally {
    clearTimeout(timer);
  }
}

export interface FirestoreRestWatchDocument {
  name?: string;
  fields?: Record<
    string,
    {
      stringValue?: string;
      booleanValue?: boolean;
      timestampValue?: string;
      arrayValue?: { values?: Array<{ stringValue?: string }> };
    }
  >;
}

export interface ParsedRestCustomWatch {
  id: string;
  modelCode: string;
  name: string;
  brandLabel: string;
  colorway: string;
  strapType: string;
  priceLabel: string;
  highlights: string[];
  image: string;
  featuredOnLanding: boolean;
  inStock: boolean;
  createdBy: string;
  createdAtMs: number;
}

export function buildWatchesRunQueryEndpoint(
  projectId: string,
  databaseId: string,
  apiKey: string,
): string {
  const encodedProject = encodeURIComponent(projectId);
  const encodedDb = encodeURIComponent(databaseId);
  const encodedKey = encodeURIComponent(apiKey);
  return `https://firestore.googleapis.com/v1/projects/${encodedProject}/databases/${encodedDb}/documents:runQuery?key=${encodedKey}`;
}

export function buildFeaturedWatchesQueryBody(): Record<string, unknown> {
  return {
    structuredQuery: {
      from: [{ collectionId: 'watches' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'featuredOnLanding' },
          op: 'EQUAL',
          value: { booleanValue: true },
        },
      },
      limit: 30,
    },
  };
}

export function parseFirestoreWatchDocument(
  doc: FirestoreRestWatchDocument | undefined,
): ParsedRestCustomWatch | null {
  if (!doc?.name || !doc.fields) return null;
  const parts = doc.name.split('/');
  const id = parts[parts.length - 1] ?? '';
  if (!id) return null;

  const fields = doc.fields;
  const rawHighlights =
    fields.highlights?.arrayValue?.values
      ?.map((v) => v.stringValue?.trim() ?? '')
      .filter(Boolean) ?? [];

  const createdAtRaw = fields.createdAt?.timestampValue;
  const parsedMs = createdAtRaw ? Date.parse(createdAtRaw) : NaN;

  return {
    id,
    modelCode: fields.modelCode?.stringValue ?? '',
    name: fields.name?.stringValue ?? '',
    brandLabel: fields.brandLabel?.stringValue ?? '',
    colorway: fields.colorway?.stringValue ?? '',
    strapType: fields.strapType?.stringValue ?? '',
    priceLabel: fields.priceLabel?.stringValue ?? '',
    highlights: rawHighlights.length > 0 ? rawHighlights : ['Factory-boxed luxury timepiece'],
    image: fields.image?.stringValue ?? '',
    featuredOnLanding: Boolean(fields.featuredOnLanding?.booleanValue),
    inStock: fields.inStock?.booleanValue ?? true,
    createdBy: fields.createdBy?.stringValue ?? '',
    createdAtMs: Number.isFinite(parsedMs) ? parsedMs : 0,
  };
}

export async function fetchFeaturedWatchesViaRest(
  projectId: string,
  databaseId: string,
  apiKey: string,
  timeoutMs = 6000,
): Promise<ParsedRestCustomWatch[]> {
  const endpoint = buildWatchesRunQueryEndpoint(projectId, databaseId, apiKey);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(buildFeaturedWatchesQueryBody()),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Firestore REST watches query failed (${response.status})`);
    }

    const rows = (await response.json()) as Array<{ document?: FirestoreRestWatchDocument }>;
    const watches: ParsedRestCustomWatch[] = [];
    for (const row of rows) {
      const parsed = parseFirestoreWatchDocument(row.document);
      if (parsed && parsed.featuredOnLanding && parsed.name && parsed.image) {
        watches.push(parsed);
      }
    }
    return watches.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } finally {
    clearTimeout(timer);
  }
}

export interface FirestoreRestGp9PricingDocument {
  name?: string;
  fields?: Record<string, { integerValue?: string; stringValue?: string }>;
}

export interface ParsedRestGp9Pricing {
  regularPriceNgn: number;
  offerPriceNgn: number;
  lagosIslandFee: number;
  lagosMainlandFee: number;
  outsideLagosFee: number;
}

export function buildStorePricingGetEndpoint(
  projectId: string,
  databaseId: string,
  apiKey: string,
): string {
  const encodedProject = encodeURIComponent(projectId);
  const encodedDb = encodeURIComponent(databaseId);
  const encodedKey = encodeURIComponent(apiKey);
  return `https://firestore.googleapis.com/v1/projects/${encodedProject}/databases/${encodedDb}/documents/storePricing/gp9?key=${encodedKey}`;
}

export function parseFirestoreGp9PricingDocument(
  doc: FirestoreRestGp9PricingDocument | undefined,
): ParsedRestGp9Pricing | null {
  if (!doc?.fields) return null;
  const f = doc.fields;
  const regularPriceNgn = Number.parseInt(f.regularPriceNgn?.integerValue ?? '', 10);
  const offerPriceNgn = Number.parseInt(f.offerPriceNgn?.integerValue ?? '', 10);
  const lagosIslandFee = Number.parseInt(f.lagosIslandFee?.integerValue ?? '', 10);
  const lagosMainlandFee = Number.parseInt(f.lagosMainlandFee?.integerValue ?? '', 10);
  const outsideLagosFee = Number.parseInt(f.outsideLagosFee?.integerValue ?? '', 10);

  if (
    !Number.isSafeInteger(regularPriceNgn) ||
    !Number.isSafeInteger(offerPriceNgn) ||
    !Number.isSafeInteger(lagosIslandFee) ||
    !Number.isSafeInteger(lagosMainlandFee) ||
    !Number.isSafeInteger(outsideLagosFee)
  ) {
    return null;
  }

  return {
    regularPriceNgn,
    offerPriceNgn,
    lagosIslandFee,
    lagosMainlandFee,
    outsideLagosFee,
  };
}

export async function fetchGp9PricingViaRest(
  projectId: string,
  databaseId: string,
  apiKey: string,
  timeoutMs = 5000,
): Promise<ParsedRestGp9Pricing | null> {
  const endpoint = buildStorePricingGetEndpoint(projectId, databaseId, apiKey);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, { signal: controller.signal });
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`Firestore REST pricing fetch failed (${response.status})`);
    }
    const doc = (await response.json()) as FirestoreRestGp9PricingDocument;
    return parseFirestoreGp9PricingDocument(doc);
  } finally {
    clearTimeout(timer);
  }
}

export interface FirestoreRestWatchPriceDocument {
  name?: string;
  fields?: Record<string, { stringValue?: string; integerValue?: string }>;
}

export interface ParsedRestWatchPrice {
  watchId: string;
  modelCode: string;
  priceNgn: number;
  regularPriceNgn: number;
}

export function buildWatchPricesQueryBody(): Record<string, unknown> {
  return {
    structuredQuery: {
      from: [{ collectionId: 'watchPrices' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'priceNgn' },
          op: 'GREATER_THAN',
          value: { integerValue: '0' },
        },
      },
      limit: 150,
    },
  };
}

export function parseFirestoreWatchPriceDocument(
  doc: FirestoreRestWatchPriceDocument | undefined,
): ParsedRestWatchPrice | null {
  if (!doc?.name || !doc.fields) return null;
  const f = doc.fields;
  const parts = doc.name.split('/');
  const watchId = f.watchId?.stringValue ?? parts[parts.length - 1] ?? '';
  const modelCode = f.modelCode?.stringValue ?? '';
  const priceNgn = Number.parseInt(f.priceNgn?.integerValue ?? '', 10);
  const regularPriceNgn = Number.parseInt(f.regularPriceNgn?.integerValue ?? '0', 10);

  if (!watchId || !Number.isSafeInteger(priceNgn) || priceNgn <= 0) {
    return null;
  }

  return {
    watchId,
    modelCode,
    priceNgn,
    regularPriceNgn: Number.isSafeInteger(regularPriceNgn) ? regularPriceNgn : 0,
  };
}

export async function fetchCatalogWatchPricesViaRest(
  projectId: string,
  databaseId: string,
  apiKey: string,
  timeoutMs = 5500,
): Promise<Record<string, ParsedRestWatchPrice>> {
  const endpoint = buildWatchesRunQueryEndpoint(projectId, databaseId, apiKey);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(buildWatchPricesQueryBody()),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Firestore REST watch prices query failed (${response.status})`);
    }

    const rows = (await response.json()) as Array<{ document?: FirestoreRestWatchPriceDocument }>;
    const result: Record<string, ParsedRestWatchPrice> = {};
    for (const row of rows) {
      const parsed = parseFirestoreWatchPriceDocument(row.document);
      if (parsed) {
        result[parsed.watchId] = parsed;
      }
    }
    return result;
  } finally {
    clearTimeout(timer);
  }
}

