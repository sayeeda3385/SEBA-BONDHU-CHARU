# SEBA BONDHU CHARU — Preview Branch Audit (২০২৬-১২-১২)

**Repository:** `sayeeda3385/SEBA-BONDHU-CHARU`  
**Branch:** `preview/verified-foundation`  
**Render Service:** `srv-dccqns0n74is738g0lsg`  
**Preview URL:** https://seba-bondhu-charu-preview-ncah.onrender.com  
**Production:** কোনো পরিবর্তন করা হয়নি।

## যাচাইকৃত বিষয়

1. Render Service নতুন canonical GitHub Repository এবং `preview/verified-foundation` branch-এর সঙ্গে সংযুক্ত; Auto Deploy চালু।
2. ২০২৬-১২-১২-এর README documentation commit `4a843d69d548f05f8110dda5de97203c16312bf4` Render-এ সফলভাবে LIVE হয়েছে (deploy `dep-dcea497lk1mc73bmp95g`)।
3. Render runtime log-এ Preview protected-data gate pass, `Neon PostgreSQL state loaded (revision 1808)` এবং server startup দেখা গেছে।
4. Neon Preview database `floral-tooth-74362485 / seba_bondhu_preview`-এর read-only query-তে 414 provider profiles, 58 categories (52 active + 6 archived), 19 users, 255 provider candidates এবং 550 audit logs পাওয়া গেছে।
5. `src/server/store.ts` Neon serverless client দিয়ে `public.app_state` JSONB row load/write করে; revision increment এবং pre-Neon JSON import backup path আছে।
6. `server.ts`-এ no-OTP auth, duplicate phone checks, password hashing, CSRF origin checks, booking slot locking এবং PostgreSQL persistence response wrapper-এর code রয়েছে।
7. GPS coordinate না থাকলে administrative centroid fallback না দেওয়ার validation/comment path রয়েছে।

## গুরুত্বপূর্ণ ঘাটতি / ঝুঁকি

- **Category count:** 52 active category-এর target পূরণ হয়েছে; DB-তে আরও 6টি archived category রয়েছে। Archived category-গুলোর provider linkage 0; কোনো category delete/merge করা হয়নি।
- **Persistence architecture:** Neon ব্যবহৃত হলেও state একটি JSONB row-এ রাখা; Master Requirements-এর normalized relational schema ও multi-entity transactional workflow-এর সমতুল্য নয়।
- **Concurrency:** single-row whole-state writes এবং in-process booking lock; একাধিক instance-এ robust cross-instance concurrency/locking প্রমাণিত নয়।
- **Fallback:** local JSON file fallback রয়েছে; Render-এ DATABASE_URL অনুপস্থিত/ব্যর্থ হলে নিরাপদ startup behavior আলাদাভাবে পরীক্ষা করতে হবে।
- **Security:** login rate-limit state process memory-তে; shared/persistent rate limit দরকার।
- **Quotation:** server-side private PDF, revision-safe object storage, in-app inbox delivery ও authorization acceptance test বাকি/অযাচাইকৃত।
- **Backup:** Neon-এর pre-import backup row independent encrypted backup copy নয়; restore drill-এর প্রমাণ নেই।
- **Testing:** Deploy startup সফল; কিন্তু complete unit/API/integration/E2E suite চালানো ও ফলাফল নথিভুক্ত করা হয়নি।

## Data Integrity Notes

- 414 provider profiles database-এ বর্তমান count; user instruction অনুযায়ী পুরোনো 86 profile restore করা হয়নি।
- Runtime protected-data gate-এর “27 categories / 28 baseline provider IDs” হলো protected baseline subset; এটি মোট database count নয়। Database-এর মোট count 58 categories (52 active + 6 archived) / 414 providers।
- Provider integrity query-তে 414 profiles-এর মধ্যে duplicate ID পাওয়া যায়নি; একটি duplicate primary-phone group এবং একটি 0,0/missing-coordinate profile পাওয়া গেছে। সংশ্লিষ্ট record স্বয়ংক্রিয়ভাবে পরিবর্তন করা হয়নি; নিরাপদ পরিচয়/ঠিকানা যাচাই ছাড়া সংশোধন করা হবে না।

## নিরাপত্তা সীমা

এই audit-এ কেবল Preview repository documentation ও read-only database inspection করা হয়েছে। কোনো provider/customer record, category, Production branch, Production service বা Production database পরিবর্তন করা হয়নি।

## Next Actions

