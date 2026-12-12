import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSubscriptionExpiry,
  createManualPaymentRequest,
  reviewManualPayment,
  type ManualPaymentRequest,
} from '../services/payment';

const base = {
  userId: 'user-1',
  method: 'bkash' as const,
  senderNumber: '01712345678',
  transactionId: 'TXN123456',
  amount: 500,
  planCode: 'BASIC_30D',
};

test('manual payment normalizes sender and transaction ID', () => {
  const item = createManualPaymentRequest({ ...base, senderNumber: '+880 1712-345678', transactionId: ' txn123456 ' });
  assert.equal(item.senderNumber, '+8801712345678');
  assert.equal(item.transactionId, 'TXN123456');
  assert.equal(item.status, 'pending');
  assert.equal(item.currency, 'BDT');
});

test('manual payment rejects invalid Bangladesh phone, amount and plan', () => {
  assert.throws(() => createManualPaymentRequest({ ...base, senderNumber: '12345' }));
  assert.throws(() => createManualPaymentRequest({ ...base, amount: 0 }));
  assert.throws(() => createManualPaymentRequest({ ...base, planCode: 'bad plan' }));
});

test('manual payment rejects reused transaction ID for same payment channel', () => {
  const existing = createManualPaymentRequest(base);
  assert.throws(() => createManualPaymentRequest({ ...base, userId: 'user-2' }, [existing]), /already submitted/i);
});

test('only pending payment requests can be reviewed', () => {
  const pending = createManualPaymentRequest(base);
  const approved = reviewManualPayment(pending, 'approved', 'admin-1', 'Verified');
  assert.equal(approved.status, 'approved');
  assert.equal(approved.reviewedBy, 'admin-1');
  assert.throws(() => reviewManualPayment(approved, 'rejected', 'admin-1'));
});

test('subscription expiry extends from a later existing expiry', () => {
  const now = new Date('2026-12-12T00:00:00.000Z');
  const current = '2027-01-01T00:00:00.000Z';
  assert.equal(calculateSubscriptionExpiry(current, 30, now), '2027-01-31T00:00:00.000Z');
  assert.throws(() => calculateSubscriptionExpiry(null, 0, now));
});
