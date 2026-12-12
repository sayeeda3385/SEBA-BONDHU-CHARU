import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSubscription } from '../middleware/auth-subscription';

test('paid subscription is active only while its valid expiry is in the future', () => {
  assert.equal(checkSubscription({ plan: 'PAID', expiryDate: new Date(Date.now() + 60_000) }), true);
  assert.equal(checkSubscription({ plan: 'PAID', expiryDate: new Date(Date.now() - 60_000) }), false);
});

test('legacy access is also bounded by a valid future expiry', () => {
  assert.equal(checkSubscription({ isLegacy: true, plan: 'FREE', expiryDate: new Date(Date.now() + 60_000) }), true);
  assert.equal(checkSubscription({ isLegacy: true, plan: 'FREE', expiryDate: new Date(Date.now() - 60_000) }), false);
});

test('free, missing, invalid and boundary expiry values never grant access', () => {
  assert.equal(checkSubscription({ plan: 'FREE', expiryDate: new Date(Date.now() + 60_000) }), false);
  assert.equal(checkSubscription({ plan: 'PAID' }), false);
  assert.equal(checkSubscription({ plan: 'PAID', expiryDate: null }), false);
  assert.equal(checkSubscription({ plan: 'PAID', expiryDate: 'not-a-date' }), false);
  assert.equal(checkSubscription({ plan: 'PAID', expiryDate: new Date(0) }), false);
  assert.equal(checkSubscription(null), false);
  assert.equal(checkSubscription(undefined), false);
});
