# SEBA BONDHU CHARU — Current Preview Status Report

**তারিখ:** ২০২৬-১২-১৪  
**Repository:** https://github.com/sayeeda3385/SEBA-BONDHU-CHARU  
**Branch:** `preview/verified-foundation`  
**Preview URL:** https://seba-bondhu-charu-preview-ncah.onrender.com  
**Render Dashboard:** https://dashboard.render.com/web/srv-dccqns0n74is738g0lsg  
**Production:** অপরিবর্তিত

## সর্বশেষ Deploy — LIVE

- Latest code commit: `f7044bef21ace83bd5950f204caff7785ba32e9b`
- Latest code deploy: `dep-dcfe0bt9el5s73aa4fe0`
- Render status: `live`
- GitHub Actions: Preview quality checks — **success** (run `49145377930`; TypeScript, Unit Tests, Production Build)

## সর্বশেষ CI যাচাই

- GitHub Actions run `49145377930` — **success** (TypeScript, Unit Tests, Production Build)।
- Render Preview commit `f7044bef21ace83bd5950f204caff7785ba32e9b` — **LIVE**।
- `GET /api/providers/nearby` now validates radius range (0–500 KM) and rejects unknown location IDs with HTTP 400.
- `GET /api/shops/nearby` now supports validated coordinates, location/category/service-mode/text filters, distance sorting and pagination; this endpoint still needs authenticated real-device/browser acceptance.
- এই সর্বশেষ commit-এ Private Notes-এর read-only key-check request-এ authenticated app token ব্যবহারের সংশোধন রয়েছে; নোট উদ্ধার/কী পরিবর্তন এই প্রতিবেদনের কাজের অন্তর্ভুক্ত নয়।

## Neon Preview Database — Read-only verification

| Entity | Count |
|---|---:|
| Provider / Shop profiles | 414 |
| Active categories | 52 |
| Archived categories | 6 |
| Total categories | 58 |
| Users | 19 |
| app_state revision | 1852 |

- All 414 providers have at least one category ID linkage.
- One duplicate primary-phone group and one provider with missing coordinates remain unresolved until identity/address can be verified.
- No provider has a 0,0 coordinate.
- No provider/customer/category data was changed in this audit. The previous 86 profiles were not restored.

## Latest code and deployment changes

1. Shared PostgreSQL login/recovery rate limiting is implemented and previously deployed.
2. Booking reservation claims now use PostgreSQL advisory locks and compare provider/date/time/service mode/branch under the domain conflict rules.
3. Home-vs-Shop and branchless-vs-explicit-Shop collisions are blocked; distinct explicit Shop branches can book independently.
4. Local/test fallback follows the same collision semantics.
5. Regression tests added; latest GitHub CI passed and latest Preview deploy is live.
6. Neon reservation table has resource columns: provider_id, scheduled_date, scheduled_time, service_mode, branch_id.

## Neon Object Storage — Read-only status

- Neon Preview branch-এ object storage enabled পাওয়া গেছে; বিদ্যমান private bucket `seba-profile-photos`।
- এটি profile-photo storage-এর উপস্থিতি নিশ্চিত করে, কিন্তু encrypted backup/restore প্রস্তুত—এমন প্রমাণ নয়। আলাদা backup bucket/policy, application credentials, offsite configuration, key management এবং isolated restore drill ছাড়া backup status **NOT READY**-ই থাকবে। কোনো নতুন bucket বা credential তৈরি করা হয়নি।

## Remaining work / acceptance blockers

1. Run a real authenticated two-client concurrent booking test against Preview.
2. Complete full Creator/Admin/Provider/Customer browser E2E and role/ownership CRUD acceptance tests.
3. Finish GPS-on/GPS-off location, road-distance and nearby-search performance acceptance on real devices.
4. Complete private quotation PDF, media upload/storage, notification inbox/delivery and RBAC acceptance.
5. Normalized relational schema with safe backfill/dual-write/rollback is not implemented; app state remains JSONB and has separate write-concurrency limitations.
6. Encrypted 3-2-1 backup/restore is **NOT READY**: Free Render service has no persistent disk; backup local/offsite endpoint/token and RSA keypair are absent. No paid resource or invented secret was added.
7. Live bKash/Nagad/Rocket gateway remains unavailable without official merchant credentials/provider approval. Current payment flow is manual request + Admin review.
8. Official plan catalog, pricing, duration and entitlement matrix require Creator confirmation.
9. AI fallback failure/timeout/invalid-response/budget-exhaustion acceptance tests remain pending.

## Free-only / change-control rules

- No paid agent, paid API, paid storage or paid infrastructure has been used or authorized.
- Only `preview/verified-foundation` was changed. Do not alter `main`, Production or PRINT CHARU.
- No unverified GPS coordinates, duplicate phone identity or missing profile details were guessed or edited.
- 86 old profiles remain intentionally unrestored.

**Overall:** latest code/CI/deploy = PASS for the changes listed above; complete Master Requirements acceptance = **IN PROGRESS**, not complete.
