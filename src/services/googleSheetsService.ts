import type { SheetsSyncConfig, StoredCustomerOrder } from './ordersService';

export const SHEET_HEADER_ROW = [
  'Order ID',
  'Date',
  'Customer Name',
  'Phone / WhatsApp',
  'Delivery Zone',
  'Address',
  'Qty',
  'Unit Price (NGN)',
  'Delivery Fee (NGN)',
  'Total (NGN)',
  'Payment Method',
  'Status',
  'Note',
];

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{10,})/);
  if (urlMatch?.[1]) {
    return urlMatch[1];
  }

  if (/^[a-zA-Z0-9_-]{10,120}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export function orderToSheetRow(order: StoredCustomerOrder): (string | number)[] {
  const formattedDate = new Date(order.createdAtMs).toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const paymentLabel =
    order.paymentMethod === 'cash-on-delivery'
      ? 'Pay on Delivery'
      : 'Pre-Dispatch Bank Transfer';

  return [
    order.orderCode,
    formattedDate,
    order.fullName,
    order.phone,
    order.zoneLabel,
    order.address,
    order.quantity,
    order.unitOfferPrice,
    order.deliveryFee,
    order.total,
    paymentLabel,
    order.status.toUpperCase(),
    order.note || '-',
  ];
}

async function sheetsFetch<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let errDetail = `${res.status} ${res.statusText}`;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body?.error?.message) {
        errDetail = body.error.message;
      }
    } catch {
      // Ignore parse errors
    }
    throw new Error(errDetail);
  }

  return (await res.json()) as T;
}

export async function createOrdersSpreadsheet(
  accessToken: string,
  adminEmail: string,
): Promise<SheetsSyncConfig> {
  interface CreateSpreadsheetResponse {
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
    sheets?: { properties?: { title?: string } }[];
  }

  const created = await sheetsFetch<CreateSpreadsheetResponse>(
    'https://sheets.googleapis.com/v4/spreadsheets',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        properties: {
          title: 'HainoTeko GP-9 Valued Combo — Customer Orders',
        },
        sheets: [
          {
            properties: {
              title: 'Orders',
            },
          },
        ],
      }),
    },
  );

  const sheetName = created.sheets?.[0]?.properties?.title ?? 'Orders';
  const headerRange = `${sheetName}!A1:M1`;

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${created.spreadsheetId}/values/${encodeURIComponent(headerRange)}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: headerRange,
        majorDimension: 'ROWS',
        values: [SHEET_HEADER_ROW],
      }),
    },
  );

  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetTitle: created.properties?.title ?? 'HainoTeko GP-9 Valued Combo — Customer Orders',
    spreadsheetUrl:
      created.spreadsheetUrl ??
      `https://docs.google.com/spreadsheets/d/${created.spreadsheetId}/edit`,
    sheetName,
    updatedBy: adminEmail,
  };
}

export async function inspectSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  adminEmail: string,
): Promise<SheetsSyncConfig> {
  interface MetadataResponse {
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
    sheets?: { properties?: { title?: string } }[];
  }

  const meta = await sheetsFetch<MetadataResponse>(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`,
    accessToken,
  );

  const firstTab = meta.sheets?.[0]?.properties?.title;
  if (!firstTab) {
    throw new Error('Could not detect any worksheet tabs inside this Google Sheet.');
  }

  return {
    spreadsheetId: meta.spreadsheetId,
    spreadsheetTitle: meta.properties?.title ?? 'Connected Orders Sheet',
    spreadsheetUrl:
      meta.spreadsheetUrl ?? `https://docs.google.com/spreadsheets/d/${meta.spreadsheetId}/edit`,
    sheetName: firstTab,
    updatedBy: adminEmail,
  };
}

export async function appendOrdersToSheet(
  accessToken: string,
  config: SheetsSyncConfig,
  orders: StoredCustomerOrder[],
): Promise<number> {
  if (orders.length === 0) return 0;

  const range = `${config.sheetName}!A1`;
  const rows = orders.map(orderToSheetRow);

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${config.spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        majorDimension: 'ROWS',
        values: rows,
      }),
    },
  );

  return rows.length;
}

export async function overwriteSheetWithAllOrders(
  accessToken: string,
  config: SheetsSyncConfig,
  orders: StoredCustomerOrder[],
): Promise<number> {
  const clearRange = `${config.sheetName}!A1:M1000`;
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${config.spreadsheetId}/values/${encodeURIComponent(clearRange)}:clear`,
    accessToken,
    { method: 'POST' },
  );

  const values = [SHEET_HEADER_ROW, ...orders.map(orderToSheetRow)];
  const writeRange = `${config.sheetName}!A1`;
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${config.spreadsheetId}/values/${encodeURIComponent(writeRange)}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: writeRange,
        majorDimension: 'ROWS',
        values,
      }),
    },
  );

  return orders.length;
}