1. 414 provider integrity and location/category linkage audit (active 52 categories).
2. এক duplicate primary-phone group ও এক 0,0/missing-coordinate profile নিরাপদে যাচাই/সংশোধন।
3. Normalized PostgreSQL schema + transactional migrations.
4. Shared rate limiting and distributed booking slot protection.
5. Private quotation PDF, media storage, notification and RBAC E2E tests.
6. Independent encrypted backup + restore drill.


## ২০২৬-১২-১২ — সংশোধনী ও Implementation Update

পূর্ববর্তী Audit Finding অনুযায়ী চারটি ঘাটতির জন্য Preview branch-এ নিচের পরিবর্তন যুক্ত হয়েছে:

1. **Manual Payment Workflow — CODE IMPLEMENTED / LIVE MERCHANT VERIFICATION NOT CONFIGURED**
   - `src/services/payment.ts`-এ bKash/Nagad/Rocket manual request validation, duplicate Transaction ID rejection, Admin review এবং subscription expiry calculation আছে।
   - `server.ts`-এ `POST/GET /api/payments/manual`, `POST /api/payments/manual/:id/review`, `GET /api/subscription/me` routes যুক্ত।
   - Payment approval Admin-এর explicit review ছাড়া হয় না। কোনো live merchant API বা automatic gateway integration দাবি করা হচ্ছে না।

2. **Encrypted Backup Workflow — CODE IMPLEMENTED / INFRASTRUCTURE CONFIGURATION PENDING**
   - `src/backup-system/index.ts` local persistent-volume copy এবং independent HTTPS offsite upload দুটো সফল না হলে success ফেরত দেয় না।
   - `src/security/envelopeEncryption.ts` AES-256-GCM data encryption এবং RSA-OAEP/SHA-256 key wrapping যুক্ত করেছে।
   - Creator-only `POST /api/admin/backups/create` endpoint যুক্ত।
   - এটি 3-2-1 target-এর code path; persistent volume, offsite provider, RSA keypair, backup schedule/alert এবং isolated restore drill না হওয়া পর্যন্ত 3-2-1 Backup PASS নয়।

3. **RSA/AES Scope Clarification**
   - নতুন envelope encryption encrypted backup payload-এর জন্য ব্যবহৃত। বিদ্যমান Creator Private Notes AES-256-GCM-এ encrypted থাকে।
   - পুরো Neon database-এর প্রতিটি field application-level RSA/AES encryption-এ আছে—এমন দাবি করা হচ্ছে না। Database provider-এর at-rest encryption ও TLS আলাদা control।
   - RSA private key কেবল server secret store-এ রাখতে হবে; Git repository-তে নয়।

4. **User Manual**
   - `USER_MANUAL.md`-এর placeholder content বদলে Customer, Provider/Shop, Admin/Creator, Manual Payment, Backup/Encryption, Preview Secrets, Troubleshooting ও Change Control-এর operational guide দেওয়া হয়েছে।

### CI Evidence
- Commit: `b4f803c38f12b5cf14dd25f41ba5ed21b0945f93`
- GitHub Actions run: `48956527569`
- TypeScript check: PASS
- Unit tests: PASS
- Production build: PASS

### Remaining Acceptance Work
- Preview Render-এ প্রয়োজনীয় backup secrets ও persistent disk configure করা।
- আলাদা offsite storage endpoint-এ upload বাস্তবে যাচাই করা।
- temporary Preview target-এ decrypted restore drill চালানো।
- Payment request → Admin review → subscription access-এর authenticated E2E test করা।
- Frontend/Admin UI-তে payment submission ও review screens যুক্ত/যাচাই করা।

**Status:** Code/CI = PASS; live payment gateway = NOT CONFIGURED; 3-2-1 backup & restore = PARTIAL; complete production release = NOT APPROVED.


### ২০২৬-১২-১২ — Payment UI Implementation
- `src/components/AdminPaymentReview.tsx` যুক্ত: Admin pending payment list, sender number/Transaction ID/amount/plan visibility, approval/rejection, review note এবং approval duration input।
- `src/lib/api.ts`-এ manual payment submit/list/review এবং subscription status client methods যুক্ত।
- `src/components/AdminDashboard.tsx`-এ Admin/Super Admin-এর জন্য “সাবস্ক্রিপশন পেমেন্ট” section যুক্ত।
- নতুন CI run `48962674633`: TypeScript check PASS, Unit tests PASS, Production build PASS।
- Customer payment submission UI, payment E2E, Render Preview runtime verification এবং live merchant API এখনও বাকি। UI যুক্ত হওয়া মানেই বাস্তব merchant payment verify হয়েছে—এমন নয়।


## ২০২৬-১২-১২ — Customer Payment Workspace ও Automated Validation

