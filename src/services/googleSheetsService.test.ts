import test from 'node:test';
import assert from 'node:assert/strict';
import { extractSpreadsheetId, orderToSheetRow, SHEET_HEADER_ROW } from './googleSheetsService';
import type { StoredCustomerOrder } from './ordersService';

test('extractSpreadsheetId parses full Google Sheets URLs and raw IDs', () => {
  assert.equal(
    extractSpreadsheetId(
      'https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=0',
    ),
    '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
  );
  assert.equal(
    extractSpreadsheetId('1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms'),
    '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
  );
  assert.equal(extractSpreadsheetId('not valid!'), null);
});

test('orderToSheetRow maps a StoredCustomerOrder to matching header column count', () => {
  const sampleOrder: StoredCustomerOrder = {
    id: 'ord_1',
    orderCode: 'GP9-5123',
    fullName: 'Tunde Adeyemi',
    phone: '08035550199',
    address: '14 Adeola Odeku, VI',
    deliveryZone: 'lagos-island',
    zoneLabel: 'Lagos Island',
    quantity: 2,
    unitOfferPrice: 45000,
    deliveryFee: 0,
    total: 90000,
    paymentMethod: 'cash-on-delivery',
    note: 'Call at security post',
    status: 'pending',
    syncedToSheet: false,
    createdAtMs: 1765000000000,
  };

  const row = orderToSheetRow(sampleOrder);
  assert.equal(row.length, SHEET_HEADER_ROW.length);
  assert.equal(row[0], 'GP9-5123');
  assert.equal(row[2], 'Tunde Adeyemi');
  assert.equal(row[6], 2);
  assert.equal(row[9], 90000);
  assert.equal(row[11], 'PENDING');
});
