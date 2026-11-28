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
let inMemoryGlobalDocCount: number | null = null;
let counterLock: Promise<void> = Promise.resolve();

function cleanText(value: unknown, maxLength = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function withCounterLock<T>(task: () => Promise<T>): Promise<T> {
  const run = counterLock.then(task, task);
  counterLock = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

export function getDatabaseConnectionString(): string {
  return (
    process.env.SUPABASE_CONNECTION_STRING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ''
  ).trim();
}

export async function getSupabasePool(): Promise<any | null> {
  const connectionString = getDatabaseConnectionString();
  if (!connectionString) return null;
  if (!pgPool) {
    const { default: pg } = await import('pg');
    pgPool = new pg.Pool({
      connectionString,
      max: 5,
      connectionTimeoutMillis: 3000,
      idleTimeoutMillis: 10000,
      ssl:
        connectionString.includes('localhost') || connectionString.includes('127.0.0.1')
          ? false
          : { rejectUnauthorized: false }
    });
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

export function getWebsiteBUrl(): string {
  const envUrl = process.env.WEBSITE_B_URL;
  if (
    envUrl &&
    typeof envUrl === 'string' &&
    !envUrl.includes('your-backend.vercel.app') &&
    isAllowedRemoteEndpoint(envUrl.trim())
  ) {
    return envUrl.trim();
  }
  return 'https://2nd-bew.vercel.app/api/receive-order';
}

export function getPublicEncryptionKey(): string {
  return (process.env.PUBLIC_KEY || '').trim();
}

export function getHmacSecret(): string {
  return (process.env.WEBSITE_SECRET_KEY || '').trim();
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
    } catch (err) {
      console.warn('[Document Counter] DB read failed:', err);
    }
  }
  return await withCounterLock(async () => readLocalFileCount());
}

export async function reserveAtomicGlobalDocId(): Promise<{
  seq: number;
  documentId: string;
  source: 'postgres' | 'local';
}> {
  const pool = await getSupabasePool();
  if (pool) {
    await ensureCounterTables(pool);
    const client = await pool.connect();
    try {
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
    } catch (err) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      throw err;
    } finally {
      client.release();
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
      const pool = await getSupabasePool();
      if (pool) {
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
    return {
      statusCode: 503,
      payload: {
        success: false,
        deliveredToWebsiteB: false,
        error:
          'Server encryption key (PUBLIC_KEY) or signing secret (WEBSITE_SECRET_KEY) is not configured.'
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
    if (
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
        pod.fields = pod.fields.map((f: any) => {
          if (!f || typeof f !== 'object') return f;
          const lbl = String(f.rawLabel || f.label || '');
          if (lbl === 'Consent Notice Version') {
            return { ...f, value: pod.noticeVersion, displayValue: pod.noticeVersion, filled: true };
          }
          if (lbl === 'Server Timestamp (UTC)') {
            const val = pod.serverTimestampUTC || '';
            return { ...f, value: val, displayValue: val || 'Not Recorded', filled: Boolean(val) };
          }
          if (lbl === 'Server Timestamp (IST)') {
            const val = pod.serverTimestampIST || '';
            return { ...f, value: val, displayValue: val || 'Not Recorded', filled: Boolean(val) };
          }
          if (lbl === 'Client IP Address') {
            const val = pod.ipAddress || '';
            return { ...f, value: val, displayValue: val || 'unknown', filled: Boolean(val) };
          }
          return f;
        });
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

  try {
    const upstreamRes = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        website_secret_key: secretKey,
        'x-hmac-signature': signature,
        'x-submission-signature': signature
      },
      body: JSON.stringify(finalRelayBody)
    });

    const upstreamData = await upstreamRes.json().catch(() => null);
    return {
      statusCode: upstreamRes.status,
      payload: {
        success: upstreamRes.ok,
        deliveredToWebsiteB: upstreamRes.ok,
        status: upstreamRes.status,
        targetUrl,
        upstreamResponse: upstreamData,
        orderId: finalRelayBody.orderId || finalRelayBody.metadata?.orderId,
        timestamp: finalRelayBody.timestamp
      }
    };
  } catch (err: any) {
    return {
      statusCode: 502,
      payload: {
        success: false,
        deliveredToWebsiteB: false,
        targetUrl,
        error: cleanText(err?.message, 200) || 'Failed to relay to Website B'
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
    } catch (dbError) {
      console.warn('[Supabase DB Error] Could not insert metadata into table:', dbError);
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
