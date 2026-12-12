# SEBA BONDHU CHARU — User & Operations Manual
**Version:** 1.1 | **Language:** বাংলা | **Environment:** Preview-first

## ১. Customer ব্যবহার
1. Home page থেকে Register করুন; নাম, বাংলাদেশি মোবাইল, Password, User Type এবং ঠিকানা দিন।
2. Mobile Number ও Password দিয়ে Login করুন। OTP ব্যবহার করা হয় না।
3. GPS অনুমতি দিন অথবা Manual Location নির্বাচন করে Category/Service খুঁজুন।
4. Provider Profile দেখে যোগাযোগ, Quotation Request বা Booking করুন।
5. Quotation-এর Labour, Materials, Travel Charge, Total ও Terms যাচাই করুন। সম্মতি ছাড়া Quotation Final নয়।
6. Booking Status ও Notification দেখুন; সমস্যা হলে Customer Care Centre-এ অভিযোগ দিন।

## ২. Provider / Worker / Shop
- Profile, Service, Skills, Service Area, Availability, ছবি ও যোগাযোগের তথ্য হালনাগাদ রাখুন।
- GPS বন্ধ থাকলে সঠিক প্রশাসনিক এলাকা ও বিস্তারিত ঠিকানা দিন। অনুমানভিত্তিক বা 0,0 map pin ব্যবহার করবেন না।
- Booking Request গ্রহণ/প্রত্যাখ্যান করুন; প্রয়োজন হলে itemized Quotation দিন।
- Customer-এর অনুমোদন ছাড়া Booking Confirm করবেন না।

## ৩. Admin ও Creator
- Dashboard থেকে User, Provider, Shop, Category, Booking, Quotation, Review, Complaint ও Verification পরিচালনা করুন।
- Role/Owner authorization ছাড়া Profile বা account link পরিবর্তন করবেন না।
- Owner Claim-এ ফোন নম্বর match একা মালিকানার প্রমাণ নয়; স্বাধীন যাচাই ও Audit Note সংরক্ষণ করুন।
- Creator-only Private Notes-এর Encryption Secret নিরাপদে সংরক্ষণ করুন। Secret হারালে পুরোনো নোট উদ্ধার নাও হতে পারে।

## ৪. Manual Subscription Payment — বিকাশ/নগদ/রকেট
এটি Manual Verification workflow; কোনো live merchant API/automatic gateway সংযুক্ত আছে বলে ধরে নেওয়া যাবে না।
1. Admin-এর অফিসিয়াল Notice-এ দেওয়া Merchant Number-এ Plan Amount পাঠান।
2. Method, Sender Number, Transaction ID, Amount ও Plan দিয়ে Payment Request জমা দিন।
3. Request Pending থাকবে; টাকা পাওয়া গেছে বলে Subscription নিজে থেকে চালু হবে না।
4. Admin/Reviewer Merchant Statement/Transaction History মিলিয়ে যাচাই করবেন।
5. সত্যতা নিশ্চিত হলে Approved; না মিললে কারণসহ Rejected হবে।
6. Approved হলেই নির্ধারিত Plan Duration অনুযায়ী মেয়াদ বাড়বে।
**কখনো PIN, OTP, Password বা পূর্ণ Card তথ্য দেবেন না। Screenshot একা চূড়ান্ত প্রমাণ নয়।**

