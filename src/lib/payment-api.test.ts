import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Isolate the API test from Preview/production databases and files before loading
// modules that capture persistence configuration at import time.
const testDataDir = mkdtempSync(path.join(os.tmpdir(), 'seba-payment-api-'));
process.env.DATA_DIR = testDataDir;
process.env.NODE_ENV = 'test';
delete process.env.DATABASE_URL;
delete process.env.NEON_DATABASE_URL;

const { createApp } = await import('../../server');
const { getDb, signAccessToken, persistDb, flushPersistentStore } = await import('../server/store');

function addTestIdentity(id: string, role: 'customer' | 'admin') {
  const db = getDb();
  const user = {
    id,
    fullName: role === 'admin' ? 'API Test Admin' : 'API Test Customer',
    role,
    accountStatus: 'active',
    phoneNormalized: role === 'admin' ? '+8801712345678' : '+8801812345678',
    passwordHash: 'test-only',
  };
  db.users.push(user as never);
  const sessionId = 'session-' + id;
  db.sessions[sessionId] = {
    userId: id,
    role,
    refreshTokenHash: 'test-only',
    expiresAt: Date.now() + 60 * 60 * 1000,
  };
  persistDb();
  return signAccessToken({
    sessionId,
    userId: id,
    role,
    exp: Date.now() + 30 * 60 * 1000,
  });
}

test('manual payment API enforces ownership, Admin review and subscription activation', async () => {
  const customerToken = addTestIdentity('api-test-customer', 'customer');
  const otherCustomerToken = addTestIdentity('api-test-other-customer', 'customer');
  const adminToken = addTestIdentity('api-test-admin', 'admin');

  const server = createApp().listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}`;
  const request = (url: string, token?: string, init: RequestInit = {}) =>
    fetch(base + url, {
      ...init,
      headers: {
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });

  try {
    const anonymous = await request('/api/payments/manual');
    assert.equal(anonymous.status, 401);

    const payload = {
      method: 'bkash',
      senderNumber: '01712345678',
      transactionId: 'E2EPAY123456',
      amount: 499,
      planCode: 'PREMIUM_30D',
    };
    const submitted = await request('/api/payments/manual', customerToken, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    assert.equal(submitted.status, 201);
    const submittedBody = await submitted.json() as { item: { id: string; status: string; userId: string } };
    assert.equal(submittedBody.item.status, 'pending');
    assert.equal(submittedBody.item.userId, 'api-test-customer');

    const ownList = await request('/api/payments/manual', customerToken);
    const ownBody = await ownList.json() as { items: Array<{ id: string }> };
    assert.equal(ownBody.items.some((item) => item.id === submittedBody.item.id), true);

    const otherList = await request('/api/payments/manual', otherCustomerToken);
    const otherBody = await otherList.json() as { items: Array<{ id: string }> };
    assert.equal(otherBody.items.some((item) => item.id === submittedBody.item.id), false);

    const customerReview = await request(`/api/payments/manual/${submittedBody.item.id}/review`, customerToken, {
      method: 'POST',
      body: JSON.stringify({ decision: 'approved', durationDays: 30 }),
    });
    assert.equal(customerReview.status, 403);

    const invalidDuration = await request(`/api/payments/manual/${submittedBody.item.id}/review`, adminToken, {
      method: 'POST',
      body: JSON.stringify({ decision: 'approved', durationDays: 0 }),
    });
    assert.equal(invalidDuration.status, 400);

    const adminList = await request('/api/payments/manual', adminToken);
    const adminBody = await adminList.json() as { items: Array<{ id: string }> };
    assert.equal(adminBody.items.some((item) => item.id === submittedBody.item.id), true);

    const approved = await request(`/api/payments/manual/${submittedBody.item.id}/review`, adminToken, {
      method: 'POST',
      body: JSON.stringify({ decision: 'approved', durationDays: 30, reviewNote: 'E2E verified' }),
    });
    assert.equal(approved.status, 200);
    const approvedBody = await approved.json() as { item: { status: string }; subscription: { planCode: string; expiresAt: string } };
    assert.equal(approvedBody.item.status, 'approved');
    assert.equal(approvedBody.subscription.planCode, 'PREMIUM_30D');
    assert.ok(Date.parse(approvedBody.subscription.expiresAt) > Date.now());

    const subscription = await request('/api/subscription/me', customerToken);
    assert.equal(subscription.status, 200);
    const subscriptionBody = await subscription.json() as { active: boolean; subscription: { planCode: string } };
    assert.equal(subscriptionBody.active, true);
    assert.equal(subscriptionBody.subscription.planCode, 'PREMIUM_30D');

    const duplicateReview = await request(`/api/payments/manual/${submittedBody.item.id}/review`, adminToken, {
      method: 'POST',
      body: JSON.stringify({ decision: 'approved', durationDays: 30 }),
    });
    assert.equal(duplicateReview.status, 400);

    const duplicateTransaction = await request('/api/payments/manual', otherCustomerToken, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    assert.equal(duplicateTransaction.status, 400);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await flushPersistentStore();
    rmSync(testDataDir, { recursive: true, force: true });
  }
});
