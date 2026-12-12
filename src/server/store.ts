import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { normalizeBdPhone } from '../lib/domain';
import type {
  AuditLogEntry,
  BangladeshLocation,
  Booking,
  ComplaintTicket,
  ConversationMessage,
  NoticeItem,
  PasswordResetRequest,
  PasswordResetGrant,
  ProviderProfile,
  ProviderCandidate,
  ProviderClaimRequest,
  Review,
  ServiceCategory,
  ServiceItem,
  SystemConfig,
  UserAccount,
  UserRole,
} from '../lib/types';
import {
  createSeedUsers,
  DEFAULT_SYSTEM_CONFIG,
  SEED_AUDIT_LOGS,
  SEED_BOOKINGS,
  SEED_CATEGORIES,
  SEED_COMPLAINTS,
  SEED_LOCATIONS,
  SEED_MESSAGES,
  SEED_NOTICES,
  SEED_PROVIDERS,
  SEED_REVIEWS,
  SEED_SERVICES,
  type StoredUserRecord,
} from './seedData';
import { auditProtectedRecords } from './protectedRecords';
import type { ManualPaymentRequest } from '../services/payment';

export interface DatabaseState {
  users: StoredUserRecord[];
  locations: BangladeshLocation[];
  categories: ServiceCategory[];
  services: ServiceItem[];
  providers: ProviderProfile[];
  providerCandidates?: ProviderCandidate[];
  providerClaimRequests?: ProviderClaimRequest[];
  bookings: Booking[];
  reviews: Review[];
  messages: ConversationMessage[];
  complaints: ComplaintTicket[];
  auditLogs: AuditLogEntry[];
  notices: NoticeItem[];
  passwordResetRequests: PasswordResetRequest[];
  passwordResetGrants?: PasswordResetGrant[];
  recoveryCodes?: Array<{ id: string; userId: string; salt: string; codeHash: string; createdAt: string; usedAt?: string; revokedAt?: string }>;
  systemConfig: SystemConfig;
  creatorSetupClaimed?: boolean;
  paymentRequests?: ManualPaymentRequest[];
  subscriptions?: Record<string, { planCode: string; expiresAt: string; updatedAt: string; paymentRequestId: string }>;
  privateNotes?: Array<{ id: string; ownerUserId: string; iv: string; tag: string; ciphertext: string; createdAt: string; updatedAt: string }>;
  sessions: Record<
    string,
    {
      userId: string;
      role: UserRole;
      refreshTokenHash: string;
      expiresAt: number;
      revokedAt?: number;
    }
  >;
}

function resolveWritableDataDir(): string {
  const candidates = [
    process.env.DATA_DIR,
    path.resolve(process.cwd(), '.data'),
    path.join(os.tmpdir(), 'seba-bondhu-charu-data'),
  ].filter((p): p is string => Boolean(p));

  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch {
      // Try next candidate
    }
  }
  return os.tmpdir();
}

export function isProductionCleanMode(): boolean {
  return process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_DATA !== 'true';
}

const DATA_DIR = resolveWritableDataDir();
const DB_PATH = path.join(
  DATA_DIR,
  isProductionCleanMode() ? 'seba_bondhu_prod_db.json' : 'seba_bondhu_db.json'
);

