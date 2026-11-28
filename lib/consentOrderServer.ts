import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import CryptoJS from 'crypto-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, '.data');
const COUNTER_FILE_PATH = path.join(DATA_DIR, 'document-counter.json');

let pgPool: any = null;
let pgBackoffUntil = 0;
let inMemoryGlobalDocCount: number | null = null;
let counterLock: Promise<void> = Promise.resolve();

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

function resetSupabasePool(backoffMs = 30_000): void {
  const oldPool = pgPool;
  pgPool = null;
  if (backoffMs > 0) {
    pgBackoffUntil = Date.now() + backoffMs;
  }
  if (oldPool && typeof oldPool.end === 'function') {
    void oldPool.end().catch(() => {});
  }
}

export function getDatabaseConnectionString(): string {
  return readFirstEnv([
    'SUPABASE_POOLER_URL',
    'POSTGRES_PRISMA_URL',
    'SUPABASE_CONNECTION_STRING',
    'DATABASE_URL',
    'POSTGRES_URL',
    'POSTGRES_URL_NON_POOLING',
    'SUPABASE_DB_URL',
    'POSTGRESQL_URL',
    'DB_URL'
  ]);
}

export async function getSupabasePool(): Promise<any | null> {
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
        max: 5,
        connectionTimeoutMillis: 2500,
        idleTimeoutMillis: 10000,
        query_timeout: 3000,
        statement_timeout: 3000,
        ssl: isLocal ? false : { rejectUnauthorized: false }
      });
      createdPool.on('error', (poolErr: any) => {
        const code = poolErr?.code || 'POOL_ERROR';
        console.warn(
          `[Document Counter] Idle Postgres pool error (${code} on ${getSafeDbHostLabel(connectionString)})`
        );
        resetSupabasePool(isNetworkOrDnsDbError(poolErr) ? 30_000 : 5_000);
      });
      pgPool = createdPool;
    } catch (err: any) {
      console.warn(
        `[Document Counter] Failed to initialize Postgres pool (${err?.code || 'INIT_ERR'} on ${getSafeDbHostLabel(connectionString)}): ${err?.message || err}`
      );
      pgBackoffUntil = Date.now() + 30_000;
      return null;
    }
  }
  return pgPool;
}

function getSupabaseRestConfig(): { url: string; serviceKey: string } | null {
  const url = readFirstEnv([
    'SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_URL',
    'VITE_SUPABASE_URL',
    'SECOND_SUPABASE_URL'
  ]).replace(/\/+$/, '');
  const serviceKey = readFirstEnv([
    'SUPABASE_SERVICE_ROLE_KEY',
    'SUPABASE_SERVICE_KEY',
    'SECOND_SUPABASE_SERVICE_ROLE_KEY'
  ]);
  if (!url || !serviceKey || !isAllowedRemoteEndpoint(url)) {
    return null;
  }
  return { url, serviceKey };
}

