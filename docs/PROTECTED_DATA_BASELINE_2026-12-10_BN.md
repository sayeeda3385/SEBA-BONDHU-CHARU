# SEBA BONDHU CHARU — Protected Preview Data Baseline (2026-12-10)

## উদ্দেশ্য
এই নথি Preview Neon-এর ৪ ডিসেম্বরের সংরক্ষিত snapshot থেকে protected baseline-এর প্রমাণ ধরে রাখে। এটি কোনো restore/import নির্দেশ নয়। কোনো অনুপস্থিত record পুনরুদ্ধার করা হবে না।

## Baseline evidence
- Source: Preview Neon `public.app_state_backups`, `backup_id = 2`
- Snapshot time: `2026-12-04T19:59:27.652Z`
- Snapshot counts: 27 Category, 28 Provider profile IDs
- Master README-এর ২৭টি ব্যবহারকারী-যুক্ত Provider/Shop Profile requirement-এর বাইরে snapshot-এ আরও একটি baseline profile ছিল; নিরাপত্তার জন্য manifest-এ ২৮টি ID-ই অন্তর্ভুক্ত করা হয়েছে।
- পুরোনো Profile ID `prv-1e4eb86c` (Liakot) `prv-dc259cc3`-এ merge হয়েছে। পুরোনো ID কেবল ওই নির্দিষ্ট target-এর `mergedFromProviderIds` alias থাকলে গ্রহণযোগ্য।

## 2026-12-10 read-only current-state check
- Neon project: `floral-tooth-74362485`
- Branch: `br-super-glade-bid7cq35`
- Database: `seba_bondhu_preview`
- `app_state` revision: 1726
- Current counts: 58 Category, 414 Provider, 19 User, 6 Booking
- Baseline Category IDs: 27/27 present
- Baseline Provider IDs: 27/28 present directly; 1/28 documented merge alias resolves to `prv-dc259cc3`
- The separately audited 86 missing provider profiles were not restored, imported, or recreated.

## Implemented Preview safeguards
1. `src/server/protectedRecords.ts` stores the baseline IDs and validates the documented merge alias.
2. Canonical Preview startup checks the protected baseline before additive state initialization. Missing or duplicate protected records stop startup; the gate never restores data.
3. The Provider delete API rejects permanent deletion of protected baseline IDs and the surviving merge target in the canonical Preview.
4. Unit tests cover the baseline, missing category, missing provider, duplicate ID and documented merge alias.

## Verification evidence
- GitHub branch: `preview/verified-foundation`
- Latest commit: `d18f5553ea38ef585c14ed3d217705ffc082f2bb`
- GitHub Actions run: `48499557057` — TypeScript check, unit tests and production build PASS
- Render Preview deploy: `dep-dcd5ks6vnggc73f23q30` — Live
- Runtime log: `Preview protected-data gate passed: 27 categories; 28 baseline provider IDs (including one documented merge alias).`
- Runtime log: Neon PostgreSQL state loaded at revision 1726.

## সীমাবদ্ধতা
- এই gate startup-time integrity check; এটি পূর্ণ pre-deploy/post-deploy backup comparison, foreign-key audit বা complete application E2E suite-এর বিকল্প নয়।
- Owner Claim workflow-এর code ও Admin inbox আছে, কিন্তু real-account registration → review → approval → reload/ownership E2E test এখনও বাকি।
- কোনো Production service/database, old repository, PRINT CHARU বা unrelated branch পরিবর্তন করা হয়নি।
