import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  WATCH_COLLECTIONS,
  WRIST_WATCHES_CATALOG,
  buildWatchInquiryWhatsAppUrl,
  filterWatches,
} from './watchesCatalog';

test('catalog maps all 100 distinct uploaded watch assets cleanly with unique IDs and model codes', () => {
  assert.equal(WATCH_COLLECTIONS.length, 14);
  assert.equal(WRIST_WATCHES_CATALOG.length, 90);

  const ids = new Set(WRIST_WATCHES_CATALOG.map((w) => w.id));
  const codes = new Set(WRIST_WATCHES_CATALOG.map((w) => w.modelCode));
  assert.equal(ids.size, WRIST_WATCHES_CATALOG.length);
  assert.equal(codes.size, WRIST_WATCHES_CATALOG.length);

  const referencedPaths = new Set<string>();
  for (const watch of WRIST_WATCHES_CATALOG) {
    referencedPaths.add(watch.image);
    for (const img of watch.gallery ?? []) {
      referencedPaths.add(img);
    }
    if (watch.video) {
      referencedPaths.add(watch.video);
    }
  }
  assert.equal(referencedPaths.size, 100);

  for (const assetPath of referencedPaths) {
    const diskPath = path.join(process.cwd(), 'public', assetPath);
    assert.equal(fs.existsSync(diskPath), true, `Missing asset on disk: ${assetPath}`);
  }
});

test('filterWatches filters accurately by brand and search query', () => {
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'rolex', '').length, 14);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'naviforce', '').length, 12);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'scottie', '').length, 12);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'franckmuller', '').length, 10);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'omega', '').length, 8);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'gshock', '').length, 8);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'reward', '').length, 5);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'ap', '').length, 4);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'icedcrown', '').length, 4);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'bestwin', '').length, 4);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'hublot', '').length, 3);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'poedagar', '').length, 3);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'ultra', '').length, 2);
  assert.equal(filterWatches(WRIST_WATCHES_CATALOG, 'curren', '').length, 1);

  const omegaIce = filterWatches(WRIST_WATCHES_CATALOG, 'omega', 'ice sky-blue');
  assert.equal(omegaIce.length, 1);
  assert.equal(omegaIce[0].modelCode, 'OM-04');

  const frostedAp = filterWatches(WRIST_WATCHES_CATALOG, 'ap', 'rose gold');
  assert.equal(frostedAp.length, 1);
  assert.equal(frostedAp[0].modelCode, 'AP-03');

  const emeraldHublot = filterWatches(WRIST_WATCHES_CATALOG, 'hublot', 'emerald');
  assert.equal(emeraldHublot.length, 1);
  assert.equal(emeraldHublot[0].modelCode, 'HB-03');

  const scottieBurgundy = filterWatches(WRIST_WATCHES_CATALOG, 'scottie', 'burgundy');
  assert.equal(scottieBurgundy.length, 1);
  assert.equal(scottieBurgundy[0].modelCode, 'SC-09');
  assert.equal(scottieBurgundy[0].gallery?.length, 2);

  const poedagarRed = filterWatches(WRIST_WATCHES_CATALOG, 'poedagar', 'crimson');
  assert.equal(poedagarRed.length, 1);
  assert.equal(poedagarRed[0].modelCode, 'PD-02');

  const rewardLook = filterWatches(WRIST_WATCHES_CATALOG, 'all', 'RW-04');
  assert.equal(rewardLook.length, 1);
  assert.equal(rewardLook[0].brandId, 'reward');

  const currenLook = filterWatches(WRIST_WATCHES_CATALOG, 'curren', 'CR-01');
  assert.equal(currenLook.length, 1);

  const ultraVideoLook = filterWatches(WRIST_WATCHES_CATALOG, 'ultra', '7-strap');
  assert.equal(ultraVideoLook.length, 1);
  assert.equal(ultraVideoLook[0].modelCode, 'UL-01');
  assert.ok(ultraVideoLook[0].video?.endsWith('.mp4'));

  const ultraEarbudsLook = filterWatches(WRIST_WATCHES_CATALOG, 'ultra', 'earbuds');
  assert.equal(ultraEarbudsLook.length, 1);
  assert.equal(ultraEarbudsLook[0].modelCode, 'UL-02');

  const modelLookup = filterWatches(WRIST_WATCHES_CATALOG, 'all', 'FM-10');
  assert.equal(modelLookup.length, 1);
  assert.equal(modelLookup[0].name, 'Franck Muller Iced Gold Compass — Crimson Red Strap');
});

test('buildWatchInquiryWhatsAppUrl targets 2348051451887 with asking price details', () => {
  const sample = WRIST_WATCHES_CATALOG[0];
  const url = buildWatchInquiryWhatsAppUrl(sample);
  assert.ok(url.startsWith('https://wa.me/2348051451887?text='));
  const decoded = decodeURIComponent(url);
  assert.ok(decoded.includes('asking price'));
  assert.ok(decoded.includes(sample.name));
  assert.ok(decoded.includes(sample.modelCode));
});
