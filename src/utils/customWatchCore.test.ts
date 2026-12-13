import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCustomWatchWhatsAppUrl,
  generateSuggestedModelCode,
  isValidWatchImageUri,
  parseWatchHighlightsInput,
  validateCustomWatchInput,
} from './customWatchCore';

test('isValidWatchImageUri accepts safe https, /assets/, and base64 image URIs and rejects unsafe ones', () => {
  assert.equal(
    isValidWatchImageUri('/assets/aistudio/PHOTO-2026-12-06-19-39-20_a2840296.jpg'),
    true,
  );
  assert.equal(isValidWatchImageUri('https://cdn.example.com/watch.jpg'), true);
  assert.equal(isValidWatchImageUri('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);

  assert.equal(isValidWatchImageUri('javascript:alert(1)'), false);
  assert.equal(isValidWatchImageUri('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isValidWatchImageUri('http://insecure.example.com/watch.jpg'), false);
  assert.equal(isValidWatchImageUri('short'), false);
});

test('parseWatchHighlightsInput splits lines and commas and caps at 3 items', () => {
  assert.deepEqual(
    parseWatchHighlightsInput('Sapphire crystal,\n904L oyster bracelet, Automatic, Extra item'),
    ['Sapphire crystal', '904L oyster bracelet', 'Automatic'],
  );
  assert.deepEqual(parseWatchHighlightsInput('   '), [
    'Factory-boxed watch ready for Lagos dispatch',
  ]);
});

test('validateCustomWatchInput validates and sanitizes watch fields cleanly', () => {
  const valid = validateCustomWatchInput({
    modelCode: 'RLX-202',
    name: 'Rolex Datejust Emerald',
    brandLabel: 'Rolex 904L',
    colorway: 'Silver Jubilee · Emerald Dial',
    strapType: '904L Jubilee Bracelet',
    priceLabel: '₦75,000',
    highlightsRaw: 'Fluted bezel\nAutomatic movement',
    image: '/assets/aistudio/PHOTO-2026-12-06-19-39-20_a2840296.jpg',
    featuredOnLanding: true,
    inStock: true,
  });

  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.payload.modelCode, 'RLX-202');
    assert.deepEqual(valid.payload.highlights, ['Fluted bezel', 'Automatic movement']);
    assert.equal(valid.payload.featuredOnLanding, true);
  }

  const badCode = validateCustomWatchInput({
    modelCode: 'bad code!',
    name: 'Watch Name',
    brandLabel: 'Rolex',
    colorway: 'Gold',
    strapType: 'Steel',
    priceLabel: '',
    highlightsRaw: '',
    image: 'https://cdn.example.com/watch.jpg',
    featuredOnLanding: true,
    inStock: true,
  });
  assert.equal(badCode.ok, false);
});

test('generateSuggestedModelCode and buildCustomWatchWhatsAppUrl produce deterministic expected formats', () => {
  assert.equal(generateSuggestedModelCode(42), 'TW-142');
  const url = buildCustomWatchWhatsAppUrl({
    name: 'Rolex Datejust Emerald',
    brandLabel: 'Rolex 904L',
    modelCode: 'RLX-202',
    colorway: 'Emerald Dial',
    priceLabel: '₦75,000',
  });
  assert.match(url, /^https:\/\/wa\.me\/2348051451887\?text=/);
  assert.match(decodeURIComponent(url), /RLX-202/);
  assert.match(decodeURIComponent(url), /₦75,000/);
});
