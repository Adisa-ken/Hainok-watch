import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeCustomWatchPriceLabel,
  parseNairaInput,
  validateCatalogWatchPriceInput,
  validateGp9PricingInput,
} from './productPricingCore';
import { calculateOrderPricing } from './orderPricing';

test('parseNairaInput handles plain numbers, Naira symbol, commas, and invalid inputs', () => {
  assert.equal(parseNairaInput('45000'), 45000);
  assert.equal(parseNairaInput('₦60,000'), 60000);
  assert.equal(parseNairaInput('0'), 0);
  assert.equal(parseNairaInput(''), null);
  assert.equal(parseNairaInput('-500'), null);
  assert.equal(parseNairaInput('45.50'), null);
});

test('validateGp9PricingInput enforces valid offer/regular ranges and zone fees', () => {
  const valid = validateGp9PricingInput({
    regularPriceRaw: '65,000',
    offerPriceRaw: '₦48,000',
    lagosIslandFeeRaw: '0',
    lagosMainlandFeeRaw: '3000',
    outsideLagosFeeRaw: '5000',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.payload.regularPriceNgn, 65000);
    assert.equal(valid.payload.offerPriceNgn, 48000);
    assert.equal(valid.payload.lagosMainlandFee, 3000);

    const calc = calculateOrderPricing(2, 'lagos-mainland', valid.payload);
    assert.equal(calc.unitOfferPrice, 48000);
    assert.equal(calc.savings, 34000);
    assert.equal(calc.total, 99000);
  }

  const offerAboveRegular = validateGp9PricingInput({
    regularPriceRaw: '40000',
    offerPriceRaw: '50000',
    lagosIslandFeeRaw: '0',
    lagosMainlandFeeRaw: '2500',
    outsideLagosFeeRaw: '4500',
  });
  assert.equal(offerAboveRegular.ok, false);

  const negativeFee = validateGp9PricingInput({
    regularPriceRaw: '60000',
    offerPriceRaw: '45000',
    lagosIslandFeeRaw: '-1',
    lagosMainlandFeeRaw: '2500',
    outsideLagosFeeRaw: '4500',
  });
  assert.equal(negativeFee.ok, false);
});

test('validateCatalogWatchPriceInput enforces watch bounds and compare-at logic', () => {
  const valid = validateCatalogWatchPriceInput({
    watchId: 'rolex-rainbow-yacht-master',
    modelCode: 'RLX-01',
    priceRaw: '85,000',
    regularPriceRaw: '110,000',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.payload.priceNgn, 85000);
    assert.equal(valid.payload.regularPriceNgn, 110000);
  }

  const badRegular = validateCatalogWatchPriceInput({
    watchId: 'rolex-rainbow-yacht-master',
    modelCode: 'RLX-01',
    priceRaw: '85000',
    regularPriceRaw: '70000',
  });
  assert.equal(badRegular.ok, false);
});

test('normalizeCustomWatchPriceLabel formats numeric entries to Naira while keeping custom text', () => {
  assert.equal(normalizeCustomWatchPriceLabel('75000'), '₦75,000');
  assert.equal(normalizeCustomWatchPriceLabel('₦75,000'), '₦75,000');
  assert.equal(normalizeCustomWatchPriceLabel(''), '');
});
