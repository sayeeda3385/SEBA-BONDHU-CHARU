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
