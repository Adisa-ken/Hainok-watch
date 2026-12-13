import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAppView } from './appRoute';

test('resolveAppView resolves sales, shop, and admin routes cleanly', () => {
  assert.equal(resolveAppView('/', ''), 'sales');
  assert.equal(resolveAppView('/shop', ''), 'shop');
  assert.equal(resolveAppView('/shop/', ''), 'shop');
  assert.equal(resolveAppView('/watches', ''), 'shop');
  assert.equal(resolveAppView('/admin', ''), 'admin');
  assert.equal(resolveAppView('/ADMIN/', ''), 'admin');
  assert.equal(resolveAppView('/', '?view=shop'), 'shop');
  assert.equal(resolveAppView('/', '?view=admin'), 'admin');
});
