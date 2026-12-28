import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import CryptoJS from 'crypto-js';
import { linkPhotoWithSiteTwo } from './signedPhotoUpload.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, '.data');
const COUNTER_FILE_PATH = path.join(DATA_DIR, 'document-counter.json');
const METADATA_FILE_PATH = path.join(DATA_DIR, 'orders-metadata.json');
const OPS_RUNTIME_FILE_PATH = path.join(DATA_DIR, 'ops-runtime.json');

export type StoredOrderStatus = 'Confirmed' | 'Pending' | 'Cancelled' | 'Custom';

export interface StoredOrderMetadataItem {
  id: number;
  orderId: string;
  firstPartyName: string;
  formName: string;
  docDate: string;
  docTime: string;
  timestamp: string;
  totalPrice: string;
  deliveryType: string;
  showStatus: string;
  submissionType: 'form' | 'request';
  orderStatus: StoredOrderStatus;
  customStatusText: string;
  statusUpdatedAt: string;
}

interface OpsRuntimeFileState {
  sessionSigningSecret?: string;
  bootstrapUsername?: string;
  bootstrapPasswordHash?: string;
}

let pgPool: any = null;
let pgBackoffUntil = 0;
let schemaInitPromise: Promise<void> | null = null;
let schemaEnsuredForPool = false;
let inMemoryGlobalDocCount: number | null = null;
let counterLock: Promise<void> = Promise.resolve();
let metadataLock: Promise<void> = Promise.resolve();
let inMemoryMetadataRows: StoredOrderMetadataItem[] | null = null;
let inMemoryRuntimeSecret: string | null = null;
let inMemoryBootstrapCreds: { username: string; passwordHash: string } | null = null;
const loginFailuresByIp = new Map<string, { count: number; resetAt: number }>();

function cleanText(value: unknown, maxLength = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function isPlaceholderEnvValue(val: string): boolean {
  const lower = val.toLowerCase();
  return (
    !val ||
    lower === 'undefined' ||
    lower === 'null' ||
    lower.includes('your-backend.vercel.app') ||
    lower.includes('your_key_here') ||
    lower.includes('your-key-here') ||
    (val.startsWith('<') && val.endsWith('>'))
  );
}

function readFirstEnv(keys: readonly string[]): string {
  for (const key of keys) {
    const raw = process.env[key];
    if (typeof raw !== 'string') continue;
    let cleaned = raw.trim();
    if (
      cleaned.length >= 2 &&
      ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
        (cleaned.startsWith("'") && cleaned.endsWith("'")))
    ) {
      cleaned = cleaned.slice(1, -1).trim();
    }
    if (!isPlaceholderEnvValue(cleaned)) {
      return cleaned;
    }
  }
  return '';
}

export function toByteStringSafeHeaderValue(value: unknown): string {
  if (typeof value !== 'string') return '';
  let out = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff)) {
      out += value[i];
    }
  }
  return out.trim();
}

export function buildByteStringSafeHeaders(
  headers: Record<string, string | undefined | null>
): Record<string, string> {
  const safe: Record<string, string> = {};
  for (const [rawKey, rawVal] of Object.entries(headers)) {
    if (typeof rawVal !== 'string') continue;
    const cleanKey = toByteStringSafeHeaderValue(rawKey).replace(/\s+/g, '');
    if (!cleanKey) continue;
    const cleanVal = toByteStringSafeHeaderValue(rawVal);
    if (cleanVal) {
      safe[cleanKey] = cleanVal;
    }
  }
  return safe;
}