- `src/components/PaymentWorkspace.tsx` যুক্ত: গ্রাহক/সাধারণ লগইনকৃত ব্যবহারকারী বিকাশ/নগদ/রকেট পদ্ধতি, প্রেরক নম্বর, Transaction ID, পরিমাণ ও প্যাকেজ কোড দিয়ে manual payment request জমা দিতে পারবেন।
- একই স্ক্রিনে নিজের payment history, Admin review status/note এবং subscription expiry দেখা যাবে।
- `src/components/UserPanel.tsx`-এ Payment tab যুক্ত; বিদ্যমান Admin Payment Review UI অপরিবর্তিত।
- `src/lib/payment.test.ts`-এ validation, duplicate Transaction ID, review state এবং subscription expiry-এর unit tests যুক্ত।
- GitHub Actions run `49007399042` (commit `8e237e2c1de1ceb9e7dee8aeff8840506d23c397`): TypeScript PASS, Unit Tests PASS, Production Build PASS।
- **সীমাবদ্ধতা:** এই UI manual payment request সংগ্রহ করে; live bKash/Nagad/Rocket merchant API, স্বয়ংক্রিয় টাকা গ্রহণ/যাচাই বা merchant number configure করে না। গ্রাহককে কর্তৃপক্ষের নিশ্চিত অফিসিয়াল নম্বর ব্যবহার করতে হবে। Authenticated end-to-end payment → Admin approval → subscription access test এখনও আলাদা করে চালাতে হবে।
- Render Preview auto-deploy status এই audit update-এর সময় আলাদাভাবে যাচাইাধীন; CI PASS-কে live runtime verification হিসেবে গণ্য করা হয়নি।


## ২০২৬-১২-১৩ — Read-only Data Integrity ও Payment API E2E Verification

### Neon Preview database (read-only SQL)
- Project: `floral-tooth-74362485`, branch: `br-super-glade-bid7cq35`, database: `seba_bondhu_preview`।
- Current `app_state` revision: **1837**।
- Provider/Shop profiles: **414**।
- Categories: **58 total = 52 active + 6 archived**।
- Users: **19**; Provider candidates: **255**।
- 414 provider-এর সবগুলোর অন্তত একটি বিদ্যমান Category ID linkage আছে।
- একটি duplicate primary-phone group পাওয়া গেছে; পরিচয় যাচাই ছাড়া কোনো নম্বর বা প্রোফাইল পরিবর্তন করা হয়নি।
- একটি provider profile-এর coordinates missing; 0,0 coordinate পাওয়া যায়নি। নির্ভরযোগ্য ঠিকানা/জিপিএস ছাড়া অনুমানভিত্তিক pin বসানো হয়নি।
- Neon-এ বর্তমানে কেবল `app_state`, `app_state_backups`, `schema_migrations` application tables আছে। তাই normalized relational schema এখনো বাস্তবায়িত নয়; JSONB single-row architecture ও cross-instance concurrency risk রয়ে গেছে।

### Authenticated Payment API E2E
- Added `src/lib/payment-api.test.ts` using isolated temporary local storage; no Preview/Production credentials or database were used.
- Covered: anonymous 401, customer payment submission, per-user payment visibility, customer review denial (403), Admin list/review, invalid approval duration rejection, approved subscription activation, repeated review rejection, and duplicate Transaction ID rejection.
- Commit: `71de1868cb3af3f08e13a84439ed5b994e4c4a8b`
- GitHub Actions run: `49011928151`
- TypeScript check: PASS; Unit Tests (including authenticated API E2E): PASS; Production Build: PASS.
- This is an automated local API integration test, **not** a real-user authenticated browser E2E against Preview. No customer/admin credentials were used.

### Backup readiness check (Render Preview)
- Render service environment key list currently includes `DATABASE_URL`, `GEMINI_API_KEY`, `GITHUB_TOKEN`, `PRIVATE_NOTES_ENCRYPTION_KEY`, `PRIVATE_NOTES_ENCRYPTION_KEY2`, `SESSION_SECRET`.
- Required backup keys are absent: `BACKUP_LOCAL_DIR`, `BACKUP_OFFSITE_UPLOAD_URL`, `BACKUP_OFFSITE_TOKEN`, `BACKUP_RSA_PUBLIC_KEY`, `BACKUP_RSA_PRIVATE_KEY`.
- Render service is on Free plan and no persistent disk is configured in the service details. Consequently encrypted local + offsite backup and restore drill are **NOT READY**. No secrets, endpoint or paid infrastructure were invented or added.

