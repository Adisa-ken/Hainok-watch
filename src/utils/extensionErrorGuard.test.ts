import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractErrorSignal,
  hasBrowserExtensionTrace,
  isBrowserExtensionError,
} from './extensionErrorGuard';

test('isBrowserExtensionError detects MetaMask and browser extension stacks', () => {
  const metamaskError = Object.assign(new Error('Failed to connect to MetaMask'), {
    stack:
      'i: Failed to connect to MetaMask\n    at Object.connect (chrome-extension://nkbihfbeogaeaoehlefnkodbefgpgknn/scripts/inpage.js:9:5362)',
  });

  assert.equal(isBrowserExtensionError(extractErrorSignal(metamaskError)), true);
  assert.equal(hasBrowserExtensionTrace([metamaskError]), true);
  assert.equal(
    isBrowserExtensionError({
      filename: 'moz-extension://1234-5678/content.js',
    }),
    true,
  );
});

test('isBrowserExtensionError never suppresses real application errors', () => {
  const appError = Object.assign(new Error('Checkout failed'), {
    stack: 'Error: Checkout failed\n    at createCustomerOrder (https://tichora.store/assets/index.js:1:2048)',
  });

  assert.equal(isBrowserExtensionError(extractErrorSignal(appError)), false);
  assert.equal(hasBrowserExtensionTrace(['Checkout failed', appError]), false);
  assert.equal(
    isBrowserExtensionError({
      filename: 'http://localhost:3000/src/App.tsx',
    }),
    false,
  );
  assert.equal(isBrowserExtensionError(extractErrorSignal('Failed to connect to MetaMask')), false);
});