const configuredSessionSecret = process.env.SESSION_SECRET?.trim();
if (process.env.NODE_ENV === 'production' && (!configuredSessionSecret || configuredSessionSecret.length < 32)) {
  throw new Error('SESSION_SECRET must be configured with at least 32 characters in production.');
}
const RUNTIME_SECRET = configuredSessionSecret || crypto.randomBytes(32).toString('hex');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function signAccessToken(payload: {
  sessionId: string;
  userId: string;
  role: UserRole;
  exp: number;
}): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', RUNTIME_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAccessToken(token: string): {
  sessionId: string;
  userId: string;
  role: UserRole;
  exp: number;
} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', RUNTIME_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!data || typeof data.userId !== 'string' || typeof data.exp !== 'number') return null;
    if (Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

export function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

/**
 * Reads the current phone-array field when present, otherwise falls back to the
 * legacy phoneNumbers field. The primary number is excluded because older
 * records stored it in both the primary field and the array.
 */
export function normalizeLegacyPhoneNumbers(primaryPhone: string, currentValue: unknown, legacyValue: unknown): string[] {
  const source = Array.isArray(currentValue)
    ? currentValue
    : Array.isArray(legacyValue)
      ? legacyValue
      : [];
  const primary = normalizeBdPhone(primaryPhone).normalized || primaryPhone;
  const result: string[] = [];
  for (const raw of source) {
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const parsed = normalizeBdPhone(raw);
    if (!parsed.valid || !parsed.normalized || parsed.normalized === primary || result.includes(parsed.normalized)) continue;
    result.push(parsed.normalized);
    if (result.length === 4) break;
  }
  return result;
}

export function createInitialDbForEnv(productionClean = isProductionCleanMode()): DatabaseState {
  if (productionClean) {
    return {
      users: [],
      locations: structuredClone(SEED_LOCATIONS),
      categories: structuredClone(SEED_CATEGORIES),
      providerCandidates: [],
      services: structuredClone(SEED_SERVICES),
      providers: [],
      bookings: [],
      reviews: [],
      messages: [],
      complaints: [],
      auditLogs: [],
      notices: [],
      passwordResetRequests: [],
      systemConfig: structuredClone(DEFAULT_SYSTEM_CONFIG),
      creatorSetupClaimed: false,
      sessions: {},
    };
  }

  return {
    users: createSeedUsers(hashPassword),
    locations: structuredClone(SEED_LOCATIONS),
    categories: structuredClone(SEED_CATEGORIES),
    providerCandidates: structuredClone(UTTARA_PROVIDER_CANDIDATES),
    services: structuredClone(SEED_SERVICES),
    providers: structuredClone(SEED_PROVIDERS),
    bookings: structuredClone(SEED_BOOKINGS),
    reviews: structuredClone(SEED_REVIEWS),
    messages: structuredClone(SEED_MESSAGES),
    complaints: structuredClone(SEED_COMPLAINTS),
    auditLogs: structuredClone(SEED_AUDIT_LOGS),
    notices: structuredClone(SEED_NOTICES),
    passwordResetRequests: [],
    systemConfig: structuredClone(DEFAULT_SYSTEM_CONFIG),
    creatorSetupClaimed: false,
    sessions: {},
  };
}

const UTTARA_PROVIDER_CANDIDATES: ProviderCandidate[] = [
  { id: 'cand-uttara-future-net', displayName: 'Future Net Solution', entityKind: 'shop', phone: '09658005000', categoryLabel: 'ইন্টারনেট ও ব্রডব্যান্ড সেবা', address: 'A1 (Lift-3), Plot-31, Garib-E-Newaz Avenue, Sector-11, Uttara, Dhaka-1230', lat: null, lng: null, coordinateAccuracy: 'unknown', source: 'Official business website', sourceUrl: 'https://www.futurenet-bd.com/', status: 'pending_review', notes: 'Uttara sectors 1–18, Diabari, Abdullahpur, Uttarkhan, Dakshinkhan ও Turag-এ সেবা দেওয়ার কথা উল্লেখ আছে। মালিকানা/তথ্য যাচাই বাকি।', createdAt: '2026-12-05T00:00:00.000Z' },
  { id: 'cand-uttara-max-enterprise', displayName: 'Max Enterprise Uttara', entityKind: 'shop', phone: '01735217167', categoryLabel: 'ক্লিনিং, পেস্ট কন্ট্রোল ও ম্যানপাওয়ার', address: 'House-26, Road-16, Sector-14, Uttara, Dhaka-1230', lat: null, lng: null, coordinateAccuracy: 'unknown', source: 'Public business directory', sourceUrl: 'https://bdtalika.com/details/cleaning-services-company-in-bangladesh', status: 'pending_review', notes: 'Deep cleaning, sofa/carpet cleaning, termite control ও manpower service তালিকাভুক্ত। মালিকানা/তথ্য যাচাই বাকি।', createdAt: '2026-12-05T00:00:00.000Z' },
  { id: 'cand-dakshinkhan-rainbow-events', displayName: 'Rainbow Events BD', entityKind: 'shop', phone: '01674444359', categoryLabel: 'ইভেন্ট ও অনুষ্ঠান ব্যবস্থাপনা', address: 'Ashkona Bazar, Dakshinkhan, Dhaka, Bangladesh', lat: null, lng: null, coordinateAccuracy: 'unknown', source: 'Public business directory', sourceUrl: 'https://findinbd.com/dhaka/dakshinkhan', status: 'pending_review', notes: '২০১৩ সাল থেকে ইভেন্ট আয়োজনের তথ্য তালিকাভুক্ত। সুনির্দিষ্ট দোকান GPS পাওয়া যায়নি; মালিকানা যাচাই বাকি।', createdAt: '2026-12-05T00:00:00.000Z' },
  { id: 'cand-uttara-ac-fridge-azampur', displayName: 'Uttara AC/Fridge Service Center', entityKind: 'shop', categoryLabel: 'এসি ও ফ্রিজ মেরামত', address: '218, Moddho Azampur, Dakshinkhan, Uttara, Dhaka-1230', lat: null, lng: null, coordinateAccuracy: 'unknown', source: 'Public business listing', sourceUrl: 'https://www.bizlaza.com/BD/Dhaka/16327-48/genre/187133811318958/Business%2BServices/130', status: 'pending_review', notes: 'প্রকাশ্য তালিকায় সেবা ও ঠিকানা পাওয়া গেছে; ফোন ও মালিকানা যাচাই বাকি।', createdAt: '2026-12-05T00:00:00.000Z' },
  { id: 'cand-uttarkhan-seba-enterprise', displayName: 'Seba Enterprise', entityKind: 'shop', phone: '01621307302', categoryLabel: 'কম্পিউটার ও মোবাইল মেরামত', address: 'Balurmath, Uttarkhan, Dhaka-1230', lat: null, lng: null, coordinateAccuracy: 'unknown', source: 'Local business listing', status: 'pending_review', notes: 'কম্পিউটার ও মোবাইল ফোন মেরামতের দোকান; প্রকাশ্য তালিকায় ৫.০ রেটিং ও ১১৫টি রিভিউ উল্লেখ আছে। মালিকানা ও GPS যাচাই বাকি।', createdAt: '2026-12-05T00:00:00.000Z' },
  { id: 'cand-dakshinkhan-nishat-electric', displayName: 'Nishat Electric & Hardware', entityKind: 'shop', phone: '01712607566', categoryLabel: 'ইলেকট্রিক্যাল/হার্ডওয়্যার/প্লাম্বিং', address: '68 Dewanbari Road, Dewan Para More, Azampur, Dakshin Khan, Dhaka-1230', lat: null, lng: null, coordinateAccuracy: 'unknown', source: 'Local business listing', status: 'pending_review', notes: 'হার্ডওয়্যার, ইলেকট্রিক্যাল ও বাথরুম সাপ্লাই; ইলেকট্রিশিয়ান ও প্লাম্বার সেবাও তালিকাভুক্ত। মালিকানা ও GPS যাচাই বাকি।', createdAt: '2026-12-05T00:00:00.000Z' },
  { id: 'cand-tongi-rs-electric', displayName: 'R.S. Electric', entityKind: 'shop', phone: '01912054947', categoryLabel: 'ইউপিএস ও ইলেকট্রিক মেরামত', address: 'Bonomala Road, Tongi-1710, Gazipur', lat: null, lng: null, coordinateAccuracy: 'unknown', source: 'Local business listing', status: 'pending_review', notes: 'ইউপিএস মেরামত/সার্ভিসিংয়ের উল্লেখ আছে। প্লাস কোড লোকেশনকে এখানে GPS হিসেবে ব্যবহার করা হয়নি; মালিকানা যাচাই বাকি।', createdAt: '2026-12-05T00:00:00.000Z' },
  { id: 'cand-uttarkhan-al-amin-refrigeration', displayName: 'Al-Amin Refrigeration & Electric', entityKind: 'shop', phone: '01927812002', categoryLabel: 'ফ্রিজ/রেফ্রিজারেশন ও ইলেকট্রিক মেরামত', address: 'College Taltola, Mazar, Uttarkhan, Uttara, Dhaka-1230', lat: null, lng: null, coordinateAccuracy: 'unknown', source: 'Local business listing', status: 'pending_review', notes: 'অ্যাপ্লায়েন্স রিপেয়ার সার্ভিস হিসেবে তালিকাভুক্ত; মালিকানা ও GPS যাচাই বাকি।', createdAt: '2026-12-05T00:00:00.000Z' }
];

let cachedState: DatabaseState | null = null;
const databaseUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
let neonSql: ReturnType<typeof neon> | null = null;
let persistenceQueue: Promise<void> = Promise.resolve();
let persistenceFailure: unknown = null;
let persistenceRevision = 0;

function getNeonSql() {
  if (!databaseUrl) throw new Error('DATABASE_URL is required for persistent Preview storage.');
  if (!neonSql) neonSql = neon(databaseUrl);
  return neonSql;
}

export async function initializePersistentStore(): Promise<void> {
  const sql = getNeonSql();
  await sql`CREATE TABLE IF NOT EXISTS public.booking_slot_reservations (
    slot_key TEXT PRIMARY KEY,
    booking_id TEXT NOT NULL,
    expires_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  // Persist the resource dimensions so cross-mode claims can be checked atomically.
  await sql`ALTER TABLE public.booking_slot_reservations
    ADD COLUMN IF NOT EXISTS provider_id TEXT,
    ADD COLUMN IF NOT EXISTS scheduled_date TEXT,
    ADD COLUMN IF NOT EXISTS scheduled_time TEXT,
    ADD COLUMN IF NOT EXISTS service_mode TEXT,
    ADD COLUMN IF NOT EXISTS branch_id TEXT`;
  await sql`CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
    bucket_key TEXT PRIMARY KEY,
    failure_count INTEGER NOT NULL DEFAULT 0,
    window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    lock_until_ms BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  const rows = await sql`SELECT state, revision FROM public.app_state WHERE id = 1` as unknown as Array<Record<string, any>>;
  if (rows.length > 0) {
    cachedState = rows[0].state as DatabaseState;
    persistenceRevision = Number(rows[0].revision || 0);
    if (!cachedState || !Array.isArray(cachedState.users) || !Array.isArray(cachedState.locations)) throw new Error('Neon app_state contains invalid application state; refusing to start.');
    // Preview-only startup guard: verify the Dec 4 protected baseline before any
    // additive seed migration or application write can run. Missing/duplicate
    // protected records stop startup; no automatic restore or deletion occurs.
    const isCanonicalPreview =
      process.env.RENDER_SERVICE_NAME === 'seba-bondhu-charu-preview' ||
      process.env.RENDER_GIT_BRANCH === 'preview/verified-foundation';
    if (isCanonicalPreview) {
      const protectedAudit = auditProtectedRecords(cachedState);
      if (!protectedAudit.ok) {
        throw new Error(`PREVIEW_DATA_SAFETY_GATE_BLOCKED: protected records mismatch: ${JSON.stringify(protectedAudit)}`);
      }
      console.log(`Preview protected-data gate passed: ${protectedAudit.baselineCategoryCount} categories; ${protectedAudit.baselineProviderIdCount} baseline provider IDs (including one documented merge alias).`);
    }
    // Read legacy phoneNumbers arrays without dropping existing contacts or
    // performing a database migration. The normalized aliases stay in memory
    // and are persisted only with the next normal application-state write.
    for (const user of cachedState.users) {
      const legacy = (user as typeof user & { phoneNumbers?: unknown }).phoneNumbers;
      user.mobileNumbers = normalizeLegacyPhoneNumbers(user.phoneNormalized, user.mobileNumbers, legacy);
    }
    for (const provider of cachedState.providers) {
      const legacy = (provider as typeof provider & { phoneNumbers?: unknown }).phoneNumbers;
      provider.additionalPhones = normalizeLegacyPhoneNumbers(provider.phoneNormalized, provider.additionalPhones, legacy);
    }
    const existingCategoryIds = new Set(cachedState.categories.map((category) => category.id));
    const missingSeedCategories = SEED_CATEGORIES.filter((category) => !existingCategoryIds.has(category.id));
    if (missingSeedCategories.length > 0) {
      cachedState.categories.push(...structuredClone(missingSeedCategories));
      persistDb();
      await flushPersistentStore();
      console.log(`Added ${missingSeedCategories.length} new built-in service categories to PostgreSQL.`);
    }
    if (!isProductionCleanMode()) {
      // Additive candidate inbox migration: never modifies existing provider/category records.
      let candidateStateChanged = false;
      if (!Array.isArray(cachedState.providerCandidates)) {
        cachedState.providerCandidates = [];
        candidateStateChanged = true;
      }
      const knownCandidateIds = new Set(cachedState.providerCandidates.map((item) => item.id));
      for (const candidate of UTTARA_PROVIDER_CANDIDATES) {
        if (!knownCandidateIds.has(candidate.id)) {
          cachedState.providerCandidates.push(structuredClone(candidate));
          candidateStateChanged = true;
        }
      }
      if (candidateStateChanged) {
        persistDb();
        await flushPersistentStore();
        console.log('Added new local provider candidates to the admin review inbox.');
      }
  
    }
    console.log(`Neon PostgreSQL state loaded (revision ${persistenceRevision}).`);

    // Add newly introduced built-in locations to an existing Preview database.
    // This is deliberately additive: existing/admin-managed locations are never overwritten or deleted.
    const existingLocationIds = new Set(cachedState.locations.map((location) => location.id));
    const missingSeedLocations = SEED_LOCATIONS.filter((location) => !existingLocationIds.has(location.id));
    if (missingSeedLocations.length > 0) {
      cachedState.locations.push(...structuredClone(missingSeedLocations));
      persistDb();
      await flushPersistentStore();
      console.log(`Added ${missingSeedLocations.length} new built-in locations to PostgreSQL.`);
    }
    return;
  }
  let initialState: DatabaseState;
  if (fs.existsSync(DB_PATH)) {
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf8')) as DatabaseState;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.locations)) throw new Error('Existing JSON database is invalid; refusing to import or replace it.');
    initialState = parsed;
    await sql`INSERT INTO public.app_state_backups (state, revision, backup_reason) VALUES (${JSON.stringify(parsed)}::jsonb, 0, 'pre-neon-json-import')`;
    console.log('Existing JSON database backed up in Neon before import.');
  } else initialState = createInitialDbForEnv();
  await sql`INSERT INTO public.app_state (id, state, revision, updated_at) VALUES (1, ${JSON.stringify(initialState)}::jsonb, 1, NOW()) ON CONFLICT (id) DO NOTHING`;
  const confirmed = await sql`SELECT state, revision FROM public.app_state WHERE id = 1` as unknown as Array<Record<string, any>>;
  if (!confirmed.length) throw new Error('Neon initial state write could not be verified.');
  cachedState = confirmed[0].state as DatabaseState;
  persistenceRevision = Number(confirmed[0].revision || 1);
  console.log(`Neon PostgreSQL initialized (revision ${persistenceRevision}).`);
}

export async function flushPersistentStore(): Promise<void> {
  await persistenceQueue;
  if (persistenceFailure) {
    const failure = persistenceFailure;
    persistenceFailure = null;
    throw failure;
  }
}

export function getDb(): DatabaseState {
  if (cachedState) return cachedState;
  if (databaseUrl) throw new Error('Persistent store has not been initialized; startup must await initializePersistentStore().');
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseState;
      if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.locations)) {
        throw new Error('Database file has an invalid structure.');
      }
      if (!Array.isArray(parsed.notices)) {
        parsed.notices = isProductionCleanMode() ? [] : structuredClone(SEED_NOTICES);
      }
      cachedState = parsed;
      return cachedState;
    } catch (err) {
      console.error('Existing database could not be loaded. Refusing to replace it with an empty database.', err);
      throw new Error('Database load failed. Existing data was preserved; restore or repair the database file before restarting.');
    }
  }
  cachedState = createInitialDbForEnv();
  persistDb();
  return cachedState;
}