function withCounterLock<T>(task: () => Promise<T>): Promise<T> {
  const run = counterLock.then(task, task);
  counterLock = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function getSafeDbHostLabel(connectionString: string): string {
  try {
    const parsed = new URL(connectionString);
    return parsed.hostname || 'unknown-host';
  } catch {
    return 'configured-host';
  }
}

function isNetworkOrDnsDbError(err: any): boolean {
  const code = String(err?.code || err?.cause?.code || '').toUpperCase();
  const msg = String(err?.message || '').toLowerCase();
  return (
    code === 'ENOTFOUND' ||
    code === 'EAI_AGAIN' ||
    code === 'ECONNREFUSED' ||
    code === 'ETIMEDOUT' ||
    code === 'ENETUNREACH' ||
    code === 'ECONNRESET' ||
    code === 'EHOSTUNREACH' ||
    code === '57P01' ||
    code === '08001' ||
    code === '08006' ||
    msg.includes('enotfound') ||
    msg.includes('timeout') ||
    msg.includes('connection terminated')
  );
}

function resetPostgresPool(backoffMs = 15_000): void {
  const oldPool = pgPool;
  pgPool = null;
  schemaInitPromise = null;
  schemaEnsuredForPool = false;
  if (backoffMs > 0) {
    pgBackoffUntil = Date.now() + backoffMs;
  }
  if (oldPool && typeof oldPool.end === 'function') {
    void oldPool.end().catch(() => {});
  }
}

export function getDatabaseConnectionString(): string {
  return readFirstEnv(['DATABASE_URL']);
}

export async function getPostgresPool(): Promise<any | null> {
  const connectionString = getDatabaseConnectionString();
  if (!connectionString) return null;
  if (Date.now() < pgBackoffUntil) return null;
  if (!pgPool) {
    try {
      const { default: pg } = await import('pg');
      const isLocal =
        connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
      const createdPool = new pg.Pool({
        connectionString,
        max: 10,
        connectionTimeoutMillis: 8000,
        idleTimeoutMillis: 15000,
        allowExitOnIdle: true,
        query_timeout: 8000,
        statement_timeout: 8000,
        ssl: isLocal ? false : { rejectUnauthorized: false }
      });
      createdPool.on('error', (poolErr: any) => {
        const code = poolErr?.code || 'POOL_ERROR';
        console.warn(
          `[Neon Postgres] Idle pool error (${code} on ${getSafeDbHostLabel(connectionString)})`
        );
        resetPostgresPool(isNetworkOrDnsDbError(poolErr) ? 15_000 : 5_000);
      });
      pgPool = createdPool;
    } catch (err: any) {
      console.warn(
        `[Neon Postgres] Failed to initialize pool (${err?.code || 'INIT_ERR'} on ${getSafeDbHostLabel(connectionString)}): ${err?.message || err}`
      );
      pgBackoffUntil = Date.now() + 15_000;
      return null;
    }
  }
  return pgPool;
}

export function isAllowedRemoteEndpoint(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.')
    ) {
      return false;
    }
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

function normalizeWebsiteBTargetUrl(candidate: string): string | null {
  const trimmed = candidate.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  if (!isAllowedRemoteEndpoint(parsed.toString())) return null;

  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  parsed.pathname = cleanPath || '/api/receive-order';
  return parsed.toString();
}

export function getWebsiteBUrl(): string {
  const candidates = [
    'WEBSITE_B_URL',
    'VITE_WEBSITE_B_URL',
    'WEBSITE_B_ORDER_URL',
    'VITE_WEBSITE_B_ORDER_URL',
    'WEBSITE_B_ENDPOINT',
    'VITE_WEBSITE_B_ENDPOINT',
    'WEBSITE_B_API_URL',
    'VITE_WEBSITE_B_API_URL',
    'WEBSITE_B_WEBHOOK_URL',
    'TARGET_WEBSITE_URL'
  ] as const;

  for (const key of candidates) {
    const envUrl = readFirstEnv([key]);
    if (!envUrl) continue;
    const normalized = normalizeWebsiteBTargetUrl(envUrl);
    if (normalized) {
      return normalized;
    }
  }
  return 'https://2nd-bew.vercel.app/api/receive-order';
}

export function getPublicEncryptionKey(): string {
  return readFirstEnv([
    'PUBLIC_KEY',
    'VITE_PUBLIC_KEY',
    'NEXT_PUBLIC_PUBLIC_KEY',
    'ENCRYPTION_PUBLIC_KEY',
    'VITE_ENCRYPTION_PUBLIC_KEY',
    'ENCRYPTION_KEY',
    'VITE_ENCRYPTION_KEY',
    'PUBLIC_ENCRYPTION_KEY',
    'VITE_PUBLIC_ENCRYPTION_KEY',
    'SECOND_PUBLIC_KEY',
    'VITE_SECOND_PUBLIC_KEY'
  ]);
}

export function getHmacSecret(): string {
  return readFirstEnv([
    'WEBSITE_SECRET_KEY',
    'VITE_WEBSITE_SECRET_KEY',
    'WEBSITE_B_SECRET_KEY',
    'VITE_WEBSITE_B_SECRET_KEY',
    'SECRET_KEY',
    'VITE_SECRET_KEY',
    'HMAC_SECRET',
    'HMAC_SECRET_KEY',
    'SIGNING_SECRET',
    'WEBSITE_SIGNING_SECRET',
    'ORDER_SECRET_KEY',
    'API_SECRET_KEY'
  ]);
}

export function getConfiguredNoticeVersion(): string {
  return (
    cleanText(
      process.env.NOTICE_VERSION ||
        process.env.CONSENT_NOTICE_VERSION ||
        process.env.VITE_NOTICE_VERSION ||
        'v1.0',
      40
    ) || 'v1.0'
  );
}

export function formatIstTimestamp(date: Date = new Date()): string {
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
}

export function extractClientIp(
  headers: Record<string, string | string[] | undefined>,
  fallbackIp?: string
): string {
  const forwarded = headers['x-forwarded-for'];
  const firstHop = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
    ? forwarded.split(',')[0]
    : '';
  const realIpHeader = headers['x-real-ip'];
  const realIp = Array.isArray(realIpHeader)
    ? realIpHeader[0]
    : typeof realIpHeader === 'string'
    ? realIpHeader
    : '';
  const raw = firstHop || realIp || fallbackIp || 'unknown';
  return cleanText(String(raw).replace(/^::ffff:/, ''), 120) || 'unknown';
}

export function buildServerConsentMetadata(
  headers: Record<string, string | string[] | undefined>,
  remoteAddress?: string
) {
  const now = new Date();
  return {
    noticeVersion: getConfiguredNoticeVersion(),
    serverTimestampUTC: now.toISOString(),
    serverTimestampIST: formatIstTimestamp(now),
    ipAddress: extractClientIp(headers, remoteAddress)
  };
}

// ---------------------------------------------------------------------------
// Local counter fallback (non-fatal on read-only serverless filesystems)
// ---------------------------------------------------------------------------
function readLocalFileCount(): number {
  if (inMemoryGlobalDocCount !== null) return inMemoryGlobalDocCount;
  try {
    if (fs.existsSync(COUNTER_FILE_PATH)) {
      const raw = fs.readFileSync(COUNTER_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      const count = Number(parsed?.count);
      if (Number.isFinite(count) && count >= 0) {
        inMemoryGlobalDocCount = Math.floor(count);
        return inMemoryGlobalDocCount;
      }
    }
  } catch {
    // Ephemeral / read-only serverless FS fallback
  }
  inMemoryGlobalDocCount = 0;
  return 0;
}

function writeLocalFileCount(nextCount: number): boolean {
  inMemoryGlobalDocCount = nextCount;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(
      COUNTER_FILE_PATH,
      JSON.stringify({ count: nextCount, updatedAt: new Date().toISOString() }, null, 2),
      'utf8'
    );
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Neon PostgreSQL Schema & Atomic Sequential Document Counter (cot_har_<N>)
// ---------------------------------------------------------------------------
async function ensureNeonTables(pool: any): Promise<void> {
  if (schemaEnsuredForPool) return;
  if (!schemaInitPromise) {
    schemaInitPromise = pool
      .query(`
        CREATE TABLE IF NOT EXISTS app_document_counter (
          counter_key TEXT PRIMARY KEY,
          current_count BIGINT NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        INSERT INTO app_document_counter (counter_key, current_count)
        VALUES ('global_cot_har', 0)
        ON CONFLICT (counter_key) DO NOTHING;
        CREATE TABLE IF NOT EXISTS document_id_reservations (
          id BIGSERIAL PRIMARY KEY,
          seq BIGINT NOT NULL UNIQUE,
          document_id TEXT NOT NULL UNIQUE,
          reserved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS form_metadata (
          id SERIAL PRIMARY KEY,
          order_id TEXT,
          first_party_name TEXT,
          form_name TEXT,
          doc_date TEXT,
          doc_time TEXT,
          timestamp TEXT,
          total_price TEXT,
          delivery_type TEXT,
          show_status TEXT NOT NULL DEFAULT 'Form',
          submission_type TEXT NOT NULL DEFAULT 'form',
          order_status TEXT NOT NULL DEFAULT 'Pending',
          custom_status_text TEXT NOT NULL DEFAULT '',
          status_updated_at TIMESTAMPTZ DEFAULT NOW(),
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
        ALTER TABLE form_metadata
          ADD COLUMN IF NOT EXISTS order_id TEXT,
          ADD COLUMN IF NOT EXISTS first_party_name TEXT,
          ADD COLUMN IF NOT EXISTS form_name TEXT,
          ADD COLUMN IF NOT EXISTS doc_date TEXT,
          ADD COLUMN IF NOT EXISTS doc_time TEXT,
          ADD COLUMN IF NOT EXISTS timestamp TEXT,
          ADD COLUMN IF NOT EXISTS total_price TEXT,
          ADD COLUMN IF NOT EXISTS delivery_type TEXT,
          ADD COLUMN IF NOT EXISTS show_status TEXT NOT NULL DEFAULT 'Form',
          ADD COLUMN IF NOT EXISTS submission_type TEXT NOT NULL DEFAULT 'form',
          ADD COLUMN IF NOT EXISTS order_status TEXT NOT NULL DEFAULT 'Pending',
          ADD COLUMN IF NOT EXISTS custom_status_text TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMPTZ DEFAULT NOW();
        CREATE TABLE IF NOT EXISTS ops_runtime_config (
          config_key TEXT PRIMARY KEY,
          config_value TEXT NOT NULL,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
      `)
      .then(() => {
        schemaEnsuredForPool = true;
      })
      .catch((err: any) => {
        schemaInitPromise = null;
        schemaEnsuredForPool = false;
        throw err;
      });
  }
  await schemaInitPromise;
}

export async function getCurrentGlobalDocCount(): Promise<number> {
  const pool = await getPostgresPool();
  if (pool) {
    try {
      await ensureNeonTables(pool);
      const result = await pool.query(
        `SELECT current_count FROM app_document_counter WHERE counter_key = 'global_cot_har';`
      );
      const dbCount = Number(result?.rows?.[0]?.current_count);
      if (Number.isFinite(dbCount) && dbCount >= 0) {
        const floorCount = Math.floor(dbCount);
        inMemoryGlobalDocCount = floorCount;
        return floorCount;
      }
    } catch (err: any) {
      const host = getSafeDbHostLabel(getDatabaseConnectionString());
      console.warn(
        `[Document Counter] Neon DB read failed (${err?.code || 'ERR'} on ${host}): ${err?.message || err}`
      );
      if (isNetworkOrDnsDbError(err)) {
        resetPostgresPool(15_000);
      }
    }
  }

  return await withCounterLock(async () => readLocalFileCount());
}

export async function reserveAtomicGlobalDocId(): Promise<{
  seq: number;
  documentId: string;
  source: 'postgres' | 'local';
}> {
  const pool = await getPostgresPool();
  if (pool) {
    let client: any = null;
    try {
      await ensureNeonTables(pool);
      client = await pool.connect();
      await client.query('BEGIN');
      const updateRes = await client.query(
        `UPDATE app_document_counter
         SET current_count = current_count + 1, updated_at = NOW()
         WHERE counter_key = 'global_cot_har'
         RETURNING current_count;`
      );
      const seq = Math.floor(Number(updateRes?.rows?.[0]?.current_count));
      if (!Number.isFinite(seq) || seq < 1) {
        throw new Error('Atomic sequence update returned invalid counter value');
      }
      const documentId = `cot_har_${seq}`;
      await client.query(
        `INSERT INTO document_id_reservations (seq, document_id)
         VALUES ($1, $2)
         ON CONFLICT (seq) DO NOTHING;`,
        [seq, documentId]
      );
      await client.query('COMMIT');
      inMemoryGlobalDocCount = seq;
      return { seq, documentId, source: 'postgres' };
    } catch (err: any) {
      if (client) {
        try {
          await client.query('ROLLBACK');
        } catch {
          // ignore rollback error
        }
      }
      const host = getSafeDbHostLabel(getDatabaseConnectionString());
      console.warn(
        `[Document Counter] Neon Postgres reserve failed (${err?.code || 'ERR'} on ${host}), switching to local fallback: ${err?.message || err}`
      );
      if (isNetworkOrDnsDbError(err)) {
        resetPostgresPool(15_000);
      }
    } finally {
      if (client) {
        try {
          client.release();
        } catch {
          // ignore release error
        }
      }
    }
  }

  return await withCounterLock(async () => {
    const current = readLocalFileCount();
    const next = current + 1;
    writeLocalFileCount(next);
    return { seq: next, documentId: `cot_har_${next}`, source: 'local' as const };
  });
}

export async function commitOrConfirmGlobalDocId(reservedOrderId?: string): Promise<{
  seq: number;
  documentId: string;
  alreadyReserved: boolean;
}> {
  const trimmed = cleanText(reservedOrderId, 80);
  const match = /^cot_har_(\d+)$/.exec(trimmed);
  if (match) {
    const seq = Number(match[1]);
    if (Number.isFinite(seq) && seq >= 1) {
      const pool = await getPostgresPool();
      if (pool) {
        try {
          await ensureNeonTables(pool);
          const existing = await pool.query(
            `SELECT seq, document_id FROM document_id_reservations WHERE document_id = $1 LIMIT 1;`,
            [trimmed]
          );
          if (existing?.rows?.length > 0) {
            return {
              seq: Number(existing.rows[0].seq),
              documentId: existing.rows[0].document_id,
              alreadyReserved: true
            };
          }
          await pool.query(
            `INSERT INTO document_id_reservations (seq, document_id)
             VALUES ($1, $2)
             ON CONFLICT DO NOTHING;`,
            [seq, trimmed]
          );
          await pool.query(
            `UPDATE app_document_counter
             SET current_count = GREATEST(current_count, $1), updated_at = NOW()
             WHERE counter_key = 'global_cot_har';`,
            [seq]
          );
        } catch (err: any) {
          const host = getSafeDbHostLabel(getDatabaseConnectionString());
          console.warn(
            `[Document Counter] Neon Postgres commit lookup failed (${err?.code || 'ERR'} on ${host}): ${err?.message || err}`
          );
          if (isNetworkOrDnsDbError(err)) {
            resetPostgresPool(15_000);
          }
        }
      }
      return {
        seq,
        documentId: trimmed,
        alreadyReserved: true
      };
    }
  }
  const reserved = await reserveAtomicGlobalDocId();
  return {
    seq: reserved.seq,
    documentId: reserved.documentId,
    alreadyReserved: false
  };
}

// ---------------------------------------------------------------------------
// Website B Relay & Metadata Helpers (Single Combined Order Endpoint)
// ---------------------------------------------------------------------------
export async function processWebsiteBRelay(
  payload: Record<string, any>,
  reqMeta?: {
    headers?: Record<string, string | string[] | undefined>;
    remoteAddress?: string;
  }
): Promise<{
  statusCode: number;
  payload: Record<string, any>;
}> {
  const targetUrl = getWebsiteBUrl();
  if (!isAllowedRemoteEndpoint(targetUrl)) {
    return {
      statusCode: 400,
      payload: {
        success: false,
        deliveredToWebsiteB: false,
        error: 'Configured Website B endpoint is not allowed.'
      }
    };
  }

  const publicKey = getPublicEncryptionKey();
  const secretKey = getHmacSecret();
  if (!publicKey || !secretKey) {
    const missing: string[] = [];
    if (!publicKey) missing.push('encryption key (PUBLIC_KEY / VITE_PUBLIC_KEY)');
    if (!secretKey) missing.push('signing secret (WEBSITE_SECRET_KEY / SECRET_KEY)');
    return {
      statusCode: 503,
      payload: {
        success: false,
        deliveredToWebsiteB: false,
        error: `Server ${missing.join(' and ')} is not configured.`
      }
    };
  }

  const incoming = payload && typeof payload === 'object' ? { ...payload } : {};
  const freshMeta = reqMeta?.headers
    ? buildServerConsentMetadata(reqMeta.headers, reqMeta.remoteAddress)
    : null;

  // Enrich consentProof and Section 2 (Proof of Document) with authoritative server metadata
  const existingConsentProof =
    incoming.consentProof && typeof incoming.consentProof === 'object'
      ? { ...incoming.consentProof }
      : incoming.legalData?.consentProof && typeof incoming.legalData.consentProof === 'object'
      ? { ...incoming.legalData.consentProof }
      : null;

  if (existingConsentProof && freshMeta) {
    existingConsentProof.noticeVersion =
      existingConsentProof.noticeVersion || freshMeta.noticeVersion;
    existingConsentProof.serverTimestampUTC =
      existingConsentProof.serverTimestampUTC || freshMeta.serverTimestampUTC;
    existingConsentProof.serverTimestampIST =
      existingConsentProof.serverTimestampIST || freshMeta.serverTimestampIST;
    existingConsentProof.ipAddress =
      existingConsentProof.ipAddress && existingConsentProof.ipAddress !== 'unknown'
        ? existingConsentProof.ipAddress
        : freshMeta.ipAddress;
  }

  const rawCanonicalLegalData: Record<string, any> =
    incoming.legalData && typeof incoming.legalData === 'object'
      ? { ...incoming.legalData }
      : { ...incoming };

  const rawShowStatus = cleanText(
    incoming.showStatus ||
      rawCanonicalLegalData.showStatus ||
      rawCanonicalLegalData.submissionOverview?.showStatus ||
      incoming.submissionOverview?.showStatus,
    80
  );
  const canonicalLegalData: Record<string, any> = rawShowStatus
    ? { showStatus: rawShowStatus, ...rawCanonicalLegalData }
    : rawCanonicalLegalData;

  if (existingConsentProof) {
    canonicalLegalData.consentProof = existingConsentProof;
    incoming.consentProof = existingConsentProof;
    const enrichProofFields = (fields: any[], proof: Record<string, any>) =>
      fields.map((f: any) => {
        if (!f || typeof f !== 'object') return f;
        const lbl = String(f.rawLabel || f.label || '');
        if (lbl === 'Consent Notice Version' || lbl === 'Notice Version') {
          return { ...f, value: proof.noticeVersion, displayValue: proof.noticeVersion, filled: true };
        }
        if (lbl === 'Server Timestamp (UTC)') {
          const val = proof.serverTimestampUTC || '';
          return { ...f, value: val, displayValue: val || 'Not Recorded', filled: Boolean(val) };
        }
        if (lbl === 'Server Timestamp (IST)') {
          const val = proof.serverTimestampIST || '';
          return { ...f, value: val, displayValue: val || 'Not Recorded', filled: Boolean(val) };
        }
        if (lbl === 'Client IP Address') {
          const val = proof.ipAddress || '';
          return { ...f, value: val, displayValue: val || 'unknown', filled: Boolean(val) };
        }
        return f;
      });

    if (Array.isArray(canonicalLegalData.documentSections)) {
      canonicalLegalData.documentSections = canonicalLegalData.documentSections.map((sec: any) => {
        if (!sec || typeof sec !== 'object') return sec;
        const isProof =
          sec.sectionNumber === 2 ||
          sec.sectionName === 'Proof of Document' ||
          sec.sectionTitle === 'Proof of Document';
        if (!isProof) return sec;
        const updatedProofSummary =
          sec.proofSummary && typeof sec.proofSummary === 'object'
            ? {
                ...sec.proofSummary,
                noticeVersion:
                  sec.proofSummary.noticeVersion || existingConsentProof.noticeVersion,
                serverTimestampUTC:
                  sec.proofSummary.serverTimestampUTC ||
                  existingConsentProof.serverTimestampUTC ||
                  '',
                serverTimestampIST:
                  sec.proofSummary.serverTimestampIST ||
                  existingConsentProof.serverTimestampIST ||
                  '',
                ipAddress:
                  sec.proofSummary.ipAddress && sec.proofSummary.ipAddress !== 'unknown'
                    ? sec.proofSummary.ipAddress
                    : existingConsentProof.ipAddress || 'unknown'
              }
            : sec.proofSummary;
        return {
          ...sec,
          ...(updatedProofSummary ? { proofSummary: updatedProofSummary } : {}),
          ...(Array.isArray(sec.fields)
            ? { fields: enrichProofFields(sec.fields, existingConsentProof) }
            : {})
        };
      });
    } else if (
      canonicalLegalData.documentSections &&
      typeof canonicalLegalData.documentSections === 'object' &&
      canonicalLegalData.documentSections.proofOfDocument &&
      typeof canonicalLegalData.documentSections.proofOfDocument === 'object'
    ) {
      const pod = {
        ...canonicalLegalData.documentSections.proofOfDocument,
        noticeVersion: existingConsentProof.noticeVersion,
        serverTimestampUTC: existingConsentProof.serverTimestampUTC || null,
        serverTimestampIST: existingConsentProof.serverTimestampIST || null,
        ipAddress: existingConsentProof.ipAddress || 'unknown'
      };
      if (Array.isArray(pod.fields)) {
        pod.fields = enrichProofFields(pod.fields, pod);
      }
      canonicalLegalData.documentSections = {
        ...canonicalLegalData.documentSections,
        proofOfDocument: pod
      };
    }
    if (incoming.registrationData && typeof incoming.registrationData === 'object') {
      incoming.registrationData = {
        ...incoming.registrationData,
        consentProof: existingConsentProof
      };
    }
    if (incoming.legal_data && typeof incoming.legal_data === 'object') {
      incoming.legal_data = {
        ...incoming.legal_data,
        consentProof: existingConsentProof
      };
    }
    if (incoming.registration_data && typeof incoming.registration_data === 'object') {
      incoming.registration_data = {
        ...incoming.registration_data,
        consentProof: existingConsentProof
      };
    }
  }

  // Enrich reference-only photoAnnexureLog & Section 3 (no image binaries, no base64, no secrets)
  const rawPhotoAnnexure =
    incoming.photoAnnexureLog && typeof incoming.photoAnnexureLog === 'object'
      ? incoming.photoAnnexureLog
      : canonicalLegalData.photoAnnexureLog && typeof canonicalLegalData.photoAnnexureLog === 'object'
      ? canonicalLegalData.photoAnnexureLog
      : null;

  if (rawPhotoAnnexure && Array.isArray(rawPhotoAnnexure.photos) && rawPhotoAnnexure.photos.length > 0) {
    const resolvedOrderId = cleanText(
      incoming.orderId ||
        rawPhotoAnnexure.orderId ||
        canonicalLegalData.submissionOverview?.orderId,
      120
    );
    const safePhotos = await Promise.all(
      rawPhotoAnnexure.photos
        .filter((p: any) => p && typeof p === 'object')
        .map(async (p: any) => {
          const publicId = cleanText(p.public_id || p.publicId || p.assetRef, 260);
          const resourceType = cleanText(p.resource_type || 'image', 24) || 'image';
          const deliveryType = cleanText(p.type || 'authenticated', 32) || 'authenticated';
          const bytes = Number.isFinite(Number(p.bytes ?? p.sizeBytes))
            ? Number(p.bytes ?? p.sizeBytes)
            : 0;
          const format = cleanText(p.format, 16);
          const uploadedAt = cleanText(p.uploaded_at || p.uploadedAtISO, 60);
          const slotLabel = cleanText(p.slotLabel, 120) || 'Device Photo';
          const sha256 = cleanText(p.sha256, 80);

          let linked = Boolean(p.linked);
          if (!linked && resolvedOrderId && publicId) {
            const linkResult = await linkPhotoWithSiteTwo({
              orderId: resolvedOrderId,
              public_id: publicId,
              resource_type: resourceType,
              type: deliveryType,
              bytes,
              format,
              uploaded_at: uploadedAt || new Date().toISOString(),
              slotLabel,
              sessionId: cleanText(rawPhotoAnnexure.sessionId, 120),
              deviceCategory: cleanText(rawPhotoAnnexure.deviceCategory, 120),
              sha256
            });
            linked = linkResult.linked;
          }

          return {
            slotLabel,
            isCustom: Boolean(p.isCustom),
            publicId,
            public_id: publicId,
            assetRef: cleanText(p.assetRef || publicId, 260),
            resource_type: resourceType,
            type: deliveryType,
            fileName: cleanText(p.fileName, 120),
            mimeType: cleanText(p.mimeType, 40),
            format,
            bytes,
            sizeBytes: bytes,
            sha256,
            uploaded_at: uploadedAt,
            uploadedAtISO: uploadedAt,
            linked
          };
        })
    );

    const sanitizedAnnexureLog = {
      orderId: resolvedOrderId,
      sessionId: cleanText(rawPhotoAnnexure.sessionId, 120),
      deviceCategory: cleanText(rawPhotoAnnexure.deviceCategory, 120),
      partyName: cleanText(rawPhotoAnnexure.partyName, 160),
      wantsPhotoAnnexure: 'yes' as const,
      hindiDeclarationText: cleanText(rawPhotoAnnexure.hindiDeclarationText, 1000),
      declarations: Array.isArray(rawPhotoAnnexure.declarations)
        ? rawPhotoAnnexure.declarations.map((d: any) => ({
            id: cleanText(d?.id, 80),
            statement: cleanText(d?.statement, 1000),
            status: d?.status === 'Accepted' ? 'Accepted' : 'Not Accepted'
          }))
        : [],
      photoCount: safePhotos.length,
      photos: safePhotos,
      clientTimestamp: cleanText(rawPhotoAnnexure.clientTimestamp, 60),
      serverTimestampUTC: freshMeta?.serverTimestampUTC || cleanText(rawPhotoAnnexure.serverTimestampUTC, 60),
      serverTimestampIST: freshMeta?.serverTimestampIST || cleanText(rawPhotoAnnexure.serverTimestampIST, 80),
      ipAddress: freshMeta?.ipAddress || cleanText(rawPhotoAnnexure.ipAddress, 120) || 'unknown',
      userAgent: cleanText(rawPhotoAnnexure.userAgent, 300)
    };

    canonicalLegalData.photoAnnexureLog = sanitizedAnnexureLog;
    incoming.photoAnnexureLog = sanitizedAnnexureLog;

    if (Array.isArray(canonicalLegalData.documentSections)) {
      canonicalLegalData.documentSections = canonicalLegalData.documentSections.map((sec: any) => {
        if (!sec || typeof sec !== 'object') return sec;
        const isAnnexure =
          sec.sectionNumber === 3 ||
          sec.sectionName === 'Annexure Photo Evidence Log' ||
          sec.sectionTitle === 'Annexure Photo Evidence Log';
        if (!isAnnexure || !Array.isArray(sec.fields)) return sec;
        return {
          ...sec,
          fields: sec.fields.map((f: any) => {
            if (!f || typeof f !== 'object') return f;
            const lbl = String(f.rawLabel || f.label || '');
            if (lbl === 'Order ID') {
              return { ...f, value: resolvedOrderId, displayValue: resolvedOrderId, filled: Boolean(resolvedOrderId) };
            }
            if (lbl === 'Server Timestamp (UTC)') {
              return { ...f, value: sanitizedAnnexureLog.serverTimestampUTC, displayValue: sanitizedAnnexureLog.serverTimestampUTC || 'Not Recorded', filled: Boolean(sanitizedAnnexureLog.serverTimestampUTC) };
            }
            if (lbl === 'Server Timestamp (IST)') {
              return { ...f, value: sanitizedAnnexureLog.serverTimestampIST, displayValue: sanitizedAnnexureLog.serverTimestampIST || 'Not Recorded', filled: Boolean(sanitizedAnnexureLog.serverTimestampIST) };
            }
            if (lbl === 'Client IP Address') {
              return { ...f, value: sanitizedAnnexureLog.ipAddress, displayValue: sanitizedAnnexureLog.ipAddress, filled: Boolean(sanitizedAnnexureLog.ipAddress) };
            }
            return f;
          })
        };
      });
    }

    // Store metadata-only audit log entry (never stores photo bytes, base64, signatures, or tokens)
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const auditPath = path.join(DATA_DIR, 'photo-annexure-audit.jsonl');
      fs.appendFileSync(auditPath, `${JSON.stringify(sanitizedAnnexureLog)}\n`, 'utf8');
    } catch {
      // Non-fatal on read-only serverless filesystems
    }
  }

  // Single-pass server-side AES-256 encryption + HMAC-SHA256 signature
  const encryptedPayload = CryptoJS.AES.encrypt(
    JSON.stringify(canonicalLegalData),
    publicKey
  ).toString();
  const signature = crypto
    .createHmac('sha256', secretKey)
    .update(encryptedPayload)
    .digest('hex');

  const finalRelayBody: Record<string, any> = {
    ...(rawShowStatus ? { showStatus: rawShowStatus } : {}),
    ...incoming,
    legalData: canonicalLegalData,
    encryptedPayload,
    signature,
    timestamp: incoming.timestamp || new Date().toISOString()
  };

function unwrapErrorCauseChain(err: any): {
  name: string;
  code: string;
  message: string;
  causeCode: string;
  causeMessage: string;
} {
  const name = cleanText(err?.name, 80) || 'Error';
  const code = cleanText(err?.code, 80);
  const message = cleanText(err?.message, 200);
  let cur = err?.cause;
  let depth = 0;
  let causeCode = '';
  let causeMessage = '';
  while (cur && depth < 4) {
    if (!causeCode && cur?.code) causeCode = cleanText(String(cur.code), 80);
    if (!causeMessage && cur?.message) causeMessage = cleanText(String(cur.message), 200);
    cur = cur?.cause;
    depth++;
  }
  return { name, code, message, causeCode, causeMessage };
}

function getWebsiteBRelayTimeoutMs(): number {
  const raw = readFirstEnv(['WEBSITE_B_TIMEOUT_MS']);
  if (raw) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 15_000) {
      return Math.min(Math.floor(parsed), 55_000);
    }
  }
  return 50_000;
}

function isTransientRelayFetchError(err: any): boolean {
  const info = unwrapErrorCauseChain(err);
  const combined = `${info.name} ${info.code} ${info.causeCode} ${info.message} ${info.causeMessage}`.toUpperCase();
  return (
    combined.includes('TIMEOUTERROR') ||
    combined.includes('UND_ERR_HEADERS_TIMEOUT') ||
    combined.includes('UND_ERR_BODY_TIMEOUT') ||
    combined.includes('ECONNRESET') ||
    combined.includes('EAI_AGAIN') ||
    combined.includes('ETIMEDOUT') ||
    combined.includes('UND_ERR_CONNECT_TIMEOUT') ||
    combined.includes('UND_ERR_SOCKET')
  );
}

function describeRelayFetchError(
  err: any,
  targetUrl: string,
  timeoutBudgetMs = 50_000
): {
  publicMessage: string;
  logContext: Record<string, string>;
} {
  let targetHost = 'unknown-host';
  let targetPath = '';
  try {
    const parsed = new URL(targetUrl);
    targetHost = parsed.hostname;
    targetPath = parsed.pathname;
  } catch {
    // ignore
  }
  const info = unwrapErrorCauseChain(err);
  const effectiveCode = info.causeCode || info.code;
  const effectiveMsg = info.causeMessage || info.message;

  const timeoutSec = Math.round(timeoutBudgetMs / 1000);
  let publicMessage = `Failed to reach Website B (${targetHost})`;
  if (info.name === 'TimeoutError' || info.name === 'AbortError' || effectiveCode === 'UND_ERR_HEADERS_TIMEOUT' || effectiveCode === 'UND_ERR_CONNECT_TIMEOUT') {
    publicMessage = `Request to Website B (${targetHost}) timed out after ${timeoutSec}s`;
  } else if (effectiveCode || (effectiveMsg && effectiveMsg.toLowerCase() !== 'fetch failed')) {
    const parts = [effectiveCode, effectiveMsg].filter(Boolean).join(': ');
    publicMessage = `Website B connection error on ${targetHost} (${parts})`;
  } else if (effectiveMsg) {
    publicMessage = `Website B connection error on ${targetHost} (${effectiveMsg})`;
  }

  return {
    publicMessage: cleanText(publicMessage, 240),
    logContext: {
      targetHost,
      targetPath,
      name: info.name,
      code: info.code || effectiveCode || 'NONE',
      message: info.message || 'unknown',
      causeMessage: info.causeMessage || ''
    }
  };
}

  const outboundHeaders = buildByteStringSafeHeaders({
    'Content-Type': 'application/json',
    website_secret_key: secretKey,
    'x-hmac-signature': signature,
    'x-submission-signature': signature
  });
  const outboundBody = JSON.stringify(finalRelayBody);

  try {
    let targetParsed: URL;
    try {
      targetParsed = new URL(targetUrl);
    } catch {
      return {
        statusCode: 400,
        payload: {
          success: false,
          deliveredToWebsiteB: false,
          error: 'Configured Website B endpoint URL is invalid.'
        }
      };
    }

    if (targetParsed.protocol !== 'https:' && targetParsed.protocol !== 'http:') {
      return {
        statusCode: 400,
        payload: {
          success: false,
          deliveredToWebsiteB: false,
          error: 'Configured Website B endpoint protocol must be http or https.'
        }
      };
    }

    const rawReqHost = Array.isArray(reqMeta?.headers?.['x-forwarded-host'])
      ? reqMeta?.headers?.['x-forwarded-host'][0]
      : reqMeta?.headers?.['x-forwarded-host'] || reqMeta?.headers?.host || '';
    const cleanReqHost = cleanText(String(rawReqHost).split(':')[0], 150).toLowerCase();
    if (cleanReqHost && targetParsed.hostname.toLowerCase() === cleanReqHost) {
      return {
        statusCode: 500,
        payload: {
          success: false,
          deliveredToWebsiteB: false,
          error: `Website B URL (${targetParsed.hostname}) points to the current server host; configure WEBSITE_B_URL to the Website B receiver endpoint.`
        }
      };
    }

    const totalTimeoutBudgetMs = getWebsiteBRelayTimeoutMs();
    const relayDeadlineMs = Date.now() + totalTimeoutBudgetMs;
    const firstAttemptTimeoutMs = Math.min(35_000, totalTimeoutBudgetMs);

    let upstreamRes: Response;
    try {
      upstreamRes = await fetch(targetParsed.toString(), {
        method: 'POST',
        headers: outboundHeaders,
        body: outboundBody,
        signal: AbortSignal.timeout(firstAttemptTimeoutMs)
      });
    } catch (firstErr: any) {
      const remainingMs = relayDeadlineMs - Date.now();
      if (!isTransientRelayFetchError(firstErr) || remainingMs < 8_000) {
        throw firstErr;
      }
      await new Promise((r) => setTimeout(r, 500));
      const retryTimeoutMs = Math.min(35_000, Math.max(8_000, relayDeadlineMs - Date.now()));
      upstreamRes = await fetch(targetParsed.toString(), {
        method: 'POST',
        headers: outboundHeaders,
        body: outboundBody,
        signal: AbortSignal.timeout(retryTimeoutMs)
      });
    }

    const rawUpstreamText = await upstreamRes.text().catch(() => '');
    let upstreamData: any = null;
    if (rawUpstreamText) {
      try {
        upstreamData = JSON.parse(rawUpstreamText);
      } catch {
        upstreamData = null;
      }
    }

    let upstreamError: string | undefined;
    if (!upstreamRes.ok) {
      const extractedMsg = cleanText(
        upstreamData?.error ||
          upstreamData?.message ||
          (!rawUpstreamText.trim().startsWith('<') ? rawUpstreamText : ''),
        200
      );
      upstreamError = extractedMsg
        ? `Website B (${targetParsed.hostname}) HTTP ${upstreamRes.status}: ${extractedMsg}`
        : `Website B (${targetParsed.hostname}) returned HTTP ${upstreamRes.status}`;
      console.error('[Website B Relay Upstream Error]:', {
        status: upstreamRes.status,
        targetHost: targetParsed.hostname,
        targetPath: targetParsed.pathname,
        error: upstreamError
      });
    }

    return {
      statusCode: upstreamRes.status,
      payload: {
        success: upstreamRes.ok,
        deliveredToWebsiteB: upstreamRes.ok,
        status: upstreamRes.status,
        targetUrl: targetParsed.toString(),
        ...(upstreamError ? { error: upstreamError } : {}),
        upstreamResponse: upstreamData,
        orderId: finalRelayBody.orderId || finalRelayBody.metadata?.orderId,
        timestamp: finalRelayBody.timestamp
      }
    };
  } catch (err: any) {
    const diagnosed = describeRelayFetchError(err, targetUrl, getWebsiteBRelayTimeoutMs());
    console.error('[Website B Relay Fetch Error]:', diagnosed.logContext);
    return {
      statusCode: 502,
      payload: {
        success: false,
        deliveredToWebsiteB: false,
        targetUrl,
        error: diagnosed.publicMessage
      }
    };
  }
}