### Remaining release blockers
1. Additive normalized relational schema + safe backfill/dual-write design; test on a Neon temporary branch before any production application.
2. Replace process-local login/recovery rate limits and booking locks with shared persistent controls.
3. Resolve the one duplicate phone group and one missing-coordinate provider only after verified identity/address is supplied.
4. Configure persistent backup disk/storage, independent HTTPS endpoint, RSA keypair and schedule; then execute checksum-verified isolated restore drill.
5. Run real Preview customer/Admin browser E2E after authorized test credentials are available.
6. Live merchant payment integration remains unavailable until official merchant credentials and provider approval are supplied.

**Safety:** No Neon provider/customer/category records were modified; no Production branch, Production database or Production service was changed. The previous 86 profiles were not restored.


## ২০২৬-১২-১৩ — Shared Authentication Rate Limiting Update

- `public.auth_rate_limits` PostgreSQL table is created additively at Preview startup.
- Login failure counts and lockout expiry are persisted using hashed phone identifiers; login, recovery-code reset, supervised grant reset and reset-status checks now await the shared limiter.
- Password-recovery request throttling stores hashed IP/phone buckets with a one-hour window.
- No provider/customer/category records were changed by this implementation.
- Commit: `ea5ab096fd32ac872fe7ec47dd1cafc03c2fb7f1`; CI run `49015278898`: TypeScript, unit tests and production build PASS.
- Render Preview deploy `dep-dceprvnmo9as73anrfig`: LIVE. Neon read-only catalog query confirmed `public.auth_rate_limits` exists (0 rows at verification time).
- Remaining: distributed booking-slot lock is still process-local; full browser-level authentication and recovery E2E remain pending.


## ২০২৬-১২-১৩ — Distributed Booking Slot Reservation

- PostgreSQL-এ `public.booking_slot_reservations` টেবিল এবং unique hashed slot key যুক্ত হয়েছে; একই provider/date/time/branch slot একাধিক Preview instance থেকে একসঙ্গে claim করা যাবে না।
- Booking save করার আগে ৫ মিনিটের temporary hold; PostgreSQL app-state flush সফল হলে durable reservation; ব্যর্থ request-এ temporary hold release।
- Booking Cancelled বা Completed হলে app-state flush-এর পর সংশ্লিষ্ট reservation release হয়।
- Isolated test/local mode-এ in-process fallback lock রাখা হয়েছে; Preview shared PostgreSQL lock ব্যবহার করে।
- Commit `e45ddbc72a9176d5505a83f383b4eba0d2e8b619`; CI `49020891701`: TypeScript, Unit Tests ও Production Build PASS.
- দুইটি পৃথক authenticated client দিয়ে live concurrent booking acceptance test এখনো বাকি। Shop branch ভিন্ন হলে slot isolation এবং home/shop collision regression-ও যাচাই করতে হবে। JSONB app-state write concurrency এখনও আলাদা unresolved limitation।


## ২০২৬-১২-১৩ — Booking Slot Cross-Mode Concurrency Fix (Latest Preview)

- Earlier implementation keyed reservations by provider/date/time/branch, which could allow a Home booking and a Shop booking (or branchless Shop vs branch-specific Shop) to bypass one another across instances. This flaw has been corrected.
- PostgreSQL claim now takes a transaction-scoped advisory lock for provider/date/time and checks all active reservations under the required branch semantics before inserting/updating the hold.
- Home/Shop always collide; Shop bookings on distinct explicit branch IDs are independent; if either Shop booking has no explicit branch ID, they collide.
- Local fallback uses the same conflict predicate. Regression tests cover Home-vs-Shop and missing-vs-explicit branch collisions.
- Commits: `0871bcd076035f5f29e807fad531081567c3eb55`, `6f07a04608962e0884c59859907e88d46e6721bd`, `64fceb4b910bd12c44fcecfc6b1b1e616ec66cef`.
- CI run for latest test commit: **PASS**; Render Preview deployment `dep-dcer9egd9mgs73clrpog`: **LIVE**.
- Neon schema now contains the five reservation resource columns; no reservation rows existed at verification time. This was additive schema setup; provider/customer/category records were not changed.
- Remaining acceptance: authenticated two-client live concurrency test. Existing JSONB state-row write concurrency and normalized relational migration remain open.

### Corrected Preview data snapshot

- Latest read-only Neon snapshot: app_state revision **1852**; providers **414**; active categories **52** (6 archived; 58 total).
- All 414 providers have at least one category linkage; one duplicate primary-phone group and one provider with missing coordinates remain unresolved pending verified identity/address. No 0,0 coordinates were found.
- The previous 86 profiles were not restored. Production and PRINT CHARU were not modified.