async function trySupabaseRestReadCount(): Promise<number | null> {
  const cfg = getSupabaseRestConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/app_document_counter?counter_key=eq.global_cot_har&select=current_count`,
      {
        method: 'GET',
        headers: buildByteStringSafeHeaders({
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
          Accept: 'application/json'
        }),
        signal: AbortSignal.timeout(2500)
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json().catch(() => null)) as any[] | null;
    const val = Number(rows?.[0]?.current_count);
    return Number.isFinite(val) && val >= 0 ? Math.floor(val) : null;
  } catch {
    return null;
  }
}

async function trySupabaseRestReserveDocId(): Promise<{
  seq: number;
  documentId: string;
  source: 'supabase-rest';
} | null> {
  const cfg = getSupabaseRestConfig();
  if (!cfg) return null;
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await trySupabaseRestReadCount();
      if (current === null) return null;
      const next = current + 1;
      const patchRes = await fetch(
        `${cfg.url}/rest/v1/app_document_counter?counter_key=eq.global_cot_har&current_count=eq.${current}`,
        {
          method: 'PATCH',
          headers: buildByteStringSafeHeaders({
            'Content-Type': 'application/json',
            apikey: cfg.serviceKey,
            Authorization: `Bearer ${cfg.serviceKey}`,
            Prefer: 'return=representation'
          }),
          body: JSON.stringify({
            current_count: next,
            updated_at: new Date().toISOString()
          }),
          signal: AbortSignal.timeout(2500)
        }
      );
      if (!patchRes.ok) return null;
      const updatedRows = (await patchRes.json().catch(() => null)) as any[] | null;
      const seq = Number(updatedRows?.[0]?.current_count);
      if (Number.isFinite(seq) && seq >= 1) {
        const floorSeq = Math.floor(seq);
        const documentId = `cot_har_${floorSeq}`;
        void fetch(`${cfg.url}/rest/v1/document_id_reservations`, {
          method: 'POST',
          headers: buildByteStringSafeHeaders({
            'Content-Type': 'application/json',
            apikey: cfg.serviceKey,
            Authorization: `Bearer ${cfg.serviceKey}`,
            Prefer: 'resolution=ignore-duplicates'
          }),
          body: JSON.stringify({ seq: floorSeq, document_id: documentId }),
          signal: AbortSignal.timeout(2500)
        }).catch(() => {});
        writeLocalFileCount(floorSeq);
        return { seq: floorSeq, documentId, source: 'supabase-rest' };
      }
    }
    return null;
  } catch {
    return null;
  }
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
// Atomic Sequential Document Counter (cot_har_<N>) — Race-Safe Across Lambdas
// ---------------------------------------------------------------------------
async function ensureCounterTables(pool: any): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_document_counter (
      counter_key TEXT PRIMARY KEY,
      current_count BIGINT NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  await pool.query(`
    INSERT INTO app_document_counter (counter_key, current_count)
    VALUES ('global_cot_har', 0)
    ON CONFLICT (counter_key) DO NOTHING;
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS document_id_reservations (
      id BIGSERIAL PRIMARY KEY,
      seq BIGINT NOT NULL UNIQUE,
      document_id TEXT NOT NULL UNIQUE,
      reserved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

export async function getCurrentGlobalDocCount(): Promise<number> {
  const pool = await getSupabasePool();
  if (pool) {
    try {
      await ensureCounterTables(pool);
      const result = await pool.query(
        `SELECT current_count FROM app_document_counter WHERE counter_key = 'global_cot_har';`
      );
      const dbCount = Number(result?.rows?.[0]?.current_count);
      if (Number.isFinite(dbCount) && dbCount >= 0) {
        const floorCount = Math.floor(dbCount);
        writeLocalFileCount(floorCount);
        return floorCount;
      }
    } catch (err: any) {
      const host = getSafeDbHostLabel(getDatabaseConnectionString());
      console.warn(
        `[Document Counter] DB read failed (${err?.code || 'ERR'} on ${host}): ${err?.message || err}`
      );
      if (isNetworkOrDnsDbError(err)) {
        resetSupabasePool(30_000);
      }
    }
  }

  const restCount = await trySupabaseRestReadCount();
  if (restCount !== null) {
    writeLocalFileCount(restCount);
    return restCount;
  }

  return await withCounterLock(async () => readLocalFileCount());
}

export async function reserveAtomicGlobalDocId(): Promise<{
  seq: number;
  documentId: string;
  source: 'postgres' | 'supabase-rest' | 'local';
}> {
  const pool = await getSupabasePool();
  if (pool) {
    let client: any = null;
    try {
      await ensureCounterTables(pool);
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
         VALUES ($1, $2);`,
        [seq, documentId]
      );
      await client.query('COMMIT');
      writeLocalFileCount(seq);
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
        `[Document Counter] Postgres reserve failed (${err?.code || 'ERR'} on ${host}), switching to fallback: ${err?.message || err}`
      );
      if (isNetworkOrDnsDbError(err)) {
        resetSupabasePool(30_000);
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

  const restReserved = await trySupabaseRestReserveDocId();
  if (restReserved) {
    return restReserved;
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
      const pool = await getSupabasePool();
      if (pool) {
        try {
          await ensureCounterTables(pool);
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
        } catch (err: any) {
          const host = getSafeDbHostLabel(getDatabaseConnectionString());
          console.warn(
            `[Document Counter] Postgres commit lookup failed (${err?.code || 'ERR'} on ${host}): ${err?.message || err}`
          );
          if (isNetworkOrDnsDbError(err)) {
            resetSupabasePool(30_000);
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

  const canonicalLegalData: Record<string, any> =
    incoming.legalData && typeof incoming.legalData === 'object'
      ? { ...incoming.legalData }
      : { ...incoming };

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

function isTransientRelayFetchError(err: any): boolean {
  const info = unwrapErrorCauseChain(err);
  const combined = `${info.code} ${info.causeCode} ${info.message} ${info.causeMessage}`.toUpperCase();
  return (
    combined.includes('ECONNRESET') ||
    combined.includes('EAI_AGAIN') ||
    combined.includes('ETIMEDOUT') ||
    combined.includes('UND_ERR_CONNECT_TIMEOUT') ||
    combined.includes('UND_ERR_SOCKET')
  );
}

function describeRelayFetchError(err: any, targetUrl: string): {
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

  let publicMessage = `Failed to reach Website B (${targetHost})`;
  if (info.name === 'TimeoutError' || info.name === 'AbortError' || effectiveCode === 'UND_ERR_HEADERS_TIMEOUT' || effectiveCode === 'UND_ERR_CONNECT_TIMEOUT') {
    publicMessage = `Request to Website B (${targetHost}) timed out after 15s`;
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

    let upstreamRes: Response;
    try {
      upstreamRes = await fetch(targetParsed.toString(), {
        method: 'POST',
        headers: outboundHeaders,
        body: outboundBody,
        signal: AbortSignal.timeout(15000)
      });
    } catch (firstErr: any) {
      if (!isTransientRelayFetchError(firstErr)) {
        throw firstErr;
      }
      await new Promise((r) => setTimeout(r, 300));
      upstreamRes = await fetch(targetParsed.toString(), {
        method: 'POST',
        headers: outboundHeaders,
        body: outboundBody,
        signal: AbortSignal.timeout(15000)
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
    const diagnosed = describeRelayFetchError(err, targetUrl);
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

export async function processOrdersMetadata(body: Record<string, any>): Promise<{
  statusCode: number;
  payload: Record<string, any>;
}> {
  const { firstPartyName, formName, timestamp, totalPrice, orderId } = body || {};
  const cleanFirstParty = cleanText(firstPartyName, 150) || 'Anonymous Citizen';
  const cleanFormName = cleanText(formName, 200) || 'Legal Agreement';
  const cleanTimestamp = cleanText(timestamp, 60) || new Date().toISOString();
  const cleanTotalPrice = cleanText(String(totalPrice || '0'), 30);
  const cleanOrderId = cleanText(orderId, 50);

  const pool = await getSupabasePool();
  let storedInSupabase = false;

  if (pool) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS form_metadata (
          id SERIAL PRIMARY KEY,
          first_party_name TEXT,
          form_name TEXT,
          timestamp TEXT,
          total_price TEXT,
          order_id TEXT,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
      `);
      await pool.query(
        `INSERT INTO form_metadata (first_party_name, form_name, timestamp, total_price, order_id)
         VALUES ($1, $2, $3, $4, $5);`,
        [cleanFirstParty, cleanFormName, cleanTimestamp, cleanTotalPrice, cleanOrderId]
      );
      storedInSupabase = true;
    } catch (dbError: any) {
      const host = getSafeDbHostLabel(getDatabaseConnectionString());
      console.warn(
        `[Supabase DB Error] Could not insert metadata (${dbError?.code || 'ERR'} on ${host}): ${dbError?.message || dbError}`
      );
      if (isNetworkOrDnsDbError(dbError)) {
        resetSupabasePool(30_000);
      }
    }
  }

  return {
    statusCode: 200,
    payload: {
      success: true,
      storedInSupabase,
      metadata: {
        firstPartyName: cleanFirstParty,
        formName: cleanFormName,
        timestamp: cleanTimestamp,
        totalPrice: cleanTotalPrice
      }
    }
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