function withMetadataLock<T>(task: () => Promise<T>): Promise<T> {
  const run = metadataLock.then(task, task);
  metadataLock = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function normalizeStoredOrderStatus(raw: unknown): StoredOrderStatus {
  const val = cleanText(raw, 40);
  if (val === 'Confirmed' || val === 'Pending' || val === 'Cancelled' || val === 'Custom') {
    return val;
  }
  return 'Pending';
}

function resolveMetadataShowStatusAndType(params: {
  rawShowStatus?: unknown;
  rawSubmissionType?: unknown;
  deliveryType?: string;
  formName?: string;
}): { showStatus: string; submissionType: 'form' | 'request' } {
  const cleanShow = cleanText(params.rawShowStatus, 60);
  const cleanType = cleanText(params.rawSubmissionType, 20).toLowerCase();
  if (cleanShow === 'Request 1-Hour Callback') {
    return { showStatus: 'Request 1-Hour Callback', submissionType: 'request' };
  }
  if (cleanShow === 'Request') {
    return { showStatus: 'Request', submissionType: 'request' };
  }
  if (cleanShow === 'Form') {
    return { showStatus: 'Form', submissionType: 'form' };
  }
  if (cleanType === 'request') {
    return { showStatus: 'Request', submissionType: 'request' };
  }
  const deliveryLower = (params.deliveryType || '').toLowerCase();
  const formLower = (params.formName || '').toLowerCase();
  if (deliveryLower.includes('1-hour callback') || formLower.includes('1-hour callback')) {
    return { showStatus: 'Request 1-Hour Callback', submissionType: 'request' };
  }
  if (deliveryLower.includes('service consultation') || deliveryLower.includes('callback request')) {
    return { showStatus: 'Request', submissionType: 'request' };
  }
  return { showStatus: 'Form', submissionType: 'form' };
}

function readLocalMetadataRows(): StoredOrderMetadataItem[] {
  if (inMemoryMetadataRows !== null) return inMemoryMetadataRows;
  try {
    if (fs.existsSync(METADATA_FILE_PATH)) {
      const raw = fs.readFileSync(METADATA_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        inMemoryMetadataRows = parsed
          .filter((item) => item && typeof item === 'object')
          .map((item, idx) => {
            const formName = cleanText(item.formName, 200) || 'Legal Agreement';
            const deliveryType = cleanText(item.deliveryType, 80) || 'Digital Copy';
            const { showStatus, submissionType } = resolveMetadataShowStatusAndType({
              rawShowStatus: item.showStatus,
              rawSubmissionType: item.submissionType,
              deliveryType,
              formName
            });
            return {
              id: Number.isFinite(Number(item.id)) ? Number(item.id) : idx + 1,
              orderId: cleanText(item.orderId, 60),
              firstPartyName: cleanText(item.firstPartyName, 150) || 'Applicant',
              formName,
              docDate: cleanText(item.docDate, 40),
              docTime: cleanText(item.docTime, 40),
              timestamp: cleanText(item.timestamp, 60),
              totalPrice: cleanText(String(item.totalPrice ?? '0'), 40),
              deliveryType,
              showStatus,
              submissionType,
              orderStatus: normalizeStoredOrderStatus(item.orderStatus),
              customStatusText: cleanText(item.customStatusText, 280),
              statusUpdatedAt: cleanText(item.statusUpdatedAt, 60) || cleanText(item.timestamp, 60)
            };
          });
        return inMemoryMetadataRows;
      }
    }
  } catch {
    // Non-fatal fallback
  }
  inMemoryMetadataRows = [];
  return inMemoryMetadataRows;
}

function writeLocalMetadataRows(rows: StoredOrderMetadataItem[]): void {
  const capped = rows.slice(0, 300);
  inMemoryMetadataRows = capped;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(METADATA_FILE_PATH, JSON.stringify(capped, null, 2), 'utf8');
  } catch {
    // Read-only FS fallback remains in memory
  }
}

