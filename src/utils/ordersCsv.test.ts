import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CSV_HEADERS,
  buildCsvFilename,
  buildOrdersCsv,
  escapeCsvCell,
  orderToCsvValues,
} from './ordersCsv';
import type { StoredCustomerOrder } from '../services/ordersService';

const SAMPLE_ORDER: StoredCustomerOrder = {
  id: 'ord_101',
  orderCode: 'GP9-9078',
  fullName: 'Bolanle "Bee" Adewale',
  phone: '08051239876',
  address: '10 Bourdillon Road, Ikoyi, Lagos',
  deliveryZone: 'lagos-island',
  zoneLabel: 'Lagos Island',
  quantity: 2,
  unitOfferPrice: 45000,
  deliveryFee: 0,
  total: 90000,
  paymentMethod: 'cash-on-delivery',
  note: 'Call gatehouse\non arrival',
  status: 'confirmed',
  syncedToSheet: true,
  createdAtMs: Date.UTC(2026, 11, 5, 14, 30),
};

test('escapeCsvCell handles commas, quotes, newlines, numbers, and formula prefixes', () => {
  assert.equal(escapeCsvCell('Ikoyi, Lagos'), '"Ikoyi, Lagos"');
  assert.equal(escapeCsvCell('Bolanle "Bee"'), '"Bolanle ""Bee"""');
  assert.equal(escapeCsvCell('Line 1\nLine 2'), '"Line 1\nLine 2"');
  assert.equal(escapeCsvCell(45000), '45000');
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('+2348051451887'), "'+2348051451887");
});

test('orderToCsvValues matches CSV_HEADERS column length and maps order fields', () => {
  const row = orderToCsvValues(SAMPLE_ORDER);
  assert.equal(row.length, CSV_HEADERS.length);
  assert.equal(row[0], 'GP9-9078');
  assert.equal(row[1], '2026-12-05 14:30 UTC');
  assert.equal(row[6], 2);
  assert.equal(row[9], 90000);
  assert.equal(row[11], 'CONFIRMED');
  assert.equal(row[12], 'Synced');
});

test('buildOrdersCsv outputs BOM, CRLF line endings, header row, and escaped order rows', () => {
  const csv = buildOrdersCsv([SAMPLE_ORDER]);
  assert.ok(csv.startsWith('\uFEFFOrder ID,Date,Customer Name'));
  assert.ok(csv.includes('"Bolanle ""Bee"" Adewale"'));
  assert.ok(csv.includes('"10 Bourdillon Road, Ikoyi, Lagos"'));
  assert.ok(csv.includes('"Call gatehouse\non arrival"'));
  assert.equal(csv.includes('\r\n'), true);
});

test('buildCsvFilename generates clean dated filenames by filter', () => {
  const fixedDate = new Date(Date.UTC(2026, 11, 5));
  assert.equal(buildCsvFilename('all', fixedDate), 'gp9-orders-all-2026-12-05.csv');
  assert.equal(buildCsvFilename('pending', fixedDate), 'gp9-orders-pending-2026-12-05.csv');
});
