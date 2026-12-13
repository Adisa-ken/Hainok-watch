import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFeaturedWatchesQueryBody,
  buildOrderRestCommitBody,
  buildOrderRestCommitEndpoint,
  buildWatchesRunQueryEndpoint,
  parseFirestoreWatchDocument,
} from './firestoreRest';

test('buildOrderRestCommitEndpoint targets the configured project and database', () => {
  const url = buildOrderRestCommitEndpoint('proj-1', 'db-1', 'key-abc');
  assert.equal(
    url,
    'https://firestore.googleapis.com/v1/projects/proj-1/databases/db-1/documents:commit?key=key-abc',
  );
});

test('buildOrderRestCommitBody produces Firestore rules-compliant fields and REQUEST_TIME transforms', () => {
  const body = buildOrderRestCommitBody({
    projectId: 'proj-1',
    databaseId: 'db-1',
    apiKey: 'key-abc',
    orderId: 'ord_12345',
    orderCode: 'GP9-4321',
    fullName: 'Tunde Adeyemi',
    phone: '08031234567',
    address: '14 Admiralty Way, Lekki Phase 1',
    deliveryZone: 'lagos-island',
    zoneLabel: 'Lagos Island',
    quantity: 2,
    unitOfferPrice: 45000,
    deliveryFee: 0,
    total: 90000,
    paymentMethod: 'cash-on-delivery',
    note: 'Call on arrival',
  });

  assert.equal(body.writes.length, 1);
  const write = body.writes[0];
  assert.equal(write.update.name, 'projects/proj-1/databases/db-1/documents/orders/ord_12345');
  assert.deepEqual(write.currentDocument, { exists: false });
  assert.equal(write.update.fields.quantity.integerValue, '2');
  assert.equal(write.update.fields.total.integerValue, '90000');
  assert.equal(write.update.fields.status.stringValue, 'pending');
  assert.equal(write.update.fields.syncedToSheet.booleanValue, false);
  assert.deepEqual(write.updateTransforms, [
    { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
    { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
  ]);
});

test('buildWatchesRunQueryEndpoint and buildFeaturedWatchesQueryBody target featured watches cleanly', () => {
  assert.equal(
    buildWatchesRunQueryEndpoint('proj-1', 'db-1', 'key-abc'),
    'https://firestore.googleapis.com/v1/projects/proj-1/databases/db-1/documents:runQuery?key=key-abc',
  );

  const queryBody = buildFeaturedWatchesQueryBody() as {
    structuredQuery: {
      from: Array<{ collectionId: string }>;
      where: { fieldFilter: { field: { fieldPath: string }; op: string; value: { booleanValue: boolean } } };
      limit: number;
    };
  };
  assert.equal(queryBody.structuredQuery.from[0].collectionId, 'watches');
  assert.equal(queryBody.structuredQuery.where.fieldFilter.field.fieldPath, 'featuredOnLanding');
  assert.equal(queryBody.structuredQuery.where.fieldFilter.value.booleanValue, true);
  assert.equal(queryBody.structuredQuery.limit, 30);
});

test('parseFirestoreWatchDocument decodes Firestore REST watch fields cleanly', () => {
  const parsed = parseFirestoreWatchDocument({
    name: 'projects/proj-1/databases/db-1/documents/watches/watch_999',
    fields: {
      modelCode: { stringValue: 'TW-108' },
      name: { stringValue: 'Rolex Datejust Mint' },
      brandLabel: { stringValue: 'Rolex 904L' },
      colorway: { stringValue: 'Silver Steel · Mint Dial' },
      strapType: { stringValue: '904L Jubilee Bracelet' },
      priceLabel: { stringValue: '₦85,000' },
      highlights: {
        arrayValue: {
          values: [{ stringValue: 'Fluted bezel' }, { stringValue: 'Automatic movement' }],
        },
      },
      image: { stringValue: 'https://cdn.example.com/mint.jpg' },
      featuredOnLanding: { booleanValue: true },
      inStock: { booleanValue: true },
      createdBy: { stringValue: 'uid-admin-1' },
      createdAt: { timestampValue: '2026-12-13T10:00:00Z' },
    },
  });

  assert.ok(parsed);
  assert.equal(parsed.id, 'watch_999');
  assert.equal(parsed.modelCode, 'TW-108');
  assert.equal(parsed.priceLabel, '₦85,000');
  assert.deepEqual(parsed.highlights, ['Fluted bezel', 'Automatic movement']);
  assert.equal(parsed.featuredOnLanding, true);
});