function upsertLocalMetadataRow(entry: Omit<StoredOrderMetadataItem, 'id'>): StoredOrderMetadataItem {
  const rows = [...readLocalMetadataRows()];
  const existingIdx = entry.orderId
    ? rows.findIndex((r) => r.orderId === entry.orderId)
    : -1;
  if (existingIdx >= 0) {
    const existing = rows[existingIdx];
    const updated: StoredOrderMetadataItem = {
      ...existing,
      firstPartyName: entry.firstPartyName || existing.firstPartyName,
      formName: entry.formName || existing.formName,
      docDate: entry.docDate || existing.docDate,
      docTime: entry.docTime || existing.docTime,
      timestamp: entry.timestamp || existing.timestamp,
      totalPrice: entry.totalPrice || existing.totalPrice,
      deliveryType: entry.deliveryType || existing.deliveryType,
      showStatus: entry.showStatus || existing.showStatus,
      submissionType: entry.submissionType || existing.submissionType
    };
    rows[existingIdx] = updated;
    writeLocalMetadataRows(rows);
    return updated;
  }
  const nextId = rows.reduce((maxId, r) => Math.max(maxId, r.id), 0) + 1;
  const created: StoredOrderMetadataItem = { ...entry, id: nextId };
  rows.unshift(created);
  writeLocalMetadataRows(rows);
  return created;
}

