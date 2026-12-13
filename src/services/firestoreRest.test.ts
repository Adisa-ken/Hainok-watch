import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderRestCommitBody,
  buildOrderRestCommitEndpoint,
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
