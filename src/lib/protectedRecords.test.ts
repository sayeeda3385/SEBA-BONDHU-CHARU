import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditProtectedRecords,
  isProtectedProviderId,
  PROTECTED_CATEGORY_IDS,
  PROTECTED_PROVIDER_BASELINE_IDS,
  PROTECTED_PROVIDER_MERGE_ALIASES,
} from '../server/protectedRecords';

function completeProtectedState() {
  const oldMergedId = Object.keys(PROTECTED_PROVIDER_MERGE_ALIASES)[0];
  const mergeTargetId = PROTECTED_PROVIDER_MERGE_ALIASES[oldMergedId];
  return {
    categories: PROTECTED_CATEGORY_IDS.map((id) => ({ id })),
    providers: PROTECTED_PROVIDER_BASELINE_IDS
      .filter((id) => id !== oldMergedId)
      .map((id) => ({ id }))
      .concat([{ id: mergeTargetId, mergedFromProviderIds: [oldMergedId] }]),
  };
}

test('protected Preview baseline accepts all categories and documented Liakot merge alias', () => {
  const audit = auditProtectedRecords(completeProtectedState());
  assert.equal(audit.ok, true);
  assert.equal(audit.baselineCategoryCount, 27);
  assert.equal(audit.baselineProviderIdCount, 28);
  assert.deepEqual(audit.missingCategoryIds, []);
  assert.deepEqual(audit.missingProviderIds, []);
});

test('protected Preview baseline blocks a missing category', () => {
  const state = completeProtectedState();
  state.categories = state.categories.filter((item) => item.id !== PROTECTED_CATEGORY_IDS[0]);
  const audit = auditProtectedRecords(state);
  assert.equal(audit.ok, false);
  assert.ok(audit.missingCategoryIds.includes(PROTECTED_CATEGORY_IDS[0]));
});

test('protected Preview baseline blocks a missing profile without a documented merge', () => {
  const state = completeProtectedState();
  const missingId = PROTECTED_PROVIDER_BASELINE_IDS.find((id) => id !== Object.keys(PROTECTED_PROVIDER_MERGE_ALIASES)[0])!;
  state.providers = state.providers.filter((item) => item.id !== missingId);
  const audit = auditProtectedRecords(state);
  assert.equal(audit.ok, false);
  assert.ok(audit.missingProviderIds.includes(missingId));
});

test('protected Preview baseline blocks duplicate protected IDs', () => {
  const state = completeProtectedState();
  state.categories.push({ id: PROTECTED_CATEGORY_IDS[0] });
  const audit = auditProtectedRecords(state);
  assert.equal(audit.ok, false);
  assert.ok(audit.duplicateCategoryIds.includes(PROTECTED_CATEGORY_IDS[0]));
});

test('both legacy merged profile ID and its surviving target are protected from deletion', () => {
  const oldId = Object.keys(PROTECTED_PROVIDER_MERGE_ALIASES)[0];
  const targetId = PROTECTED_PROVIDER_MERGE_ALIASES[oldId];
  assert.equal(isProtectedProviderId(oldId), true);
  assert.equal(isProtectedProviderId(targetId), true);
});