export async function processOrdersMetadata(body: Record<string, any>): Promise<{
  statusCode: number;
  payload: Record<string, any>;
}> {
  // Strictly extract ONLY lightweight basic metadata fields (no sensitive legal payloads or consent dumps)
  const rawTimestamp = cleanText(body?.timestamp, 60);
  const parsedDate = rawTimestamp ? new Date(rawTimestamp) : new Date();
  const validDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

  const cleanTimestamp = validDate.toISOString();
  const cleanDocDate =
    cleanText(body?.docDate, 40) ||
    validDate.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  const cleanDocTime =
    cleanText(body?.docTime, 40) ||
    validDate.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  const cleanFirstParty = cleanText(body?.firstPartyName, 150) || 'Applicant';
  const cleanFormName = cleanText(body?.formName, 200) || 'Legal Agreement';
  const cleanTotalPrice = cleanText(String(body?.totalPrice ?? '0'), 40);
  const cleanOrderId = cleanText(body?.orderId, 60);
  const cleanDeliveryType =
    cleanText(body?.deliveryType || body?.natureOfDelivery, 80) || 'Digital Copy';
  const { showStatus: cleanShowStatus, submissionType: cleanSubmissionType } =
    resolveMetadataShowStatusAndType({
      rawShowStatus: body?.showStatus,
      rawSubmissionType: body?.submissionType,
      deliveryType: cleanDeliveryType,
      formName: cleanFormName
    });

  await withMetadataLock(async () => {
    upsertLocalMetadataRow({
      orderId: cleanOrderId,
      firstPartyName: cleanFirstParty,
      formName: cleanFormName,
      docDate: cleanDocDate,
      docTime: cleanDocTime,
      timestamp: cleanTimestamp,
      totalPrice: cleanTotalPrice,
      deliveryType: cleanDeliveryType,
      showStatus: cleanShowStatus,
      submissionType: cleanSubmissionType,
      orderStatus: 'Pending',
      customStatusText: '',
      statusUpdatedAt: cleanTimestamp
    });
  });

  const pool = await getPostgresPool();
  let storedInDatabase = false;

  if (pool) {
    try {
      await ensureNeonTables(pool);
      const existingRes = cleanOrderId
        ? await pool.query(
            `SELECT id FROM form_metadata WHERE order_id = $1 ORDER BY id DESC LIMIT 1;`,
            [cleanOrderId]
          )
        : null;

      if (existingRes && existingRes.rows && existingRes.rows.length > 0) {
        await pool.query(
          `UPDATE form_metadata
           SET first_party_name = $2,
               form_name = $3,
               doc_date = $4,
               doc_time = $5,
               timestamp = $6,
               total_price = $7,
               delivery_type = $8,
               show_status = $9,
               submission_type = $10
           WHERE id = $1;`,
          [
            existingRes.rows[0].id,
            cleanFirstParty,
            cleanFormName,
            cleanDocDate,
            cleanDocTime,
            cleanTimestamp,
            cleanTotalPrice,
            cleanDeliveryType,
            cleanShowStatus,
            cleanSubmissionType
          ]
        );
      } else {
        await pool.query(
          `INSERT INTO form_metadata (order_id, first_party_name, form_name, doc_date, doc_time, timestamp, total_price, delivery_type, show_status, submission_type, order_status, custom_status_text, status_updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'Pending', '', NOW());`,
          [
            cleanOrderId,
            cleanFirstParty,
            cleanFormName,
            cleanDocDate,
            cleanDocTime,
            cleanTimestamp,
            cleanTotalPrice,
            cleanDeliveryType,
            cleanShowStatus,
            cleanSubmissionType
          ]
        );
      }
      storedInDatabase = true;
    } catch (dbError: any) {
      const host = getSafeDbHostLabel(getDatabaseConnectionString());
      console.warn(
        `[Neon DB Error] Could not insert metadata (${dbError?.code || 'ERR'} on ${host}), using non-persistent fallback: ${dbError?.message || dbError}`
      );
      if (isNetworkOrDnsDbError(dbError)) {
        resetPostgresPool(15_000);
      }
      storedInDatabase = false;
    }
  }

  return {
    statusCode: 200,
    payload: {
      success: true,
      storedInDatabase,
      metadata: {
        orderId: cleanOrderId,
        firstPartyName: cleanFirstParty,
        formName: cleanFormName,
        docDate: cleanDocDate,
        docTime: cleanDocTime,
        timestamp: cleanTimestamp,
        totalPrice: cleanTotalPrice,
        deliveryType: cleanDeliveryType,
        showStatus: cleanShowStatus,
        submissionType: cleanSubmissionType
      }
    }
  };
}

