/**
 * Protected baseline captured from Preview Neon app_state_backups.backup_id = 2
 * (2026-12-04). The backup contains 27 categories and 28 provider IDs.
 * One provider ID (prv-1e4eb86c, Liakot) was intentionally merged into
 * prv-dc259cc3; the old ID is accepted only when the target retains the
 * mergedFromProviderIds alias. This superset conservatively protects all
 * baseline profile IDs without restoring any deleted records.
 */
export const PROTECTED_CATEGORY_IDS = [
  "cat-electric",
  "cat-digital",
  "cat-mobile",
  "cat-cleaning",
  "cat-transport",
  "cat-household",
  "cat-garden",
  "cat-beauty",
  "cat-tutoring",
  "cat-agriculture",
  "cat-auto",
  "cat-plumbing",
  "cat-other",
  "cat-grocery-shop-ea50",
  "cat-pharmacy-ac4a",
  "cat-barbar-shop-c857",
  "cat-cng-rent-67f3",
  "cat-auto-rickshaw-40c7",
  "cat-daily-labour-4f41",
  "cat-decorator-a43a",
  "cat-ac",
  "cat-construction",
  "cat-carpentry",
  "cat-painting",
  "cat-computer",
  "cat-photocopy",
  "cat-photostudio"
] as const;

export const PROTECTED_PROVIDER_BASELINE_IDS = [
  "prv-b913667d",
  "prv-a7fe8024",
  "prv-c562b43e",
  "prv-332198df",
  "prv-f922d97c",
  "prv-0f7c947e",
  "prv-4166f381",
  "prv-3cb249af",
  "prv-9397a088",
  "prv-320364db",
  "prv-21709c78",
  "prv-c3638788",
  "prv-eb22805c",
  "prv-1b413a93",
  "prv-08ed4b06",
  "prv-ceec4ca3",
  "prv-1e4eb86c",
  "prv-a8b95cb0",
  "prv-852d0980",
  "prv-edb82035",
  "prv-be6e550f",
  "prv-3c01b93f",
  "prv-efcc57ff",
  "prv-0d4bf8ee",
  "prv-68af295a",
  "prv-54273470",
  "prv-ef554739",
  "prv-1cf92f2f"
] as const;

export const PROTECTED_PROVIDER_MERGE_ALIASES: Readonly<Record<string, string>> = {
  'prv-1e4eb86c': 'prv-dc259cc3',
};

export const PROTECTED_PROVIDER_IDS = [
  ...PROTECTED_PROVIDER_BASELINE_IDS,
  ...Object.values(PROTECTED_PROVIDER_MERGE_ALIASES),
] as const;

type ProtectedState = {
  categories: Array<{ id: string }>;
  providers: Array<{ id: string; mergedFromProviderIds?: string[] }>;
};

export function auditProtectedRecords(state: ProtectedState) {
  const categoryCounts = new Map<string, number>();
  for (const item of state.categories || []) categoryCounts.set(item.id, (categoryCounts.get(item.id) || 0) + 1);
  const providerCounts = new Map<string, number>();
  for (const item of state.providers || []) providerCounts.set(item.id, (providerCounts.get(item.id) || 0) + 1);

  const missingCategoryIds = PROTECTED_CATEGORY_IDS.filter((id) => !categoryCounts.has(id));
  const duplicateCategoryIds = PROTECTED_CATEGORY_IDS.filter((id) => (categoryCounts.get(id) || 0) > 1);
  const duplicateProviderIds = PROTECTED_PROVIDER_IDS.filter((id) => (providerCounts.get(id) || 0) > 1);
  const currentProviderById = new Map((state.providers || []).map((provider) => [provider.id, provider]));
  const missingProviderIds = PROTECTED_PROVIDER_BASELINE_IDS.filter((id) => {
    if (currentProviderById.has(id)) return false;
    const targetId = PROTECTED_PROVIDER_MERGE_ALIASES[id];
    if (!targetId) return true;
    const target = currentProviderById.get(targetId);
    return !target || !(target.mergedFromProviderIds || []).includes(id);
  });
  const missingMergeTargetIds = Object.values(PROTECTED_PROVIDER_MERGE_ALIASES).filter((id) => !currentProviderById.has(id));

  return {
    ok: missingCategoryIds.length === 0 && duplicateCategoryIds.length === 0 &&
      missingProviderIds.length === 0 && duplicateProviderIds.length === 0 && missingMergeTargetIds.length === 0,
    baselineCategoryCount: PROTECTED_CATEGORY_IDS.length,
    baselineProviderIdCount: PROTECTED_PROVIDER_BASELINE_IDS.length,
    missingCategoryIds,
    duplicateCategoryIds,
    missingProviderIds,
    duplicateProviderIds,
    missingMergeTargetIds,
  };
}

export function isProtectedProviderId(id: string): boolean {
  return (PROTECTED_PROVIDER_IDS as readonly string[]).includes(id);
}