export function persistDb(): void {
  if (!cachedState) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(cachedState, null, 2), 'utf8');
    fs.renameSync(tmpPath, DB_PATH);
    if (databaseUrl) {
      const snapshot = JSON.stringify(cachedState);
      // Recover the queue after a failed write so one transient DB error does not
      // permanently block every later save. The newest full-state snapshot heals
      // an earlier failed snapshot when its write succeeds.
      persistenceQueue = persistenceQueue
        .catch((error) => {
          persistenceFailure = error;
        })
        .then(async () => {
          const sql = getNeonSql();
          const nextRevision = persistenceRevision + 1;
          await sql`INSERT INTO public.app_state (id, state, revision, updated_at) VALUES (1, ${snapshot}::jsonb, ${nextRevision}, NOW()) ON CONFLICT (id) DO UPDATE SET state = EXCLUDED.state, revision = EXCLUDED.revision, updated_at = NOW()`;
          persistenceRevision = nextRevision;
          persistenceFailure = null;
        })
        .catch((error) => {
          persistenceFailure = error;
          throw error;
        });
    }
  } catch (err) {
    console.error('CRITICAL: Failed to persist DB file:', err);
    throw new Error('Database write failed. The operation was not safely persisted.');
  }
}

export function sanitizeUser(user: StoredUserRecord): UserAccount {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

export function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
  const db = getDb();
  const fullEntry: AuditLogEntry = {
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  db.auditLogs.unshift(fullEntry);
  // Keep a substantially longer operational history; never silently truncate at 500.
  if (db.auditLogs.length > 10000) {
    db.auditLogs.length = 10000;
  }
  persistDb();
  return fullEntry;
}

// Shared PostgreSQL-backed brute-force protection. The local map is used only by isolated tests/dev without DATABASE_URL.
const loginAttempts = new Map<string, { count: number; lockUntil: number }>();
const recoveryAttempts = new Map<string, number[]>();

export async function checkLoginRateLimit(phoneKey: string): Promise<{ allowed: boolean; retryAfterSec?: number }> {
  if (databaseUrl) {
    const rows = await getNeonSql()`SELECT lock_until_ms FROM public.auth_rate_limits WHERE bucket_key = ${`login:${hashToken(phoneKey)}`} LIMIT 1` as unknown as Array<{ lock_until_ms: string | number | null }>;
    const lockUntil = Number(rows[0]?.lock_until_ms || 0);
    if (lockUntil > Date.now()) return { allowed: false, retryAfterSec: Math.ceil((lockUntil - Date.now()) / 1000) };
    return { allowed: true };
  }
  const rec = loginAttempts.get(phoneKey);
  if (rec?.lockUntil && Date.now() < rec.lockUntil) return { allowed: false, retryAfterSec: Math.ceil((rec.lockUntil - Date.now()) / 1000) };
  if (rec?.lockUntil) loginAttempts.delete(phoneKey);
  return { allowed: true };
}

export async function recordLoginFailure(phoneKey: string): Promise<void> {
  if (databaseUrl) {
    const key = `login:${hashToken(phoneKey)}`;
    const rows = await getNeonSql()`INSERT INTO public.auth_rate_limits (bucket_key, failure_count, window_started_at, lock_until_ms, updated_at)
      VALUES (${key}, 1, NOW(), 0, NOW())
      ON CONFLICT (bucket_key) DO UPDATE SET
        failure_count = CASE WHEN public.auth_rate_limits.window_started_at < NOW() - INTERVAL '15 minutes' THEN 1 ELSE public.auth_rate_limits.failure_count + 1 END,
        window_started_at = CASE WHEN public.auth_rate_limits.window_started_at < NOW() - INTERVAL '15 minutes' THEN NOW() ELSE public.auth_rate_limits.window_started_at END,
        updated_at = NOW()
      RETURNING failure_count` as unknown as Array<{ failure_count: number }>;
    const count = Number(rows[0]?.failure_count || 1);
    const lockMs = count >= 5 ? Math.min(300_000, 15_000 * Math.pow(2, count - 5)) : 0;
    if (lockMs) await getNeonSql()`UPDATE public.auth_rate_limits SET lock_until_ms = ${Date.now() + lockMs}, updated_at = NOW() WHERE bucket_key = ${key}`;
    return;
  }
  const prev = loginAttempts.get(phoneKey) || { count: 0, lockUntil: 0 };
  const nextCount = prev.count + 1;
  const lockMs = nextCount >= 5 ? Math.min(300_000, 15_000 * Math.pow(2, nextCount - 5)) : 0;
  loginAttempts.set(phoneKey, { count: nextCount, lockUntil: lockMs > 0 ? Date.now() + lockMs : 0 });
}

export async function clearLoginFailures(phoneKey: string): Promise<void> {
  if (databaseUrl) {
    await getNeonSql()`DELETE FROM public.auth_rate_limits WHERE bucket_key = ${`login:${hashToken(phoneKey)}`}`;
    return;
  }
  loginAttempts.delete(phoneKey);
}

type BookingSlotResource = {
  providerId: string;
  scheduledDate: string;
  scheduledTime: string;
  serviceMode: 'home' | 'shop';
  selectedBranchId?: string;
};
type LocalSlotReservation = { holdId: string; bookingId?: string; slot: BookingSlotResource };
const localBookingSlotReservations = new Map<string, LocalSlotReservation>();

function bookingSlotKey(slot: BookingSlotResource): string {
  const branchKey = slot.serviceMode === 'shop' && slot.selectedBranchId ? slot.selectedBranchId : '';
  return hashToken([slot.providerId, slot.scheduledDate, slot.scheduledTime, branchKey].join('|'));
}

function bookingSlotsConflict(a: BookingSlotResource, b: BookingSlotResource): boolean {
  if (a.providerId !== b.providerId || a.scheduledDate !== b.scheduledDate || a.scheduledTime !== b.scheduledTime) return false;
  return !(a.serviceMode === 'shop' && b.serviceMode === 'shop' &&
    a.selectedBranchId && b.selectedBranchId && a.selectedBranchId !== b.selectedBranchId);
}

export async function claimBookingSlot(slot: BookingSlotResource, holdId: string): Promise<boolean> {
  const key = bookingSlotKey(slot);
  if (!databaseUrl) {
    if ([...localBookingSlotReservations.values()].some((entry) => bookingSlotsConflict(entry.slot, slot))) return false;
    localBookingSlotReservations.set(key, { holdId, slot });
    return true;
  }
  // A transaction-scoped advisory lock serializes every claim for this provider/date/time,
  // while the predicate preserves independent explicitly identified shop branches.
  const rows = await getNeonSql()`WITH slot_lock AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(hashtextextended(${[slot.providerId, slot.scheduledDate, slot.scheduledTime].join('|')}, 0))
    )
    INSERT INTO public.booking_slot_reservations
      (slot_key, booking_id, expires_at, updated_at, provider_id, scheduled_date, scheduled_time, service_mode, branch_id)
    SELECT ${key}, ${holdId}, NOW() + INTERVAL '5 minutes', NOW(),
      ${slot.providerId}, ${slot.scheduledDate}, ${slot.scheduledTime}, ${slot.serviceMode},
      ${slot.serviceMode === 'shop' ? slot.selectedBranchId || null : null}
    FROM slot_lock
    WHERE NOT EXISTS (
      SELECT 1 FROM public.booking_slot_reservations existing
      WHERE existing.provider_id = ${slot.providerId}
        AND existing.scheduled_date = ${slot.scheduledDate}
        AND existing.scheduled_time = ${slot.scheduledTime}
        AND (existing.expires_at IS NULL OR existing.expires_at > NOW())
        AND NOT (
          ${slot.serviceMode === 'shop'} AND existing.service_mode = 'shop'
          AND ${slot.selectedBranchId || null} IS NOT NULL
          AND existing.branch_id IS NOT NULL
          AND existing.branch_id <> ${slot.selectedBranchId || null}
        )
    )
    ON CONFLICT (slot_key) DO UPDATE SET booking_id = EXCLUDED.booking_id,
      expires_at = EXCLUDED.expires_at, updated_at = NOW(),
      provider_id = EXCLUDED.provider_id, scheduled_date = EXCLUDED.scheduled_date,
      scheduled_time = EXCLUDED.scheduled_time, service_mode = EXCLUDED.service_mode,
      branch_id = EXCLUDED.branch_id
    WHERE public.booking_slot_reservations.expires_at IS NOT NULL
      AND public.booking_slot_reservations.expires_at < NOW()
    RETURNING slot_key` as unknown as Array<{ slot_key: string }>;
  return rows.length > 0;
}

export async function confirmBookingSlot(slot: BookingSlotResource, holdId: string, bookingId: string): Promise<void> {
  const key = bookingSlotKey(slot);
  if (!databaseUrl) {
    const current = localBookingSlotReservations.get(key);
    if (current?.holdId !== holdId) throw new Error('Booking slot reservation was lost before confirmation.');
    localBookingSlotReservations.set(key, { ...current, bookingId });
    return;
  }
  const rows = await getNeonSql()`UPDATE public.booking_slot_reservations SET booking_id = ${bookingId}, expires_at = NULL, updated_at = NOW()
    WHERE slot_key = ${key} AND booking_id = ${holdId} RETURNING slot_key` as unknown as Array<{ slot_key: string }>;
  if (!rows.length) throw new Error('Booking slot reservation was lost before confirmation.');
}

export async function releaseBookingSlot(slot: BookingSlotResource, bookingId?: string): Promise<void> {
  const key = bookingSlotKey(slot);
  if (!databaseUrl) {
    const current = localBookingSlotReservations.get(key);
    if (bookingId ? current?.bookingId === bookingId : Boolean(current && !current.bookingId)) localBookingSlotReservations.delete(key);
    return;
  }
  if (bookingId) {
    await getNeonSql()`DELETE FROM public.booking_slot_reservations WHERE slot_key = ${key} AND booking_id = ${bookingId}`;
  } else {
    await getNeonSql()`DELETE FROM public.booking_slot_reservations WHERE slot_key = ${key} AND expires_at IS NOT NULL`;
  }
}

export async function allowRecoveryRequest(ip: string, phone: string): Promise<boolean> {
  const now = Date.now();
  const keys = [`recovery:ip:${hashToken(ip)}`, `recovery:phone:${hashToken(phone)}`];
  if (databaseUrl) {
    const sql = getNeonSql();
    const rows = await sql`SELECT bucket_key, failure_count, window_started_at FROM public.auth_rate_limits WHERE bucket_key IN (${keys[0]}, ${keys[1]})` as unknown as Array<{ bucket_key: string; failure_count: number; window_started_at: string }>;
    if (rows.some((row) => new Date(row.window_started_at).getTime() > now - 60 * 60 * 1000 && Number(row.failure_count) >= 5)) return false;
    for (const key of keys) await sql`INSERT INTO public.auth_rate_limits (bucket_key, failure_count, window_started_at, lock_until_ms, updated_at)
      VALUES (${key}, 1, NOW(), 0, NOW())
      ON CONFLICT (bucket_key) DO UPDATE SET
        failure_count = CASE WHEN public.auth_rate_limits.window_started_at < NOW() - INTERVAL '1 hour' THEN 1 ELSE public.auth_rate_limits.failure_count + 1 END,
        window_started_at = CASE WHEN public.auth_rate_limits.window_started_at < NOW() - INTERVAL '1 hour' THEN NOW() ELSE public.auth_rate_limits.window_started_at END,
        updated_at = NOW()`;
    return true;
  }
  const recent = keys.map((key) => (recoveryAttempts.get(key) || []).filter((time) => now - time < 60 * 60 * 1000));
  if (recent.some((items) => items.length >= 5)) return false;
  keys.forEach((key, index) => recoveryAttempts.set(key, [...recent[index], now]));
  return true;
}