// ---------------------------------------------------------------------------
// Discreet Order Operations Auth, Status Sync & Workspace Endpoints
// ---------------------------------------------------------------------------
function readOpsRuntimeFile(): OpsRuntimeFileState {
  try {
    if (fs.existsSync(OPS_RUNTIME_FILE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(OPS_RUNTIME_FILE_PATH, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        return parsed as OpsRuntimeFileState;
      }
    }
  } catch {
    // ignore
  }
  return {};
}

function writeOpsRuntimeFile(patch: Partial<OpsRuntimeFileState>): void {
  try {
    const current = readOpsRuntimeFile();
    const next = { ...current, ...patch };
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(OPS_RUNTIME_FILE_PATH, JSON.stringify(next, null, 2), 'utf8');
  } catch {
    // Non-fatal on read-only serverless FS
  }
}

async function readOpsConfigValue(key: string): Promise<string | null> {
  const pool = await getPostgresPool();
  if (pool) {
    try {
      await ensureNeonTables(pool);
      const res = await pool.query(
        `SELECT config_value FROM ops_runtime_config WHERE config_key = $1 LIMIT 1;`,
        [key]
      );
      if (res?.rows?.[0]?.config_value) {
        return String(res.rows[0].config_value);
      }
    } catch (err: any) {
      if (isNetworkOrDnsDbError(err)) {
        resetPostgresPool(15_000);
      }
    }
  }
  const local = readOpsRuntimeFile();
  if (key === 'session_signing_secret' && local.sessionSigningSecret) {
    return local.sessionSigningSecret;
  }
  if (key === 'bootstrap_credentials' && local.bootstrapUsername && local.bootstrapPasswordHash) {
    return JSON.stringify({
      username: local.bootstrapUsername,
      passwordHash: local.bootstrapPasswordHash
    });
  }
  return null;
}

async function writeOpsConfigValue(key: string, value: string): Promise<void> {
  const pool = await getPostgresPool();
  if (pool) {
    try {
      await ensureNeonTables(pool);
      await pool.query(
        `INSERT INTO ops_runtime_config (config_key, config_value, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (config_key) DO UPDATE SET config_value = EXCLUDED.config_value, updated_at = NOW();`,
        [key, value]
      );
    } catch (err: any) {
      if (isNetworkOrDnsDbError(err)) {
        resetPostgresPool(15_000);
      }
    }
  }
  if (key === 'session_signing_secret') {
    writeOpsRuntimeFile({ sessionSigningSecret: value });
  } else if (key === 'bootstrap_credentials') {
    try {
      const parsed = JSON.parse(value);
      writeOpsRuntimeFile({
        bootstrapUsername: parsed.username,
        bootstrapPasswordHash: parsed.passwordHash
      });
    } catch {
      // ignore
    }
  }
}

async function getSessionSigningSecret(): Promise<string> {
  const envSecret = readFirstEnv(['SESSION_SECRET', 'OPS_SESSION_SECRET']);
  if (envSecret && envSecret.length >= 16) return envSecret;

  if (inMemoryRuntimeSecret) return inMemoryRuntimeSecret;

  const stored = await readOpsConfigValue('session_signing_secret');
  if (stored && stored.length >= 32) {
    inMemoryRuntimeSecret = stored;
    return stored;
  }

  const generated = crypto.randomBytes(32).toString('hex');
  inMemoryRuntimeSecret = generated;
  await writeOpsConfigValue('session_signing_secret', generated);
  return generated;
}

function timingSafeSha256Equal(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hb = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(ha, hb);
}

function hashScryptPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

async function getConfiguredCredentialsMode(): Promise<
  | { mode: 'env'; username: string; password: string }
  | { mode: 'bootstrap'; username: string; passwordHash: string }
  | { mode: 'unconfigured' }
> {
  const envUser = readFirstEnv(['ADMIN_USERNAME']);
  const envPass = readFirstEnv(['ADMIN_PASSWORD']);
  if (envUser && envPass) {
    return { mode: 'env', username: envUser, password: envPass };
  }

  if (inMemoryBootstrapCreds) {
    return {
      mode: 'bootstrap',
      username: inMemoryBootstrapCreds.username,
      passwordHash: inMemoryBootstrapCreds.passwordHash
    };
  }

  const stored = await readOpsConfigValue('bootstrap_credentials');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (parsed?.username && parsed?.passwordHash) {
        inMemoryBootstrapCreds = {
          username: String(parsed.username),
          passwordHash: String(parsed.passwordHash)
        };
        return {
          mode: 'bootstrap',
          username: inMemoryBootstrapCreds.username,
          passwordHash: inMemoryBootstrapCreds.passwordHash
        };
      }
    } catch {
      // ignore invalid JSON
    }
  }

  return { mode: 'unconfigured' };
}

