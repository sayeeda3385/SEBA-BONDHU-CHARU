import { FileLock2, Plus, Save, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api, getAccessToken } from '../lib/api';

type PrivateNote = { id: string; title: string; content: string; createdAt: string; updatedAt: string };

export function PrivateNotesWorkspace() {
  const [items, setItems] = useState<PrivateNote[]>([]);
  const [lockedCount, setLockedCount] = useState(0);
  const [keyCheck, setKeyCheck] = useState<{ totalNotes: number; candidates: { keyName: string; decryptableCount: number }[]; readOnly: boolean } | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function checkEncryptionKeys() {
    setBusy(true); setError(''); setMessage(''); setKeyCheck(null);
    try {
      const token = getAccessToken();
      const response = await fetch('/api/private-notes/key-check', {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: 'no-store',
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `Key check failed (${response.status})`);
      setKeyCheck(result);
      setMessage('এনক্রিপশন-কী সামঞ্জস্য পরীক্ষা সম্পন্ন হয়েছে। কোনো নোট পরিবর্তন করা হয়নি।');
    } catch (err) { setError(err instanceof Error ? err.message : 'কী পরীক্ষা করা যায়নি।'); }
    finally { setBusy(false); }
  }

  async function load() {
    setBusy(true); setError('');
    try {
      const result = await api.getPrivateNotes();
      setItems(result.items);
      setLockedCount(result.lockedCount || 0);
      if (selectedId) {
        const selected = result.items.find((item) => item.id === selectedId);
        if (selected) { setTitle(selected.title); setContent(selected.content); }
        else { setSelectedId(''); setTitle(''); setContent(''); }
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'নোট লোড করা যায়নি।'); }
    finally { setBusy(false); }
  }

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => items.filter((item) => `${item.title} ${item.content}`.toLowerCase().includes(query.toLowerCase())), [items, query]);

  function newNote() { setSelectedId(''); setTitle(''); setContent(''); setMessage('নতুন নোট তৈরি করুন।'); setError(''); }

  async function save() {
    if (!title.trim()) { setError('নোটের শিরোনাম লিখুন।'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const result = selectedId
        ? await api.updatePrivateNote(selectedId, { title, content })
        : await api.createPrivateNote({ title, content });
      setSelectedId(result.item.id); setTitle(result.item.title); setContent(result.item.content);
      await load(); setMessage('আপনার ব্যক্তিগত নোট নিরাপদভাবে সেভ হয়েছে।');
    } catch (err) { setError(err instanceof Error ? err.message : 'নোট সেভ করা যায়নি।'); }
    finally { setBusy(false); }
  }

  async function appendPasswordRecoveryNote() {
    const noteTitle = 'Password Recovery — OTP ছাড়া নিরাপদ পুনরুদ্ধার';
    const existing = items.find((item) => item.title === noteTitle);
    if (existing) {
      setSelectedId(existing.id); setTitle(existing.title); setContent(existing.content);
      setMessage('এই শিরোনামের নোট আগে থেকেই আছে। পুরোনো নোটে কোনো পরিবর্তন করা হয়নি।');
      return;
    }
    const noteContent = `উদ্দেশ্য: SEBA BONDHU CHARU-তে OTP ছাড়াই নিরাপদে পাসওয়ার্ড পুনরুদ্ধার।

১) Recovery Code
- ব্যবহারকারী লগইন অবস্থায় Account Security / Creator-Admin Recovery Code প্যানেলে বর্তমান পাসওয়ার্ড দিয়ে পুনরায় নিশ্চিত করবেন।
- সিস্টেম ১০টি উচ্চ-এনট্রপি, একবার-ব্যবহারযোগ্য কোড তৈরি করবে।
- প্রতিটি কোডের salted hash-ই শুধু ডেটাবেজে থাকবে; plaintext কোড কেবল তৈরির মুহূর্তে একবার দেখানো হবে।
- ব্যবহারকারী কোডগুলো অফলাইনে নিরাপদে সংরক্ষণ করবেন; চ্যাট, ফোন বা অন্য কারও সঙ্গে শেয়ার করবেন না।
- পুনরায় Generate/Rotate করলে আগের অব্যবহৃত কোড বাতিল হবে।
- সঠিক কোড দিয়ে পাসওয়ার্ড পরিবর্তন হলে কোডটি সঙ্গে সঙ্গে ব্যবহৃত হিসেবে চিহ্নিত হবে এবং সব সক্রিয় সেশন বাতিল হবে।

২) Recovery Code না থাকলে Creator/Admin সহায়তা
- লগইন স্ক্রিনের Recovery থেকে নিবন্ধিত মোবাইল নম্বর দিয়ে সহায়তার অনুরোধ জমা হবে।
- প্রকাশ্য উত্তরে কোনো অ্যাকাউন্ট আছে কি না প্রকাশ করা যাবে না।
- Creator/Admin পরিচয় যাচাই করবেন; শুধু নাম, ফোন নম্বর বা প্রকাশ্য তথ্য যথেষ্ট প্রমাণ নয়।
- Customer/Worker/Provider/Shop Owner/Staff-এর ক্ষেত্রে অনুমোদিত Admin যাচাই করতে পারেন; Manager/Admin/Super Admin-এর ক্ষেত্রে Creator অনুমোদন আবশ্যক।
- কেউ নিজের Recovery অনুরোধ নিজে অনুমোদন করতে পারবেন না।
- Creator-এর অ্যাকাউন্টে আলাদা break-glass মালিকানা যাচাই দরকার; Creator নিজে নিজেকে অনুমোদন করবেন না।
- নিরাপদ যাচাইকৃত handoff ছাড়া অস্থায়ী পাসওয়ার্ড বা reset token চ্যাট/ফোনে প্রকাশ করা যাবে না।

৩) পাসওয়ার্ড ও সেশন নিরাপত্তা
- নতুন পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হবে।
- সফল reset-এর পর সব active session/refresh token বাতিল হবে; নতুন পাসওয়ার্ড দিয়ে পুনরায় login করতে হবে।
- পুরোনো বা নতুন পাসওয়ার্ড Admin/Creator/AI-কে দেখানো যাবে না।

৪) AI Assistant-এর নিয়ম
- AI কেবল প্রক্রিয়া ব্যাখ্যা ও সঠিক স্ক্রিনে নির্দেশনা দেবে।
- AI কখনো password, Recovery Code, reset link/token বা পরিচয়পত্র চাইবে না।
- AI পরিচয় যাচাই, অনুমোদন, reset grant তৈরি বা পাসওয়ার্ড পরিবর্তন করতে পারবে না।
- Creator Private Notes-এর কোনো তথ্য AI Knowledge Base-এ যুক্ত বা শেয়ার করা যাবে না।

৫) কঠোর নিষেধাজ্ঞা
- SMS/Email/Phone OTP, mock OTP বা OTP provider ব্যবহার করা যাবে না।
- বিদ্যমান ব্যক্তিগত নোট মুছে/প্রতিস্থাপন করা যাবে না; নতুন তথ্য সবসময় আলাদা নতুন নোট হিসেবে যোগ করতে হবে।

বাস্তবায়ন অবস্থা: Preview branch-এ Recovery Code API, লগইন ফর্ম, Creator/Admin কোড প্যানেল এবং AI-এর নিরাপদ নির্দেশনা যোগ করা হয়েছে। Creator/Admin মানব-সহায়তা অনুমোদন workflow, Creator break-glass recovery, সকল account role-এর security UI এবং পূর্ণ acceptance/build/Preview deployment পরীক্ষা এখনো আলাদাভাবে সম্পন্ন ও যাচাই করতে হবে।`;
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await api.createPrivateNote({ title: noteTitle, content: noteContent });
      setItems((old) => [result.item, ...old]); setSelectedId(result.item.id);
      setTitle(result.item.title); setContent(result.item.content);
      setMessage('নতুন Password Recovery নোট যোগ হয়েছে। আগের কোনো নোট পরিবর্তন করা হয়নি।');
    } catch (err) { setError(err instanceof Error ? err.message : 'নতুন নোট যোগ করা যায়নি।'); }
    finally { setBusy(false); }
  }

  async function importMasterReadmeNotes() {
    const sourceNotes = [
      {
        title: 'Master README — Section 31: Profile Linking ও Creator Private Notes',
        content: `## ৩১. Registration & Profile Linking + Creator Private Notes Addendum (2026-12-05)

এই Addendum-এ Admin/Creator কর্তৃক আগে থেকে তৈরি Provider/Worker/Shop Profile এবং পরবর্তীতে সংশ্লিষ্ট ব্যক্তির Self Registration-এর মধ্যে নিরাপদ সংযোগের নিয়ম, Duplicate Prevention এবং Creator-এর একান্ত ব্যক্তিগত নোটের Requirement নির্ধারণ করা হলো। আগের কোনো Requirement বাতিল বা প্রতিস্থাপন করা হচ্ছে না।

### ৩১.১ পরিচয় ও ID-এর পার্থক্য
- **User ID** হলো Login Account-এর স্থায়ী পরিচয়; Mobile Number + Password দিয়ে Login হবে। OTP সম্পূর্ণ নিষিদ্ধ থাকবে।
- **Provider ID** হলো Worker/Person/Shop/Service Profile-এর স্থায়ী পরিচয়। এটি Login User ID থেকে আলাদা।
- Admin/Creator কোনো Profile তৈরি করলেই তার জন্য স্বয়ংক্রিয় Login Account তৈরি হয়েছে—এমন ধরে নেওয়া যাবে না। Profile-টি শুরুতে unclaimed/pending_claim অবস্থায় থাকতে পারে এবং কোনো Login User-এর সঙ্গে Link নাও থাকতে পারে।
- Profile তৈরি, Claim বা Ownership Transfer-এর সময় Provider ID কখনো পরিবর্তন বা পুনর্ব্যবহার করা যাবে না।

### ৩১.২ Registration & Profile Linking Workflow
1. Admin/Creator প্রয়োজনীয় Worker/Person/Shop Profile তৈরি করবেন; Profile-এর নিজস্ব Provider ID থাকবে।
2. সংশ্লিষ্ট ব্যক্তি Mobile Number + Password দিয়ে Self Registration করবেন। একই normalized Mobile Number-এ দ্বিতীয় Login Account তৈরি করা যাবে না।
3. Registration-এর পরে সিস্টেম একই normalized Mobile Number-এর সঙ্গে মিলে এমন unclaimed Profile খুঁজবে।
4. সম্ভাব্য Profile পাওয়া গেলে ব্যবহারকারীকে Claim Request দেখাতে হবে; শুধু নম্বর মিলে গেলেই স্বয়ংক্রিয়ভাবে Link করা যাবে না।
5. একাধিক Profile মিলে গেলে কোনোটি অনুমান করে Link করা যাবে না; Admin/Creator Review Queue-তে পাঠাতে হবে।
6. Phone Number OTP দিয়ে যাচাই করা হয় না; তাই শুধু নম্বর মিলে গেলেই Ownership প্রমাণ হয় না। Claim-এর আগে Admin/Creator-এর যাচাই ও অনুমোদন আবশ্যক।
7. অনুমোদনের পরে বিদ্যমান Profile-এর userId নতুন Login Account-এর ID-তে Link হবে; Provider ID, ছবি, ঠিকানা, Category, Skills, Booking, Quotation, Review, Rating, Map Coordinates, Verification ও Audit History অক্ষত থাকবে। নতুন Duplicate Profile তৈরি করা যাবে না।
8. Claim Pending, Approved, Rejected, Reopened এবং Ownership Transferred—প্রতিটি অবস্থার সময়, সিদ্ধান্তদাতা ও কারণ সংরক্ষণ করতে হবে।
9. একই User Account একাধিক অনুমোদিত Shop/Worker Profile পরিচালনা করতে পারবে; প্রতিটি Profile-এর Provider ID আলাদা ও স্থায়ী থাকবে।
10. Shared Phone, একই নম্বরের একাধিক শাখা, নম্বর পরিবর্তন/পুনর্ব্যবহার বা বিরোধপূর্ণ মালিকানা থাকলে Auto Claim নিষিদ্ধ; Manual Review আবশ্যক।

### ৩১.৩ Duplicate Prevention ও Ownership Safeguards
- Mobile Number normalize করে Database-level unique constraint বা concurrency-safe uniqueness check প্রয়োগ করতে হবে।
- Registration, Admin-created account এবং Claim approval—সব পথেই duplicate check কার্যকর হতে হবে।
- Existing Account থাকলে নতুন Account নয়; নিরাপদ Login/Recovery এবং Profile Claim flow দেখাতে হবে।
- Profile ID ও User ID কখনো একই পরিচয় হিসেবে ব্যবহার করা যাবে না।
- Client request থেকে পাঠানো role, userId, ownerId, verified বা approval status বিশ্বাস করা যাবে না; Server-side authenticated identity ও RBAC দিয়ে নির্ধারণ করতে হবে।
- Customer/Provider নিজে নিজের Role Admin/Super Admin করতে পারবেন না।
- Claim/Ownership Change-এর আগে ও পরে Audit Log রাখতে হবে; Password, Session Token বা Private Note Content Audit Log-এ লেখা যাবে না।
- কোনো Claim/Link ব্যর্থ হলে আগের Profile/Booking/Quotation/Review/Data মুছে বা Duplicate করে সমাধান করা যাবে না।

### ৩১.৪ Creator-এর একান্ত ব্যক্তিগত Notes / Documents
সফটওয়্যারে Creator-এর জন্য আলাদা **আমার ব্যক্তিগত নোট (Private Notes)** Workspace যুক্ত করতে হবে। এটি সাধারণ Notice, Shared Documents, Admin Notes বা Public File Manager-এর অংশ হবে না।

**ব্যবহারযোগ্যতা**
- নতুন Note/Document তৈরি, শিরোনাম ও বিষয়বস্তু লেখা।
- Note দেখা, সম্পাদনা, সংযোজন, অংশ বাদ দেওয়া, Save/Update ও Delete।
- একাধিক Note তৈরি, তালিকা/সার্চ এবং সর্বশেষ Update-এর সময় দেখা।
- Save-এর আগে/পরে স্পষ্ট অবস্থা, Unsaved Changes সতর্কতা ও Delete Confirmation।
- মোবাইল-উপযোগী Editor; বাংলা ও ইংরেজি লেখা সমর্থন।

**একান্ত গোপনীয়তা ও অনুমতি**
- প্রতিটি Note নির্দিষ্ট Creator Account-এর immutable ownerUserId-এর সঙ্গে যুক্ত থাকবে।
- কেবল সেই Owner Creator Account Note List/Content Read, Create, Update ও Delete করতে পারবে। অন্য Admin, অন্য Super Admin/Creator, Customer, Provider, Worker, Shop Owner, Staff বা Public User—কেউ দেখতে বা পরিবর্তন করতে পারবে না।
- শুধু UI থেকে লুকানো যথেষ্ট নয়: প্রতিটি API Request-এ Server-side Authentication এবং Owner ID যাচাই বাধ্যতামূলক। ID অনুমান, Request Body পরিবর্তন বা Direct API Call দিয়েও অন্যের Note পড়া যাবে না।
- Note Content Public Search, Marketplace Search, AI Assistant Context, Notification, Shared Admin Dashboard, Export বা অন্য User API Response-এ প্রকাশ করা যাবে না।
- Note Content Application Log, Analytics Event বা Audit Log-এ রাখা যাবে না। Audit Log-এ কেবল Note ID, Action, Owner ও Timestamp-এর মতো ন্যূনতম Metadata রাখা যেতে পারে।
- Database/Backup-এ Note Content Encryption-at-Rest এবং TLS-সহ নিরাপদ পরিবহন নিশ্চিত করতে হবে; Encryption Key Source Code/GitHub-এ নয়, Server Secret Store-এ থাকবে। Key অনুপস্থিত থাকলে Plaintext Fallback করা যাবে না।
- Note Delete করলে সংশ্লিষ্ট Owner-এর Note মুছে যাবে; অন্য কোনো User-এর Note বা Marketplace Data প্রভাবিত হবে না।
- Creator Account Suspended/Deleted হলে অন্য Account-এ নীরবে Note Transfer করা যাবে না।

### ৩১.৫ Acceptance Tests
| ID | Acceptance Test | Expected Result |
|---|---|---|
| RPL-001 | একই normalized Mobile Number দিয়ে দ্বিতীয় Registration | Duplicate Account প্রত্যাখ্যাত |
| RPL-002 | আগে তৈরি Unclaimed Profile-এর একই নম্বর দিয়ে Registration | Claim Suggestion; Auto-Link নয় |
| RPL-003 | একাধিক সম্ভাব্য Profile | Manual Review; ভুল Profile Link নয় |
| RPL-004 | Claim Approval | Existing Provider ID ও সব সম্পর্কিত Data অক্ষত রেখে User ID Link |
| RPL-005 | Shared/Unverified Phone | শুধু নম্বরের ভিত্তিতে Ownership Approval নয় |
| RPL-006 | একই User-এর একাধিক অনুমোদিত Profile | পৃথক Provider ID-সহ সব Profile পরিচালনা সম্ভব |
| PNOTE-001 | Owner Note Create/Read/Update/Delete | Owner-এর জন্য সব CRUD কাজ করে |
| PNOTE-002 | অন্য Admin/Super Admin দিয়ে Note API Access | HTTP 403/404; কোনো Content প্রকাশ নয় |
| PNOTE-003 | Customer/Provider/Shop User দিয়ে Note API Access | HTTP 401/403; কোনো Content প্রকাশ নয় |
| PNOTE-004 | Note ID বদলে Direct API/IDOR চেষ্টা | Access Denied; অন্য Note অক্ষত |
| PNOTE-005 | AI/Search/Notification/Logs-এ Note Content খোঁজা | কোনো Private Content Leak নয় |
| PNOTE-006 | Mobile Editor, Save, Reload | Saved Content অক্ষত ও সম্পাদনাযোগ্য |
| PNOTE-007 | Encryption Secret অনুপস্থিত | নিরাপদ Error; Plaintext Save নয় |
| PNOTE-008 | Owner Delete | শুধু Owner-এর নির্বাচিত Note Delete |

### ৩১.৬ বাস্তবায়ন ও যাচাইয়ের সীমা
এই Requirement Documentation-এ যুক্ত হওয়া মানেই Registration Linking বা Private Notes UI/API বাস্তবায়িত হয়েছে—এমন নয়। বাস্তবায়নের পরে Server-side authorization, Database persistence, Encryption, IDOR, Cross-role isolation, Mobile UI এবং Reload/Restart persistence পরীক্ষা করে Evidence-সহ PASS/FAIL/PARTIAL/NOT TESTED জানাতে হবে। Preview-first নিয়ম বজায় থাকবে; Main/Production/PRINT CHARU পরিবর্তন করা যাবে না।

বিস্তারিত Specification: docs/REGISTRATION_PROFILE_LINKING_PRIVATE_NOTES_ADDENDUM_v1.0_BN.md`
      },
      {
        title: 'Master README — Section 32.20: OTP-বিহীন Password Recovery',
        content: `## ৩২.২০ OTP-বিহীন নিরাপদ Password Recovery

- Login-এ **“পাসওয়ার্ড ভুলে গেছেন?”** প্রবেশপথ থাকবে; বর্তমান Mobile Number + Password Login অপরিবর্তিত থাকবে এবং কোনো SMS/Email/Phone/Mock OTP বা OTP Provider/API যোগ করা যাবে না।
- ব্যবহারকারী Account তৈরি/প্রথম Login-এর পর ১০টি Cryptographically Random, High-Entropy, Single-use Recovery Code তৈরি ও একবার দেখতে পারবেন; PDF/Print করে অফলাইনে নিরাপদে রাখার নির্দেশনা থাকবে। কোড না বানালেও অ্যাকাউন্ট ব্যবহার বন্ধ হবে না।
- Recovery Code-এর Plaintext কেবল তৈরির সময় দেখানো হবে; Server/Database-এ শুধু Strong Salted Hash থাকবে। Admin/Creator/AI/Support কেউ কোড দেখতে বা উদ্ধার করতে পারবে না। প্রতিটি কোড একবারে atomically consume হবে; authenticated user current password দিয়ে re-authenticate করে code rotate করলে আগের সব unused code revoke হবে।
- কোড না থাকলে ব্যবহারকারী registered mobile/account identifier দিয়ে Human-assisted Recovery Request করবেন। Public response account enumeration ঠেকাতে generic হবে; rate-limit ও brute-force protection বাধ্যতামূলক।
- Request একটি restricted **Password Recovery Inbox**-এ যাবে; Creator Control Panel এবং অনুমোদিত Admin Dashboard-এ masked mobile, stable User ID, account/role, request time, status, assigned reviewer ও audit history দেখা যাবে। Password/hash, Recovery Code, reset token বা session token কখনো দেখানো যাবে না।
- Customer/Worker/Person Provider/Shop Owner/Staff-এর পরিচয় স্বাধীনভাবে যাচাইয়ের পর Authorized Admin অনুমোদন করতে পারবেন; Creator oversight/override থাকবে। Manager/Admin/Super Admin-এর Recovery-তে Creator Approval বাধ্যতামূলক; কোনো Admin নিজের Recovery নিজে অনুমোদন করতে পারবেন না।
- Creator Account Recovery আলাদা break-glass ownership verification পদ্ধতিতে হবে; Creator নিজে নিজের Recovery approve করতে পারবেন না। নিরাপদ যাচাই/ডেলিভারি চ্যানেল না থাকলে supervised independently authenticated handoff ছাড়া কোনো temporary password বা reset secret দেওয়া যাবে না।
- অনুমোদনের পর স্বল্পমেয়াদি, single-use, নির্দিষ্ট User-bound reset grant/link দেওয়া হবে; token-এর hash-ই সংরক্ষণ, expiry ও use-এর পর invalidation বাধ্যতামূলক। এটি OTP নয় এবং numeric verification code হিসেবে SMS/Email-এ পাঠানো যাবে না।
- Password Reset সফল হলে সব active session/refresh token revoke হবে; নতুন password দিয়ে পুনরায় Login করতে হবে। Password hashing, password policy, rate limit, CSRF/session security এবং নিরাপদ notification বজায় থাকবে।
- Recovery Inbox Status: Submitted, Under Review, Need More Evidence, Approved, Rejected, Expired, Completed, Cancelled। প্রতিটি view/assignment/verification/decision/reset-এর actor, target User ID, timestamp, outcome ও correlation ID Audit Log-এ থাকবে; secret বা identity document content log করা যাবে না।
- AI Assistant-কে এই অনুমোদিত Recovery Policy, FAQ ও Versioned Documentation দিয়ে train/index করতে হবে; Documentation update হলে controlled re-index করতে হবে। AI দুই পদ্ধতি ব্যাখ্যা ও UI navigation-এ সাহায্য করবে, কিন্তু Password/Recovery Code/Reset Token/Identity Document চাইবে না, account existence প্রকাশ করবে না, Recovery approve বা Password reset করবে না, RBAC bypass করবে না।
- **Privacy Boundary:** Creator-এর Private Notes/Private Documents (Section 31.4) AI Knowledge Base বা সাধারণ AI Context-এ কখনো যাবে না। এই Recovery Policy একটি অনুমোদিত non-private project specification; শুধু এই নথি/FAQ AI-তে index করা যাবে, ব্যক্তিগত নোটের সম্পূর্ণ কনটেন্ট নয়।
- UI: Login recovery link; “Recovery Code আছে” / “Creator/Admin সহায়তা প্রয়োজন”; secure code entry; status tracking; Security Settings-এ Generate/Show once/Download/Print/Rotate/Revoke; Recovery Inbox-এর verification checklist ও audit history। Mobile-first Bangla UI বাধ্যতামূলক।
- Preview Acceptance Test-এ code generation/hash-only storage/one-time use/rotation, generic error/account enumeration, rate limit, reset grant expiry, session revocation, role approval matrix, Creator break-glass, tenant isolation, audit secrecy, AI boundary, OTP absence, database persistence, mobile UI, reload/restart ও regression test PASS/FAIL/PARTIAL/NOT TESTED evidence-সহ যাচাই করতে হবে।
- বাস্তব implementation না হওয়া পর্যন্ত এটিকে **Requirement / Implementation Pending** হিসেবে গণ্য করতে হবে; README-তে যুক্ত হওয়া বা AI index করা Feature Complete হওয়ার প্রমাণ নয়।

**বর্তমান Implementation Status — 2026-12-10: PARTIAL.** Recovery Code generation/hash storage/one-time reset, generic human-assisted request এবং restricted Admin Inbox source-এ আছে। Admin workflow-এ reviewer assignment, Under Review/Need More Evidence/Approve/Reject, independent verification method + note, Admin Account-এর জন্য Creator/Super Admin approval, ১৫ মিনিটের single-use Reset Grant (শুধু hash storage) এবং সফল reset-এ সব active session revoke যুক্ত হয়েছে। Grant plaintext শুধু অনুমোদিত reviewer-কে একবার দেখানো হয় এবং স্বাধীনভাবে যাচাইকৃত ব্যক্তিকে নিরাপদ সরাসরি handoff করতে হবে; SMS/Email/Chat নয়। Request Status Tracking Token আলাদাভাবে hash করে সংরক্ষণ করা হয়; একই generic response ও decoy tracking record দিয়ে account enumeration এড়ানো হয়। Creator/Super Admin নিজের recovery অ্যাপের মধ্যে অনুমোদিত নয়—আলাদা break-glass verification প্রয়োজন। **এখনও PARTIAL:** Creator break-glass handoff, AI knowledge indexing, full status-history/audit UX এবং বাস্তব Preview E2E/security tests বাকি। তাই Password Recovery-কে Feature Complete বলা যাবে না.

বিস্তারিত Specification: docs/PASSWORD_RECOVERY_SPEC_OTP_FREE_BN_EN.md`
      }
    ];
    setBusy(true); setError(''); setMessage('');
    try {
      const added: PrivateNote[] = [];
      const skipped: string[] = [];
      for (const note of sourceNotes) {
        if (items.some((item) => item.title === note.title)) { skipped.push(note.title); continue; }
        const result = await api.createPrivateNote(note);
        added.push(result.item);
      }
      if (added.length) {
        setItems((old) => [...added, ...old]);
        const first = added[0];
        setSelectedId(first.id); setTitle(first.title); setContent(first.content);
      }
      setMessage(added.length
        ? `Master README থেকে ${added.length}টি নতুন নোট যোগ হয়েছে। ${skipped.length ? 'আগে থাকা নোট পুনরায় কপি করা হয়নি।' : 'আগের কোনো নোট পরিবর্তন করা হয়নি।'}`
        : 'README-এর এই দুইটি নোট আগে থেকেই আছে; নতুন কপি তৈরি করা হয়নি।');
    } catch (err) { setError(err instanceof Error ? err.message : 'README থেকে নোট যোগ করা যায়নি।'); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!selectedId || !window.confirm('এই ব্যক্তিগত নোটটি স্থায়ীভাবে মুছে ফেলবেন?')) return;
    setBusy(true); setError('');
    try { await api.deletePrivateNote(selectedId); setItems((old) => old.filter((item) => item.id !== selectedId)); newNote(); setMessage('নোটটি মুছে ফেলা হয়েছে।'); }
    catch (err) { setError(err instanceof Error ? err.message : 'নোট মুছতে পারেনি।'); }
    finally { setBusy(false); }
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-emerald-700/50 bg-[#0D261D] p-4 sm:p-5 space-y-2">
        <div className="flex items-center gap-2 text-emerald-300"><FileLock2 className="h-5 w-5" /><h2 className="font-bold text-white">আমার ব্যক্তিগত নোট</h2></div>
        <p className="text-xs text-emerald-100/75">শুধু আপনার Creator অ্যাকাউন্টের জন্য। অন্য Admin, Creator বা ব্যবহারকারী এই নোট পড়তে বা সম্পাদনা করতে পারবে না। নোটের বিষয়বস্তু সার্ভারে এনক্রিপ্ট করে রাখা হয়।</p>
      </div>
      <button type="button" disabled={busy} onClick={() => void appendPasswordRecoveryNote()} className="w-full rounded-xl border-2 border-emerald-400 bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-lg disabled:opacity-50">🔐 Password Recovery তথ্য নতুন নোটে যোগ করুন</button>
      <button type="button" disabled={busy} onClick={() => void importMasterReadmeNotes()} className="w-full rounded-xl border border-sky-400/60 bg-sky-950/60 px-4 py-3 text-sm font-bold text-sky-100 disabled:opacity-50">📘 Master README থেকে Section 31 ও 32.20 নোটবুকে কপি করুন</button>
      <button type="button" disabled={busy} onClick={() => void checkEncryptionKeys()} className="w-full rounded-xl border border-amber-400/60 bg-amber-950/40 px-4 py-3 text-sm font-bold text-amber-100 disabled:opacity-50">🔎 পুরোনো নোটের Encryption Key পরীক্ষা করুন</button>
      {keyCheck && <div role="status" className="rounded-xl border border-amber-500/40 bg-amber-950/30 px-4 py-3 text-xs leading-5 text-amber-100"><p className="font-bold">Read-only Key Check — মোট {keyCheck.totalNotes}টি নোট</p>{keyCheck.candidates.map((candidate) => <p key={candidate.keyName}>{candidate.keyName}: {candidate.decryptableCount}/{keyCheck.totalNotes}টি নোট খোলা যায়</p>)}<p className="mt-1 text-amber-200/80">শুধু কী-এর নাম ও খোলা যায় এমন নোটের সংখ্যা দেখানো হয়েছে; কোনো Secret বা নোটের লেখা প্রকাশ করা হয়নি।</p></div>}
      {lockedCount > 0 && <p role="status" className="rounded-xl border border-amber-500/40 bg-amber-950/30 px-4 py-3 text-xs leading-5 text-amber-200">{lockedCount}টি পুরোনো নোটের এনক্রিপশন-কী মেলেনি। নোটগুলো ডেটাবেসে অক্ষত আছে, কিন্তু সঠিক পুরোনো কী ছাড়া খোলা যাবে না। যেসব নোট খোলা যাচ্ছে সেগুলো আলাদাভাবে দেখানো হচ্ছে।</p>}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)] gap-4">
        <aside className="rounded-2xl border border-[#1E4A3A] bg-[#0D261D] p-4 space-y-3">
          <button type="button" onClick={newNote} className="w-full rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-bold text-white inline-flex justify-center items-center gap-2"><Plus className="h-4 w-4" /> নতুন নোট</button>
          <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-emerald-200/60" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="নিজের নোট খুঁজুন" className="w-full rounded-lg border border-[#285943] bg-[#081D16] py-2 pl-9 pr-3 text-sm text-white outline-none" /></div>
          <div className="space-y-1 max-h-[55vh] overflow-auto">
            {filtered.map((item) => <button key={item.id} type="button" onClick={() => { setSelectedId(item.id); setTitle(item.title); setContent(item.content); setMessage(''); setError(''); }} className={`w-full rounded-lg p-3 text-left border ${selectedId === item.id ? 'border-emerald-400 bg-emerald-950/60' : 'border-transparent bg-[#081D16] hover:border-[#285943]'}`}><span className="block truncate text-sm font-semibold text-white">{item.title}</span><span className="mt-1 block text-[11px] text-emerald-100/60">{new Date(item.updatedAt).toLocaleString('bn-BD')}</span></button>)}
            {!filtered.length && <p className="py-5 text-center text-xs text-emerald-100/60">{busy ? 'লোড হচ্ছে…' : 'এখনো কোনো নোট নেই।'}</p>}
          </div>
        </aside>
        <div className="rounded-2xl border border-[#1E4A3A] bg-[#0D261D] p-4 sm:p-5 space-y-3">
          <label className="block text-xs font-semibold text-emerald-100">নোটের শিরোনাম<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={180} placeholder="যেমন: ভবিষ্যৎ কাজের পরিকল্পনা" className="mt-1 w-full rounded-lg border border-[#285943] bg-[#081D16] p-3 text-sm text-white outline-none focus:border-emerald-400" /></label>
          <label className="block text-xs font-semibold text-emerald-100">বিস্তারিত লেখা<textarea value={content} onChange={(e) => setContent(e.target.value)} rows={14} maxLength={100000} placeholder="আপনার ব্যক্তিগত নোট এখানে লিখুন…" className="mt-1 w-full resize-y rounded-lg border border-[#285943] bg-[#081D16] p-3 text-sm leading-6 text-white outline-none focus:border-emerald-400" /></label>
          <div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void save()} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"><Save className="h-4 w-4" /> {busy ? 'সংরক্ষণ হচ্ছে…' : 'সেভ করুন'}</button>{selectedId && <button type="button" disabled={busy} onClick={() => void remove()} className="inline-flex items-center gap-2 rounded-lg border border-rose-500/50 bg-rose-950/40 px-4 py-2.5 text-sm font-semibold text-rose-200 disabled:opacity-50"><Trash2 className="h-4 w-4" /> ডিলিট</button>}</div>
          {message && <p role="status" className="text-xs text-emerald-300">{message}</p>}{error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
        </div>
      </div>
    </section>
  );
}
