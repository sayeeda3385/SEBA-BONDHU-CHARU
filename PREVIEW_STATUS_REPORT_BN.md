# SEBA BONDHU CHARU — Current Preview Status Report

**তারিখ:** ২০২৬-১২-১২  
**Repository:** https://github.com/sayeeda3385/SEBA-BONDHU-CHARU  
**Branch:** `preview/verified-foundation`  
**Render Dashboard:** https://dashboard.render.com/web/srv-dccqns0n74is738g0lsg  
**Preview URL:** https://seba-bondhu-charu-preview-ncah.onrender.com  
**Production:** অপরিবর্তিত

## Deploy Status — LIVE

- Render Service ID: `srv-dccqns0n74is738g0lsg`
- সর্বশেষ documentation commit: `4a843d69d548f05f8110dda5de97203c16312bf4`
- Deploy ID: `dep-dcea497lk1mc73bmp95g`
- Deploy status: `live`
- Runtime log: protected-data gate passed; Neon PostgreSQL state loaded at revision 1808; server started successfully.

## Neon Preview Database — Read-only count verification

| Entity | Count |
|---|---:|
| Provider profiles | 414 |
| Categories | 58 |
| Users | 19 |
| Provider candidates | 255 |
| Audit logs | 550 |

**Target discrepancy:** target categories 52, current database categories 58. Category delete/merge করা হয়নি; linkage audit প্রয়োজন। 414 Provider profiles বর্তমান DB-তে আছে। পুরোনো 86 profile restore করা হয়নি।

## Source-code findings

- No-OTP mobile/password auth, password hashing, duplicate phone checks এবং secure session code রয়েছে।
- Neon PostgreSQL JSONB state load/write implementation রয়েছে; এটি এখনো normalized relational schema নয়।
- local JSON file fallback code-এ আছে; production-like Preview-তে fallback behavior ও data-safety tests বাকি।
- Login rate-limit in-memory; shared multi-instance protection প্রয়োজন।
- Booking slot lock in-process; multi-instance coordination প্রমাণিত নয়।
- GPS missing coordinate-এ centroid fallback না দেওয়ার path রয়েছে।

## এখনও বাকি / পূর্ণভাবে যাচাই হয়নি

1. 58 categories-এর মধ্যে 52 canonical category mapping ও duplicate/reference reconciliation.
2. 414 provider profile-এর phone/category/location/reference integrity audit.
3. Normalized PostgreSQL tables, migrations, transactional workflows ও concurrency safety.
4. Full Creator/Admin/Provider/Customer role-based CRUD ও ownership tests.
5. Booking/Quotation lifecycle, server-side private PDF, revision history, in-app inbox ও delivery tests.
6. Profile photo/media private storage, upload validation এবং access control.
7. GPS-on/GPS-off location acceptance, road distance এবং nearby performance tests.
8. Independent encrypted backup copy ও isolated restore drill.
9. Full automated lint/unit/API/integration/E2E tests এবং real Preview device verification.

**Completion status: Verification in Progress.** README/Docs deployment LIVE; এটি সম্পূর্ণ Master Requirements completion নয়।