async function signOpsToken(username: string): Promise<{ token: string; expiresAt: number }> {
  const secret = await getSessionSigningSecret();
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 8 * 60 * 60; // 8 hours
  const payloadB64 = Buffer.from(
    JSON.stringify({ sub: username, iat, exp, v: 1 }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  return { token: `${payloadB64}.${sig}`, expiresAt: exp * 1000 };
}

async function verifyOpsBearerToken(
  authHeaderRaw: string | string[] | undefined
): Promise<{ valid: boolean; username?: string }> {
  const headerStr = Array.isArray(authHeaderRaw)
    ? authHeaderRaw[0] || ''
    : typeof authHeaderRaw === 'string'
    ? authHeaderRaw
    : '';
  const match = /^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(headerStr.trim());
  if (!match) return { valid: false };
  const [payloadB64, sigB64] = match[1].split('.');
  if (!payloadB64 || !sigB64) return { valid: false };

  const secret = await getSessionSigningSecret();
  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  if (!timingSafeSha256Equal(sigB64, expectedSig)) {
    return { valid: false };
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    const nowSec = Math.floor(Date.now() / 1000);
    if (!decoded || typeof decoded.sub !== 'string' || typeof decoded.exp !== 'number') {
      return { valid: false };
    }
    if (decoded.exp < nowSec) {
      return { valid: false };
    }
    return { valid: true, username: decoded.sub };
  } catch {
    return { valid: false };
  }
}

function isSameOriginMutationAllowed(headers?: Record<string, string | string[] | undefined>): boolean {
  if (!headers) return true;
  const hostHeader = Array.isArray(headers['x-forwarded-host'])
    ? headers['x-forwarded-host'][0]
    : headers['x-forwarded-host'] || headers.host || '';
  const reqHost = cleanText(String(hostHeader), 200).toLowerCase();
  if (!reqHost) return true;

  const originRaw = Array.isArray(headers.origin) ? headers.origin[0] : headers.origin;
  const refererRaw = Array.isArray(headers.referer) ? headers.referer[0] : headers.referer;
  const candidate = originRaw || refererRaw;
  if (!candidate) return true;
  try {
    const parsed = new URL(String(candidate));
    return parsed.host.toLowerCase() === reqHost;
  } catch {
    return false;
  }
}

function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginFailuresByIp.get(ip);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= 10) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const entry = loginFailuresByIp.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginFailuresByIp.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
  if (loginFailuresByIp.size > 2000) {
    const firstKey = loginFailuresByIp.keys().next().value;
    if (firstKey) loginFailuresByIp.delete(firstKey);
  }
}

function clearLoginFailures(ip: string): void {
  loginFailuresByIp.delete(ip);
}

async function listAllOrdersMerged(): Promise<StoredOrderMetadataItem[]> {
  const localRows = readLocalMetadataRows();
  const pool = await getPostgresPool();
  if (!pool) {
    return localRows;
  }

  try {
    await ensureNeonTables(pool);
    const result = await pool.query(
      `SELECT id, order_id, first_party_name, form_name, doc_date, doc_time, timestamp, total_price, delivery_type, show_status, submission_type, order_status, custom_status_text, status_updated_at, created_at
       FROM form_metadata
       ORDER BY id DESC
       LIMIT 300;`
    );
    const byKey = new Map<string, StoredOrderMetadataItem>();
    for (const row of result?.rows || []) {
      const orderId = cleanText(row.order_id, 60) || `row_${row.id}`;
      if (byKey.has(orderId)) continue;
      const formName = cleanText(row.form_name, 200) || 'Legal Agreement';
      const deliveryType = cleanText(row.delivery_type, 80) || 'Digital Copy';
      const { showStatus, submissionType } = resolveMetadataShowStatusAndType({
        rawShowStatus: row.show_status,
        rawSubmissionType: row.submission_type,
        deliveryType,
        formName
      });
      byKey.set(orderId, {
        id: Number(row.id) || 0,
        orderId,
        firstPartyName: cleanText(row.first_party_name, 150) || 'Applicant',
        formName,
        docDate: cleanText(row.doc_date, 40),
        docTime: cleanText(row.doc_time, 40),
        timestamp: cleanText(row.timestamp, 60) || (row.created_at ? new Date(row.created_at).toISOString() : ''),
        totalPrice: cleanText(row.total_price, 40) || '0',
        deliveryType,
        showStatus,
        submissionType,
        orderStatus: normalizeStoredOrderStatus(row.order_status),
        customStatusText: cleanText(row.custom_status_text, 280),
        statusUpdatedAt: row.status_updated_at
          ? new Date(row.status_updated_at).toISOString()
          : cleanText(row.timestamp, 60)
      });
    }
    for (const localRow of localRows) {
      if (localRow.orderId && !byKey.has(localRow.orderId)) {
        byKey.set(localRow.orderId, localRow);
      }
    }
    return Array.from(byKey.values());
  } catch (err: any) {
    if (isNetworkOrDnsDbError(err)) {
      resetPostgresPool(15_000);
    }
    return localRows;
  }
}

async function updateStoredOrderStatus(params: {
  orderId: string;
  orderStatus: StoredOrderStatus;
  customStatusText?: string;
}): Promise<StoredOrderMetadataItem | null> {
  const cleanOrderId = cleanText(params.orderId, 60);
  if (!cleanOrderId) return null;

  const nextStatus = params.orderStatus;
  const nextCustomText =
    nextStatus === 'Custom' ? cleanText(params.customStatusText, 280) : '';
  const nowIso = new Date().toISOString();

  await withMetadataLock(async () => {
    const rows = [...readLocalMetadataRows()];
    const idx = rows.findIndex((r) => r.orderId === cleanOrderId);
    if (idx >= 0) {
      rows[idx] = {
        ...rows[idx],
        orderStatus: nextStatus,
        customStatusText: nextCustomText,
        statusUpdatedAt: nowIso
      };
      writeLocalMetadataRows(rows);
    }
  });

  const pool = await getPostgresPool();
  if (pool) {
    try {
      await ensureNeonTables(pool);
      const updRes = await pool.query(
        `UPDATE form_metadata
         SET order_status = $2,
             custom_status_text = $3,
             status_updated_at = NOW()
         WHERE order_id = $1
         RETURNING id, order_id, first_party_name, form_name, doc_date, doc_time, timestamp, total_price, delivery_type, show_status, submission_type, order_status, custom_status_text, status_updated_at;`,
        [cleanOrderId, nextStatus, nextCustomText]
      );
      if (updRes?.rows?.[0]) {
        const row = updRes.rows[0];
        const formName = cleanText(row.form_name, 200) || 'Legal Agreement';
        const deliveryType = cleanText(row.delivery_type, 80) || 'Digital Copy';
        const { showStatus, submissionType } = resolveMetadataShowStatusAndType({
          rawShowStatus: row.show_status,
          rawSubmissionType: row.submission_type,
          deliveryType,
          formName
        });
        return {
          id: Number(row.id) || 0,
          orderId: cleanText(row.order_id, 60),
          firstPartyName: cleanText(row.first_party_name, 150) || 'Applicant',
          formName,
          docDate: cleanText(row.doc_date, 40),
          docTime: cleanText(row.doc_time, 40),
          timestamp: cleanText(row.timestamp, 60),
          totalPrice: cleanText(row.total_price, 40) || '0',
          deliveryType,
          showStatus,
          submissionType,
          orderStatus: normalizeStoredOrderStatus(row.order_status),
          customStatusText: cleanText(row.custom_status_text, 280),
          statusUpdatedAt: row.status_updated_at
            ? new Date(row.status_updated_at).toISOString()
            : nowIso
        };
      }
    } catch (err: any) {
      if (isNetworkOrDnsDbError(err)) {
        resetPostgresPool(15_000);
      }
    }
  }

  const localUpdated = readLocalMetadataRows().find((r) => r.orderId === cleanOrderId);
  return localUpdated || null;
}

