import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GP9_ITEM_ID,
  STORE_CURRENCY,
  buildBeginCheckoutParams,
  buildPageViewParams,
  buildPurchaseParams,
  buildViewItemListParams,
  buildWatchViewItemParams,
  buildWhatsAppLeadParams,
  getPageMetadataForView,
  isValidGaMeasurementId,
  resolveGaMeasurementId,
  shouldTrackView,
} from './analyticsCore';

test('isValidGaMeasurementId validates standard GA4 G- measurement IDs', () => {
  assert.equal(isValidGaMeasurementId('G-1A2B3C4D5E'), true);
  assert.equal(isValidGaMeasurementId(' g-9x8y7z6w '), true);
  assert.equal(isValidGaMeasurementId(''), false);
  assert.equal(isValidGaMeasurementId(undefined), false);
  assert.equal(isValidGaMeasurementId('G-XXXXXXXXXX'), false);
  assert.equal(isValidGaMeasurementId('UA-123456-1'), false);
});

test('resolveGaMeasurementId prefers env ID and falls back to Firebase measurementId', () => {
  assert.equal(resolveGaMeasurementId('G-ENV1234567', 'G-FB98765432'), 'G-ENV1234567');
  assert.equal(resolveGaMeasurementId('', ' g-fb98765432 '), 'G-FB98765432');
  assert.equal(resolveGaMeasurementId('G-XXXXXXXXXX', ''), null);
  assert.equal(resolveGaMeasurementId(undefined, ''), null);
});

test('shouldTrackView excludes private /admin route from customer analytics', () => {
  assert.equal(shouldTrackView('sales'), true);
  assert.equal(shouldTrackView('shop'), true);
  assert.equal(shouldTrackView('admin'), false);
});

test('getPageMetadataForView and buildPageViewParams return canonical paths and titles', () => {
  const shopMeta = getPageMetadataForView('shop');
  assert.equal(shopMeta.path, '/shop');
  assert.match(shopMeta.title, /Tichora Store/i);

  const pageParams = buildPageViewParams('sales', 'https://tichora.store/');
  assert.equal(pageParams.page_path, '/');
  assert.equal(pageParams.page_location, 'https://tichora.store/');
});

test('buildBeginCheckoutParams and buildPurchaseParams format NGN GA4 ecommerce payloads', () => {
  const checkout = buildBeginCheckoutParams(2, 90000, 'shop');
  assert.equal(checkout.currency, STORE_CURRENCY);
  assert.equal(checkout.value, 90000);
  assert.equal(checkout.checkout_source, 'shop');
  const checkoutItems = checkout.items as Array<{ item_id: string; quantity: number }>;
  assert.equal(checkoutItems[0].item_id, GP9_ITEM_ID);
  assert.equal(checkoutItems[0].quantity, 2);

  const purchase = buildPurchaseParams({
    orderCode: 'GP9-2026-101',
    quantity: 1,
    total: 47500,
    deliveryFee: 2500,
    paymentMethod: 'cash-on-delivery',
    zoneLabel: 'Lagos Mainland',
  });
  assert.equal(purchase.transaction_id, 'GP9-2026-101');
  assert.equal(purchase.currency, 'NGN');
  assert.equal(purchase.value, 47500);
  assert.equal(purchase.shipping, 2500);
});

test('watch view, list filter, and WhatsApp lead payloads capture watch details', () => {
  const viewItem = buildWatchViewItemParams({
    id: 'rolex-01',
    modelCode: 'RLX-01',
    collectionLabel: 'Rolex 904L Iced Series',
    name: '904L Blue Sapphire',
    colorway: 'Blue Strap / Iced Dial',
  });
  const items = viewItem.items as Array<{ item_id: string; item_variant: string }>;
  assert.equal(items[0].item_id, 'RLX-01');
  assert.equal(items[0].item_variant, 'Blue Strap / Iced Dial');

  const listParams = buildViewItemListParams('rolex', 'Rolex 904L Iced Series');
  assert.equal(listParams.item_list_id, 'rolex');
  assert.equal(listParams.item_list_name, 'Rolex 904L Iced Series');

  const lead = buildWhatsAppLeadParams({
    source: 'watch_modal',
    watch: {
      id: 'rolex-01',
      modelCode: 'RLX-01',
      collectionLabel: 'Rolex 904L Iced Series',
      name: '904L Blue Sapphire',
      colorway: 'Blue Strap / Iced Dial',
    },
  });
  assert.equal(lead.channel, 'whatsapp');
  assert.equal(lead.lead_source, 'watch_modal');
  assert.equal(lead.item_id, 'RLX-01');
});