## ৫. Backup, RSA/AES Encryption ও Restore
- Backup payload AES-256-GCM দিয়ে encrypt হয়; AES Data Key RSA-OAEP/SHA-256 দিয়ে wrap হয়।
- BACKUP_RSA_PUBLIC_KEY এবং BACKUP_RSA_PRIVATE_KEY আলাদা Render Secret হিসেবে রাখতে হবে। Private Key GitHub/Database/Backup Object-এ রাখবেন না।
- Private Notes-এর বর্তমান AES-256-GCM encryption আলাদা; এটি পুরো Neon Database-কে field-by-field encrypted করে না।
- 3-2-1 লক্ষ্য: (1) Live Neon DB, (2) persistent mounted volume-এ encrypted backup, (3) আলাদা provider/account-এর offsite encrypted copy।
- BACKUP_LOCAL_DIR persistent volume-এ নির্দেশ করতে হবে; Render ephemeral filesystem গ্রহণযোগ্য নয়।
- BACKUP_OFFSITE_UPLOAD_URL হলো আলাদা provider-এর HTTPS PUT endpoint; BACKUP_OFFSITE_TOKEN কেবল server secret-এ রাখুন।
- Metadata-তে timestamp, source, schema version, record count ও SHA-256 checksum থাকে।
- আলাদা temporary Preview target-এ restore drill করে checksum, schema, record count ও application read-back যাচাই করুন।
- Persistent disk, offsite provider, RSA keys, schedule/monitoring ও সফল restore drill না হওয়া পর্যন্ত Backup System PARTIAL থাকবে।

## ৬. Preview Environment Secrets
- DATABASE_URL — Neon Preview connection
- PRIVATE_NOTES_ENCRYPTION_KEY2 — Creator Private Notes key; key rotation-এর আগে পুরোনো key সংরক্ষণ করুন
- BACKUP_RSA_PUBLIC_KEY / BACKUP_RSA_PRIVATE_KEY — PEM keypair; newline escaped value গ্রহণযোগ্য
- BACKUP_LOCAL_DIR — persistent mounted disk directory
- BACKUP_OFFSITE_UPLOAD_URL / BACKUP_OFFSITE_TOKEN — separate offsite backup endpoint and credential
- APP_SCHEMA_VERSION — backup metadata schema identifier
কোনো Secret README, Source Code, Client Bundle বা Public Issue-তে দেবেন না।

## ৭. Troubleshooting
| সমস্যা | করণীয় |
|---|---|
| Login ব্যর্থ | নম্বর ও Password পরীক্ষা করুন; rate limit হলে অপেক্ষা করুন |
| Location Missing | GPS অনুমতি দিন অথবা Manual Location পূরণ করুন |
| Payment Pending | Transaction ID ও Amount Admin-কে যাচাই করতে দিন; duplicate request দেবেন না |
| Private Note খুলছে না | Creator বর্তমান/পুরোনো Secret যাচাই করবেন; key অনুমান বা বদলাবেন না |
| Backup Failed | Persistent disk, RSA public key, offsite URL/token ও remote response পরীক্ষা করুন |
| Restore Failed | Production-এ পরীক্ষা নয়; আলাদা temporary Preview target ব্যবহার করুন |

## ৮. Security & Change Control
- OTP নিষিদ্ধ; Mobile + Password authentication।
- Preview data পরিবর্তনের আগে verified backup ও rollback plan বাধ্যতামূলক।
- Production, main branch, Production DB, DNS এবং PRINT CHARU এই কাজের আওতার বাইরে।
- Build Success মানেই Feature Acceptance PASS নয়; API, Android, Authorization, Persistence ও Restore Test-এর evidence রাখতে হবে।


## Manual Subscription Payment

1. লগইন করে **ইউজার প্যানেল → পেমেন্ট** খুলুন।
2. কর্তৃপক্ষের কাছ থেকে নিশ্চিত অফিসিয়াল পেমেন্ট নম্বরে বিকাশ/নগদ/রকেট দিয়ে টাকা পাঠান।
3. পেমেন্ট মাধ্যম, প্রেরক নম্বর, Transaction ID, পরিমাণ এবং Admin-নির্ধারিত প্যাকেজ কোড দিয়ে ফর্ম জমা দিন।
4. পেমেন্ট ইতিহাসে যাচাইয়ের অবস্থা দেখুন। Admin অনুমোদন না করা পর্যন্ত সাবস্ক্রিপশন সক্রিয় হবে না।
5. এই ব্যবস্থা manual review; এটি কোনো live merchant gateway বা automatic payment verification নয়।