export async function lookupPublicOrderStatuses(orderIdsRaw: unknown): Promise<{
  statuses: Record<
    string,
    {
      orderStatus: StoredOrderStatus;
      customStatusText: string;
      statusUpdatedAt: string;
    }
  >;
}> {
  const cleanIds = Array.isArray(orderIdsRaw)
    ? Array.from(
        new Set(
          orderIdsRaw
            .map((id) => cleanText(id, 60))
            .filter((id) => Boolean(id) && !id.startsWith('row_'))
        )
      ).slice(0, 50)
    : [];

  const statuses: Record<
    string,
    { orderStatus: StoredOrderStatus; customStatusText: string; statusUpdatedAt: string }
  > = {};

  if (cleanIds.length === 0) {
    return { statuses };
  }

  // First fill from local mirror
  for (const row of readLocalMetadataRows()) {
    if (cleanIds.includes(row.orderId)) {
      statuses[row.orderId] = {
        orderStatus: row.orderStatus,
        customStatusText: row.customStatusText,
        statusUpdatedAt: row.statusUpdatedAt
      };
    }
  }

  // Authoritative Neon Postgres lookup
  const pool = await getPostgresPool();
  if (pool) {
    try {
      await ensureNeonTables(pool);
      const res = await pool.query(
        `SELECT DISTINCT ON (order_id) order_id, order_status, custom_status_text, status_updated_at
         FROM form_metadata
         WHERE order_id = ANY($1::text[])
         ORDER BY order_id, id DESC;`,
        [cleanIds]
      );
      for (const row of res?.rows || []) {
        const oid = cleanText(row.order_id, 60);
        if (!oid) continue;
        statuses[oid] = {
          orderStatus: normalizeStoredOrderStatus(row.order_status),
          customStatusText: cleanText(row.custom_status_text, 280),
          statusUpdatedAt: row.status_updated_at
            ? new Date(row.status_updated_at).toISOString()
            : ''
        };
      }
    } catch (err: any) {
      if (isNetworkOrDnsDbError(err)) {
        resetPostgresPool(15_000);
      }
    }
  }

  return { statuses };
}

export async function processOrdersOpsRequest(
  body: Record<string, any>,
  reqMeta?: {
    headers?: Record<string, string | string[] | undefined>;
    remoteAddress?: string;
  }
): Promise<{
  statusCode: number;
  payload: Record<string, any>;
}> {
  const action = cleanText(body?.action, 40);

  // Public scoped dashboard status lookup (only queries caller's own orderIds)
  if (action === 'status-lookup') {
    const result = await lookupPublicOrderStatuses(body?.orderIds);
    return {
      statusCode: 200,
      payload: {
        success: true,
        ...result
      }
    };
  }

  if (!isSameOriginMutationAllowed(reqMeta?.headers)) {
    return {
      statusCode: 403,
      payload: { success: false, error: 'Cross-origin request rejected.' }
    };
  }

  if (action === 'auth-status') {
    const creds = await getConfiguredCredentialsMode();
    return {
      statusCode: 200,
      payload: {
        success: true,
        configured: creds.mode !== 'unconfigured',
        source: creds.mode
      }
    };
  }

  if (action === 'bootstrap-setup') {
    const creds = await getConfiguredCredentialsMode();
    if (creds.mode !== 'unconfigured') {
      return {
        statusCode: 409,
        payload: {
          success: false,
          error: 'Credentials are already configured. Sign in with existing credentials.'
        }
      };
    }
    const username = cleanText(body?.username, 80);
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    if (username.length < 3) {
      return {
        statusCode: 400,
        payload: { success: false, error: 'Username must be at least 3 characters.' }
      };
    }
    if (password.length < 6 || password.length > 128) {
      return {
        statusCode: 400,
        payload: { success: false, error: 'Password must be between 6 and 128 characters.' }
      };
    }
    const passwordHash = hashScryptPassword(password);
    inMemoryBootstrapCreds = { username, passwordHash };
    await writeOpsConfigValue(
      'bootstrap_credentials',
      JSON.stringify({ username, passwordHash })
    );
    const { token, expiresAt } = await signOpsToken(username);
    return {
      statusCode: 200,
      payload: {
        success: true,
        token,
        expiresAt,
        username
      }
    };
  }

  if (action === 'login') {
    const clientIp = extractClientIp(reqMeta?.headers || {}, reqMeta?.remoteAddress);
    const rate = checkLoginRateLimit(clientIp);
    if (!rate.allowed) {
      return {
        statusCode: 429,
        payload: {
          success: false,
          error: `Too many failed attempts. Try again in ${rate.retryAfterSec}s.`
        }
      };
    }

    const creds = await getConfiguredCredentialsMode();
    if (creds.mode === 'unconfigured') {
      return {
        statusCode: 503,
        payload: {
          success: false,
          requiresSetup: true,
          error: 'Server credentials (ADMIN_USERNAME / ADMIN_PASSWORD) are not configured yet.'
        }
      };
    }

    const username = cleanText(body?.username, 80);
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    if (!username || !password) {
      return {
        statusCode: 400,
        payload: { success: false, error: 'Username and password are required.' }
      };
    }

    let valid = false;
    if (creds.mode === 'env') {
      const userMatch = timingSafeSha256Equal(username, creds.username);
      const passMatch = timingSafeSha256Equal(password, creds.password);
      valid = userMatch && passMatch;
    } else {
      const userMatch = timingSafeSha256Equal(username, creds.username);
      const passMatch = verifyScryptPassword(password, creds.passwordHash);
      valid = userMatch && passMatch;
    }

    if (!valid) {
      recordLoginFailure(clientIp);
      return {
        statusCode: 401,
        payload: { success: false, error: 'Invalid username or password.' }
      };
    }

    clearLoginFailures(clientIp);
    const { token, expiresAt } = await signOpsToken(username);
    return {
      statusCode: 200,
      payload: {
        success: true,
        token,
        expiresAt,
        username
      }
    };
  }

  // Protected routes below require verified Bearer session token
  const session = await verifyOpsBearerToken(reqMeta?.headers?.authorization);
  if (!session.valid) {
    return {
      statusCode: 401,
      payload: { success: false, error: 'Unauthorized or expired session. Please sign in again.' }
    };
  }

  if (action === 'list') {
    const orders = await listAllOrdersMerged();
    return {
      statusCode: 200,
      payload: {
        success: true,
        orders
      }
    };
  }

  if (action === 'update-status') {
    const orderId = cleanText(body?.orderId, 60);
    const rawStatus = cleanText(body?.orderStatus, 30);
    const customStatusText = cleanText(body?.customStatusText, 280);

    if (!orderId) {
      return {
        statusCode: 400,
        payload: { success: false, error: 'orderId is required.' }
      };
    }
    if (
      rawStatus !== 'Confirmed' &&
      rawStatus !== 'Pending' &&
      rawStatus !== 'Cancelled' &&
      rawStatus !== 'Custom'
    ) {
      return {
        statusCode: 400,
        payload: { success: false, error: 'Invalid orderStatus.' }
      };
    }
    if (rawStatus === 'Custom' && !customStatusText) {
      return {
        statusCode: 400,
        payload: { success: false, error: 'Message text is required for Send Request.' }
      };
    }

    const updated = await updateStoredOrderStatus({
      orderId,
      orderStatus: rawStatus,
      customStatusText
    });
    if (!updated) {
      return {
        statusCode: 404,
        payload: { success: false, error: 'Order record not found.' }
      };
    }

    return {
      statusCode: 200,
      payload: {
        success: true,
        order: updated
      }
    };
  }

  return {
    statusCode: 400,
    payload: { success: false, error: 'Unsupported action.' }
  };
}

// ---------------------------------------------------------------------------
// Vercel Serverless Request / Body Helpers
// ---------------------------------------------------------------------------
export type VercelRequest = IncomingMessage & {
  query?: Record<string, string | string[] | undefined>;
  body?: any;
};

export async function readVercelJsonBody(req: VercelRequest): Promise<Record<string, any>> {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return await new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer | string) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

export function sendVercelJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  const json = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Length', Buffer.byteLength(json).toString());
  res.end(json);
}
