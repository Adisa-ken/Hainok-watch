import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppDirectUrl,
  buildWhatsAppOrderUrl,
  calculateOrderPricing,
  formatNaira,
  generateOrderCode,
  validateCheckoutForm,
} from './orderPricing';

test('formatNaira formats Nigerian Naira amounts cleanly', () => {
  assert.equal(formatNaira(45000), '₦45,000');
  assert.equal(formatNaira(60000), '₦60,000');
  assert.equal(formatNaira(0), '₦0');
});

test('calculateOrderPricing applies free delivery on Lagos Island and computes savings', () => {
  const singleIsland = calculateOrderPricing(1, 'lagos-island');
  assert.equal(singleIsland.subtotal, 45000);
  assert.equal(singleIsland.regularSubtotal, 60000);
  assert.equal(singleIsland.savings, 15000);
  assert.equal(singleIsland.deliveryFee, 0);
  assert.equal(singleIsland.total, 45000);
  assert.equal(singleIsland.isFreeDelivery, true);

  const doubleIsland = calculateOrderPricing(2, 'lagos-island');
  assert.equal(doubleIsland.subtotal, 90000);
  assert.equal(doubleIsland.savings, 30000);
  assert.equal(doubleIsland.total, 90000);
});

test('calculateOrderPricing adds dispatch fee outside Lagos Island', () => {
  const mainland = calculateOrderPricing(1, 'lagos-mainland');
  assert.equal(mainland.deliveryFee, 2500);
  assert.equal(mainland.total, 47500);
  assert.equal(mainland.isFreeDelivery, false);

  const outside = calculateOrderPricing(1, 'outside-lagos');
  assert.equal(outside.deliveryFee, 4500);
  assert.equal(outside.total, 49500);
});

test('validateCheckoutForm rejects empty or invalid inputs and accepts valid orders', () => {
  const emptyErrors = validateCheckoutForm({
    fullName: '',
    phone: '123',
    address: 'VI',
    deliveryZone: 'lagos-island',
    quantity: 1,
    paymentMethod: 'cash-on-delivery',
  });
  assert.ok(emptyErrors.fullName);
  assert.ok(emptyErrors.phone);
  assert.ok(emptyErrors.address);

  const validErrors = validateCheckoutForm({
    fullName: 'Tunde Adeyemi',
    phone: '0803 456 7890',
    address: '14 Adeola Odeku Street, Victoria Island',
    deliveryZone: 'lagos-island',
    quantity: 2,
    paymentMethod: 'cash-on-delivery',
  });
  assert.deepEqual(validErrors, {});
});

test('generateOrderCode returns deterministic GP9 code when seeded', () => {
  assert.equal(generateOrderCode(142), 'GP9-1142');
});

test('buildWhatsAppDirectUrl and buildWhatsAppOrderUrl target 2348051451887 with encoded details', () => {
  const directUrl = buildWhatsAppDirectUrl();
  assert.ok(directUrl.startsWith('https://wa.me/2348051451887?text='));

  const orderUrl = buildWhatsAppOrderUrl({
    orderCode: 'GP9-4321',
    customer: {
      fullName: 'Chinedu Okafor',
      phone: '08035550199',
      address: '22 Adeola Odeku, VI',
      deliveryZone: 'lagos-island',
      quantity: 2,
      paymentMethod: 'cash-on-delivery',
      note: 'Call at gate',
    },
    zoneLabel: 'Lagos Island',
    deliveryFee: 0,
    total: 90000,
  });
  assert.ok(orderUrl.startsWith('https://wa.me/2348051451887?text='));
  const decoded = decodeURIComponent(orderUrl.split('?text=')[1]);
  assert.match(decoded, /#GP9-4321/);
  assert.match(decoded, /Chinedu Okafor/);
  assert.match(decoded, /₦90,000/);
  assert.match(decoded, /Call at gate/);
});
