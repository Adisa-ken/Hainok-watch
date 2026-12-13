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
