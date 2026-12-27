import crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { Request, Response } from 'express';

export const ALLOWED_PHOTO_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp'
] as const;

export type AllowedPhotoMimeType = (typeof ALLOWED_PHOTO_MIME_TYPES)[number];

const DEFAULT_MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
const DEFAULT_PHOTO_SIGN_TTL_SECONDS = 90;
const MULTIPART_OVERHEAD_BYTES = 128 * 1024; // 128 KB overhead for multipart framing + small fields
const SITE_TWO_TIMEOUT_MS = 10_000;
const CLOUDINARY_UPLOAD_TIMEOUT_MS = 20_000;
const MAX_RETRY_ATTEMPTS = 2;

const SITE_TWO_CLOUDINARY_SIGN_PATH = '/api/internal/cloudinary-sign';
const SITE_TWO_PHOTOS_LINK_PATH = '/api/internal/photos/link';
const SITE_TWO_PHOTOS_SIGNED_URL_PATH = '/api/internal/photos/signed-url';

const MIME_TO_EXT: Record<AllowedPhotoMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

interface ParsedMultipartFile {
  fieldName: string;
  fileName: string;
  declaredMime: string;
  buffer: Buffer;
}

interface ParsedMultipartResult {
  fields: Record<string, string>;
  file: ParsedMultipartFile | null;
}

interface CloudinarySignParams {
  uploadUrl: string;
  fields: Record<string, string>;
  resourceType: string;
  deliveryType: string;
  expiresAtMs?: number;
}

export interface LinkedPhotoMetadata {
  orderId: string;
  public_id: string;
  resource_type: string;
  type: string;
  bytes: number;
  format: string;
  uploaded_at: string;
  slotLabel?: string;
  sessionId?: string;
  deviceCategory?: string;
  sha256?: string;
}

function readCleanEnv(name: string): string {
  const raw = process.env[name];
  if (typeof raw !== 'string') return '';
  let val = raw.trim();
  if (
    val.length >= 2 &&
    ((val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'")))
  ) {
    val = val.slice(1, -1).trim();
  }
  if (
    !val ||
    val.toLowerCase() === 'undefined' ||
    val.toLowerCase() === 'null' ||
    (val.startsWith('<') && val.endsWith('>'))
  ) {
    return '';
  }
  return val;
}

export function getMaxPhotoBytes(): number {
  const raw = readCleanEnv('MAX_PHOTO_BYTES');
  if (!raw) return DEFAULT_MAX_PHOTO_BYTES;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_MAX_PHOTO_BYTES;
  return Math.min(Math.floor(parsed), 25 * 1024 * 1024);
}

export function getPhotoSignTtlSeconds(): number {
  const raw = readCleanEnv('PHOTO_SIGN_TTL_SECONDS');
  if (!raw) return DEFAULT_PHOTO_SIGN_TTL_SECONDS;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 30) return DEFAULT_PHOTO_SIGN_TTL_SECONDS;
  return Math.min(Math.floor(parsed), 120);
}

export function getSiteTwoPhotoConfig(): {
  baseUrl: string;
  internalKey: string;
  signTtlSeconds: number;
  maxPhotoBytes: number;
  configured: boolean;
} {
  const rawBaseUrl = readCleanEnv('SITE_TWO_BASE_URL').replace(/\/+$/, '');
  const internalKey = readCleanEnv('SITE_TWO_INTERNAL_KEY');
  const signTtlSeconds = getPhotoSignTtlSeconds();
  const maxPhotoBytes = getMaxPhotoBytes();
  const configured = Boolean(
    rawBaseUrl && internalKey && isStrictHttpsRemoteUrl(rawBaseUrl)
  );
  return {
    baseUrl: rawBaseUrl,
    internalKey,
    signTtlSeconds,
    maxPhotoBytes,
    configured
  };
}

/**
 * Strict SSRF guard: requires HTTPS and blocks loopback, private, and link-local hosts.
 */
export function isStrictHttpsRemoteUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      !host ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.startsWith('127.') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80:')
    ) {
      return false;
    }
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return false;
    if (/^\d+$/.test(host) || /^0x/i.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Builds the exact server-to-server Auth & HMAC headers required by Website 2:
 * - x-internal-key: SITE_TWO_INTERNAL_KEY
 * - x-timestamp: Unix seconds (within ±120s window)
 * - x-nonce: fresh unique random string per request (replay protection)
 * - x-hmac-signature: HMAC-SHA256(key, "${timestamp}.${METHOD}.${path+query}.${sha256(body)}")
 *
 * NOTE: Never log any of these sensitive header values.
 */
export function buildSiteTwoAuthHeaders(
  internalKey: string,
  method: string,
  pathAndQuery: string,
  rawBody: string
): Record<string, string> {
  const upperMethod = method.toUpperCase();
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = crypto.randomBytes(16).toString('hex');
  const bodyHash = crypto.createHash('sha256').update(rawBody, 'utf8').digest('hex');
  const canonicalMessage = `${timestamp}.${upperMethod}.${pathAndQuery}.${bodyHash}`;
  const hmacSignature = crypto
    .createHmac('sha256', internalKey)
    .update(canonicalMessage, 'utf8')
    .digest('hex');

  return {
    'x-internal-key': internalKey,
    'x-timestamp': timestamp,
    'x-nonce': nonce,
    'x-hmac-signature': hmacSignature
  };
}

/**
 * Verifies real binary image magic bytes (never trusts extension or declared MIME alone).
 */
export function detectImageMimeFromMagicBytes(buf: Buffer): AllowedPhotoMimeType | null {
  if (!buf || buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t\0]/g, ' ').trim().slice(0, maxLen);
}

function sanitizeFileName(raw: string, mime: AllowedPhotoMimeType): string {
  const ext = MIME_TO_EXT[mime];
  const base = sanitizeText(raw, 80)
    .replace(/[^\w.\-]/g, '_')
    .replace(/\.+/g, '.')
    .replace(/\.[a-z0-9]+$/i, '');
  return `${base || 'photo'}.${ext}`;
}

function extractBoundary(contentTypeHeader: string | undefined): string | null {
  if (!contentTypeHeader) return null;
  if (!/^multipart\/form-data\b/i.test(contentTypeHeader)) return null;
  const match = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentTypeHeader);
  const boundary = (match?.[1] || match?.[2] || '').trim();
  if (!boundary || boundary.length > 120) return null;
  return boundary;
}

/**
 * Reads incoming HTTP body strictly into memory with a hard byte cap.
 */
async function readBoundedBody(
  req: IncomingMessage,
  maxBytes: number
): Promise<{ body: Buffer; chunksToWipe: Buffer[] }> {
  const chunks: Buffer[] = [];
  let total = 0;

  return new Promise((resolve, reject) => {
    let settled = false;

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      for (const c of chunks) c.fill(0);
      chunks.length = 0;
      reject(err);
    };

    req.on('data', (chunk: Buffer | string) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > maxBytes) {
        buf.fill(0);
        fail(new Error('PAYLOAD_TOO_LARGE'));
        req.resume();
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const body = Buffer.concat(chunks, total);
      for (const c of chunks) c.fill(0);
      chunks.length = 0;
      resolve({ body, chunksToWipe: [body] });
    });

    req.on('error', () => fail(new Error('STREAM_ERROR')));
    req.on('aborted', () => fail(new Error('STREAM_ABORTED')));
  });
}

/**
 * Parses a single-file RFC 7578 multipart/form-data payload strictly in memory (zero disk usage).
 */
function parseMultipartInMemory(
  rawBody: Buffer,
  boundary: string,
  maxFileBytes: number
): ParsedMultipartResult {
  const fields: Record<string, string> = {};
  let file: ParsedMultipartFile | null = null;

  const boundaryMarker = Buffer.from(`--${boundary}`);
  const headerSep = Buffer.from('\r\n\r\n');
  let cursor = rawBody.indexOf(boundaryMarker);

  while (cursor !== -1) {
    cursor += boundaryMarker.length;
    if (rawBody[cursor] === 0x2d && rawBody[cursor + 1] === 0x2d) break;

    if (rawBody[cursor] === 0x0d && rawBody[cursor + 1] === 0x0a) cursor += 2;
    else if (rawBody[cursor] === 0x0a) cursor += 1;

    const nextBoundary = rawBody.indexOf(boundaryMarker, cursor);
    if (nextBoundary === -1) break;

    let partEnd = nextBoundary;
    if (rawBody[partEnd - 2] === 0x0d && rawBody[partEnd - 1] === 0x0a) partEnd -= 2;
    else if (rawBody[partEnd - 1] === 0x0a) partEnd -= 1;

    const headerEnd = rawBody.indexOf(headerSep, cursor);
    if (headerEnd === -1 || headerEnd > partEnd) {
      cursor = nextBoundary;
      continue;
    }

    const headerText = rawBody.subarray(cursor, headerEnd).toString('utf8');
    const contentStart = headerEnd + headerSep.length;
    const partSlice = rawBody.subarray(contentStart, partEnd);

    const dispMatch = /content-disposition:\s*form-data;\s*([^\r\n]+)/i.exec(headerText);
    if (!dispMatch) {
      cursor = nextBoundary;
      continue;
    }

    const dispParams = dispMatch[1];
    const nameMatch = /\bname="([^"]+)"/i.exec(dispParams);
    const fieldName = nameMatch?.[1] || '';
    const fileNameMatch = /\bfilename="([^"]*)"/i.exec(dispParams);
    const contentTypeMatch = /content-type:\s*([^\r\n;]+)/i.exec(headerText);
    const declaredMime = (contentTypeMatch?.[1] || '').trim().toLowerCase();

    if (fileNameMatch) {
      if (partSlice.length > maxFileBytes) throw new Error('FILE_TOO_LARGE');
      if (!file) {
        const ownedBuf = Buffer.allocUnsafe(partSlice.length);
        partSlice.copy(ownedBuf);
        file = {
          fieldName: fieldName || 'photo',
          fileName: fileNameMatch[1] || 'photo',
          declaredMime,
          buffer: ownedBuf
        };
      }
    } else if (fieldName && Object.keys(fields).length < 16) {
      fields[fieldName] = partSlice.toString('utf8').trim().slice(0, 200);
    }

    cursor = nextBoundary;
  }

  return { fields, file };
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || (status >= 500 && status <= 504);
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      redirect: 'error',
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Signed server-to-server call helper to Website 2.
 * Always computes a fresh x-timestamp, x-nonce, and x-hmac-signature on every attempt.
 */
async function callSiteTwoSigned<T = Record<string, any>>(params: {
  baseUrl: string;
  internalKey: string;
  method: 'GET' | 'POST';
  pathAndQuery: string;
  bodyObj?: Record<string, any>;
  errorPrefix: string;
}): Promise<T> {
  const { baseUrl, internalKey, method, pathAndQuery, bodyObj, errorPrefix } = params;
  const targetUrl = `${baseUrl}${pathAndQuery}`;

  if (!isStrictHttpsRemoteUrl(targetUrl)) {
    throw new Error(`${errorPrefix}_INVALID_ENDPOINT`);
  }

  const rawBody = method === 'GET' ? '' : JSON.stringify(bodyObj || {});
  let lastErrCode = `${errorPrefix}_FAILED`;

  for (let attempt = 1; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
    const authHeaders = buildSiteTwoAuthHeaders(internalKey, method, pathAndQuery, rawBody);
    try {
      const upstream = await fetchWithTimeout(
        targetUrl,
        {
          method,
          headers: {
            Accept: 'application/json',
            ...(method !== 'GET' ? { 'Content-Type': 'application/json' } : {}),
            ...authHeaders
          },
          ...(method !== 'GET' ? { body: rawBody } : {})
        },
        SITE_TWO_TIMEOUT_MS
      );

      if (!upstream.ok) {
        lastErrCode = isRetryableStatus(upstream.status)
          ? `${errorPrefix}_TRANSIENT`
          : `${errorPrefix}_REJECTED`;
        if (attempt < MAX_RETRY_ATTEMPTS && isRetryableStatus(upstream.status)) {
          await new Promise((r) => setTimeout(r, 250 * attempt));
          continue;
        }
        throw new Error(lastErrCode);
      }

      const json = (await upstream.json().catch(() => null)) as T | null;
      if (!json || typeof json !== 'object') {
        throw new Error(`${errorPrefix}_INVALID_RESPONSE`);
      }
      return json;
    } catch (err: any) {
      if (
        err?.message === `${errorPrefix}_REJECTED` ||
        err?.message === `${errorPrefix}_INVALID_RESPONSE`
      ) {
        throw err;
      }
      lastErrCode = `${errorPrefix}_FAILED`;
      if (attempt < MAX_RETRY_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 250 * attempt));
        continue;
      }
      throw new Error(lastErrCode);
    } finally {
      // Clear local header map references holding sensitive HMAC/nonce/key values
      authHeaders['x-internal-key'] = '';
      authHeaders['x-hmac-signature'] = '';
      authHeaders['x-nonce'] = '';
    }
  }

  throw new Error(lastErrCode);
}

/**
 * Step 1: Call Website 2 POST /api/internal/cloudinary-sign for short-lived signed upload params.
 */
async function requestCloudinarySignedParams(params: {
  baseUrl: string;
  internalKey: string;
  signTtlSeconds: number;
  mimeType: AllowedPhotoMimeType;
  sizeBytes: number;
  sha256: string;
  slotLabel: string;
  sessionId: string;
  orderId: string;
  deviceCategory: string;
}): Promise<CloudinarySignParams> {
  const raw = await callSiteTwoSigned<Record<string, any>>({
    baseUrl: params.baseUrl,
    internalKey: params.internalKey,
    method: 'POST',
    pathAndQuery: SITE_TWO_CLOUDINARY_SIGN_PATH,
    bodyObj: {
      resource_type: 'image',
      type: 'authenticated',
      mimeType: params.mimeType,
      bytes: params.sizeBytes,
      sha256: params.sha256,
      slotLabel: params.slotLabel,
      sessionId: params.sessionId,
      ...(params.orderId ? { orderId: params.orderId } : {}),
      deviceCategory: params.deviceCategory,
      ttlSeconds: params.signTtlSeconds
    },
    errorPrefix: 'SIGN'
  });

  return normalizeCloudinarySignResponse(raw);
}

/**
 * Normalizes Website 2's /api/internal/cloudinary-sign response safely.
 * Enforces HTTPS Cloudinary upload endpoint & zero secrets in URL query parameters.
 */
function normalizeCloudinarySignResponse(raw: Record<string, any>): CloudinarySignParams {
  const data = raw.data && typeof raw.data === 'object' ? raw.data : raw;
  const nestedParams =
    data.params && typeof data.params === 'object'
      ? data.params
      : data.fields && typeof data.fields === 'object'
      ? data.fields
      : {};

  const resourceType = sanitizeText(
    data.resource_type || data.resourceType || nestedParams.resource_type || 'image',
    24
  ).toLowerCase() || 'image';

  const deliveryType = sanitizeText(
    data.type || nestedParams.type || 'authenticated',
    32
  ).toLowerCase() || 'authenticated';

  const cloudName = sanitizeText(
    data.cloud_name || data.cloudName || nestedParams.cloud_name || '',
    80
  );

  let uploadUrl = String(
    data.uploadUrl ||
      data.upload_url ||
      data.uploadEndpoint ||
      (cloudName ? `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${encodeURIComponent(resourceType)}/upload` : '')
  ).trim();

  if (!uploadUrl || !isStrictHttpsRemoteUrl(uploadUrl)) {
    throw new Error('SIGN_INVALID_UPLOAD_URL');
  }

  // Never allow signatures, keys, tokens, or secrets in URL query params
  try {
    const parsedUrl = new URL(uploadUrl);
    const forbiddenQuery = ['signature', 'api_secret', 'internal_key', 'token', 'secret', 'x-internal-key'];
    for (const qk of Array.from(parsedUrl.searchParams.keys())) {
      if (forbiddenQuery.includes(qk.toLowerCase())) {
        throw new Error('SIGN_INVALID_UPLOAD_URL');
      }
    }
  } catch {
    throw new Error('SIGN_INVALID_UPLOAD_URL');
  }

  // Collect exact signed fields required by Cloudinary direct multipart upload
  const fields: Record<string, string> = {};
  const copyField = (key: string, val: unknown) => {
    if (val === undefined || val === null) return;
    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
      const cleaned = String(val).trim();
      if (cleaned) fields[key] = cleaned;
    }
  };

  for (const [k, v] of Object.entries(nestedParams)) {
    if (k === 'cloud_name' || k === 'resource_type') continue;
    copyField(k, v);
  }

  const topLevelKeyMap: Array<[string, string]> = [
    ['api_key', 'api_key'],
    ['apiKey', 'api_key'],
    ['timestamp', 'timestamp'],
    ['signature', 'signature'],
    ['folder', 'folder'],
    ['public_id', 'public_id'],
    ['publicId', 'public_id'],
    ['tags', 'tags'],
    ['context', 'context'],
    ['upload_preset', 'upload_preset'],
    ['uploadPreset', 'upload_preset'],
    ['overwrite', 'overwrite'],
    ['access_mode', 'access_mode'],
    ['allowed_formats', 'allowed_formats']
  ];
  for (const [src, dest] of topLevelKeyMap) {
    if (fields[dest] === undefined) {
      copyField(dest, data[src]);
    }
  }

  // Ensure delivery type matches signed params (default: "authenticated")
  if (!fields.type) {
    fields.type = deliveryType;
  }

  if (!fields.api_key || !fields.timestamp || !fields.signature) {
    throw new Error('SIGN_INCOMPLETE_PARAMS');
  }

  let expiresAtMs: number | undefined;
  const rawExpires = data.expiresAt || data.expires_at;
  if (typeof rawExpires === 'number' && Number.isFinite(rawExpires)) {
    expiresAtMs = rawExpires < 1e12 ? rawExpires * 1000 : rawExpires;
  } else if (typeof rawExpires === 'string' && rawExpires.trim()) {
    const parsedMs = Date.parse(rawExpires);
    if (Number.isFinite(parsedMs)) expiresAtMs = parsedMs;
  }
  if (expiresAtMs !== undefined && expiresAtMs <= Date.now()) {
    throw new Error('SIGN_EXPIRED');
  }

  return {
    uploadUrl,
    fields,
    resourceType,
    deliveryType: fields.type,
    expiresAtMs
  };
}

/**
 * Step 2: Upload raw binary photo directly to Cloudinary via multipart/form-data (NO base64).
 */
async function uploadBinaryDirectToCloudinary(params: {
  signParams: CloudinarySignParams;
  fileBuffer: Buffer;
  fileName: string;
  mimeType: AllowedPhotoMimeType;
}): Promise<{
  public_id: string;
  resource_type: string;
  type: string;
  bytes: number;
  format: string;
  uploaded_at: string;
}> {
  const { signParams, fileBuffer, fileName, mimeType } = params;
  let lastErrCode = 'CLOUDINARY_UPLOAD_FAILED';

  for (let attempt = 1; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
    if (signParams.expiresAtMs !== undefined && signParams.expiresAtMs <= Date.now()) {
      throw new Error('SIGN_EXPIRED');
    }

    const slice = new Uint8Array(fileBuffer.buffer, fileBuffer.byteOffset, fileBuffer.byteLength);
    const safeBytes = new Uint8Array(slice.byteLength);
    safeBytes.set(slice);

    try {
      const formData = new FormData();
      for (const [k, v] of Object.entries(signParams.fields)) {
        formData.append(k, v);
      }
      const blob = new Blob([safeBytes], { type: mimeType });
      formData.append('file', blob, fileName);

      const uploadRes = await fetchWithTimeout(
        signParams.uploadUrl,
        {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: formData
        },
        CLOUDINARY_UPLOAD_TIMEOUT_MS
      );

      if (!uploadRes.ok) {
        lastErrCode = isRetryableStatus(uploadRes.status)
          ? 'CLOUDINARY_UPLOAD_TRANSIENT'
          : 'CLOUDINARY_UPLOAD_REJECTED';
        if (attempt < MAX_RETRY_ATTEMPTS && isRetryableStatus(uploadRes.status)) {
          await new Promise((r) => setTimeout(r, 300 * attempt));
          continue;
        }
        throw new Error(lastErrCode);
      }

      const body = (await uploadRes.json().catch(() => null)) as Record<string, any> | null;
      const publicId = sanitizeText(body?.public_id || body?.publicId, 260);
      if (!publicId) {
        throw new Error('CLOUDINARY_INVALID_RESPONSE');
      }

      return {
        public_id: publicId,
        resource_type: sanitizeText(body?.resource_type || signParams.resourceType || 'image', 24).toLowerCase(),
        type: sanitizeText(body?.type || signParams.deliveryType || 'authenticated', 32).toLowerCase(),
        bytes: Number.isFinite(Number(body?.bytes)) ? Number(body?.bytes) : fileBuffer.length,
        format: sanitizeText(body?.format || MIME_TO_EXT[mimeType], 16).toLowerCase(),
        uploaded_at: sanitizeText(body?.created_at || body?.uploaded_at, 60) || new Date().toISOString()
      };
    } catch (err: any) {
      if (
        err?.message === 'SIGN_EXPIRED' ||
        err?.message === 'CLOUDINARY_UPLOAD_REJECTED' ||
        err?.message === 'CLOUDINARY_INVALID_RESPONSE'
      ) {
        throw err;
      }
      lastErrCode = 'CLOUDINARY_UPLOAD_FAILED';
      if (attempt < MAX_RETRY_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 300 * attempt));
        continue;
      }
      throw new Error(lastErrCode);
    } finally {
      safeBytes.fill(0);
    }
  }

  throw new Error(lastErrCode);
}

/**
 * Step 3: Call Website 2 POST /api/internal/photos/link with exact HMAC auth headers.
 * Reusable both at upload time (when orderId exists) and at final order relay time.
 */
export async function linkPhotoWithSiteTwo(
  photo: LinkedPhotoMetadata
): Promise<{ linked: boolean; status: string }> {
  const cfg = getSiteTwoPhotoConfig();
  if (!cfg.configured || !photo.orderId || !photo.public_id) {
    return { linked: false, status: cfg.configured ? 'missing_order_or_public_id' : 'not_configured' };
  }

  try {
    await callSiteTwoSigned({
      baseUrl: cfg.baseUrl,
      internalKey: cfg.internalKey,
      method: 'POST',
      pathAndQuery: SITE_TWO_PHOTOS_LINK_PATH,
      bodyObj: {
        orderId: sanitizeText(photo.orderId, 120),
        public_id: sanitizeText(photo.public_id, 260),
        resource_type: sanitizeText(photo.resource_type || 'image', 24),
        type: sanitizeText(photo.type || 'authenticated', 32),
        bytes: Number.isFinite(Number(photo.bytes)) ? Number(photo.bytes) : 0,
        format: sanitizeText(photo.format, 16),
        uploaded_at: sanitizeText(photo.uploaded_at, 60),
        ...(photo.slotLabel ? { slotLabel: sanitizeText(photo.slotLabel, 120) } : {}),
        ...(photo.sessionId ? { sessionId: sanitizeText(photo.sessionId, 120) } : {}),
        ...(photo.deviceCategory ? { deviceCategory: sanitizeText(photo.deviceCategory, 120) } : {}),
        ...(photo.sha256 ? { sha256: sanitizeText(photo.sha256, 80) } : {})
      },
      errorPrefix: 'LINK'
    });
    return { linked: true, status: 'linked' };
  } catch (err: any) {
    const code = typeof err?.message === 'string' ? err.message : 'LINK_FAILED';
    console.warn('[PhotoUpload] Link request failed with code:', code);
    return { linked: false, status: code };
  }
}

/**
 * Helper: Call Website 2 GET/POST /api/internal/photos/signed-url for private authenticated preview.
 */
export async function requestSiteTwoSignedPhotoUrl(params: {
  public_id: string;
  orderId?: string;
  resource_type?: string;
  method?: 'GET' | 'POST';
}): Promise<string> {
  const cfg = getSiteTwoPhotoConfig();
  if (!cfg.configured) {
    throw new Error('PHOTO_SERVICE_NOT_CONFIGURED');
  }

  const publicId = sanitizeText(params.public_id, 260);
  if (!publicId) {
    throw new Error('INVALID_PUBLIC_ID');
  }

  const resourceType = sanitizeText(params.resource_type || 'image', 24) || 'image';
  const orderId = sanitizeText(params.orderId || '', 120);
  const method = params.method === 'GET' ? 'GET' : 'POST';

  const query = new URLSearchParams({ public_id: publicId, resource_type: resourceType });
  if (orderId) query.set('orderId', orderId);

  const pathAndQuery =
    method === 'GET'
      ? `${SITE_TWO_PHOTOS_SIGNED_URL_PATH}?${query.toString()}`
      : SITE_TWO_PHOTOS_SIGNED_URL_PATH;

  const res = await callSiteTwoSigned<Record<string, any>>({
    baseUrl: cfg.baseUrl,
    internalKey: cfg.internalKey,
    method,
    pathAndQuery,
    bodyObj:
      method === 'POST'
        ? {
            public_id: publicId,
            resource_type: resourceType,
            ...(orderId ? { orderId } : {})
          }
        : undefined,
    errorPrefix: 'VIEW_URL'
  });

  const inner = res.data && typeof res.data === 'object' ? res.data : res;
  const signedViewUrl = String(inner.signedUrl || inner.signed_url || inner.url || '').trim();
  if (!signedViewUrl || !isStrictHttpsRemoteUrl(signedViewUrl)) {
    throw new Error('VIEW_URL_INVALID_RESPONSE');
  }
  return signedViewUrl;
}

/**
 * Non-secret client config handler.
 */
export function handlePhotoUploadConfig(_req: Request, res: Response): void {
  const cfg = getSiteTwoPhotoConfig();
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    success: true,
    maxPhotoBytes: cfg.maxPhotoBytes,
    allowedMimeTypes: [...ALLOWED_PHOTO_MIME_TYPES],
    uploadConfigured: cfg.configured
  });
}

/**
 * Express route handler: POST /api/photos/signed-upload
 * Strict magic-byte validation -> POST /api/internal/cloudinary-sign -> Direct Cloudinary multipart
 * -> POST /api/internal/photos/link (when orderId present) -> Buffer wipe in finally.
 */
export async function handleSignedPhotoUpload(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');

  const cfg = getSiteTwoPhotoConfig();
  if (!cfg.configured) {
    res.status(503).json({
      success: false,
      error: 'Photo upload service is temporarily unavailable.'
    });
    return;
  }

  const boundary = extractBoundary(req.headers['content-type']);
  if (!boundary) {
    res.status(400).json({
      success: false,
      error: 'Invalid upload request format.'
    });
    return;
  }

  const contentLengthHeader = Number(req.headers['content-length']);
  const hardLimitBytes = cfg.maxPhotoBytes + MULTIPART_OVERHEAD_BYTES;
  if (Number.isFinite(contentLengthHeader) && contentLengthHeader > hardLimitBytes) {
    res.status(413).json({
      success: false,
      error: 'Photo exceeds the maximum allowed size.'
    });
    return;
  }

  let buffersToWipe: Buffer[] = [];
  let fileBuffer: Buffer | null = null;
  let signParams: CloudinarySignParams | null = null;

  try {
    const { body, chunksToWipe } = await readBoundedBody(req, hardLimitBytes);
    buffersToWipe = chunksToWipe;

    const parsed = parseMultipartInMemory(body, boundary, cfg.maxPhotoBytes);
    // Wipe raw multipart envelope right after copying the single file bytes
    body.fill(0);

    if (!parsed.file || !parsed.file.buffer || parsed.file.buffer.length === 0) {
      res.status(400).json({
        success: false,
        error: 'Please select a valid photo file to upload.'
      });
      return;
    }

    fileBuffer = parsed.file.buffer;

    if (fileBuffer.length > cfg.maxPhotoBytes) {
      res.status(413).json({
        success: false,
        error: 'Photo exceeds the maximum allowed size.'
      });
      return;
    }

    const declaredMime = parsed.file.declaredMime;
    if (
      declaredMime &&
      !(ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(declaredMime)
    ) {
      res.status(415).json({
        success: false,
        error: 'Only JPEG, PNG, and WebP photos are allowed.'
      });
      return;
    }

    // Strict real magic-byte check on server
    const detectedMime = detectImageMimeFromMagicBytes(fileBuffer);
    if (!detectedMime) {
      res.status(415).json({
        success: false,
        error: 'Invalid image file signature. Only real JPEG, PNG, and WebP photos are allowed.'
      });
      return;
    }

    if (declaredMime && declaredMime !== detectedMime) {
      res.status(415).json({
        success: false,
        error: 'File content does not match its declared image type.'
      });
      return;
    }

    const sha256 = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    const safeFileName = sanitizeFileName(parsed.file.fileName, detectedMime);
    const slotLabel = sanitizeText(parsed.fields.slotLabel, 120) || 'Device Photo';
    const sessionId = sanitizeText(parsed.fields.sessionId, 120);
    const orderId = sanitizeText(parsed.fields.orderId, 120);
    const deviceCategory = sanitizeText(parsed.fields.deviceCategory, 120);

    // Step 1: Request short-lived Cloudinary signature/params from Website 2
    signParams = await requestCloudinarySignedParams({
      baseUrl: cfg.baseUrl,
      internalKey: cfg.internalKey,
      signTtlSeconds: cfg.signTtlSeconds,
      mimeType: detectedMime,
      sizeBytes: fileBuffer.length,
      sha256,
      slotLabel,
      sessionId,
      orderId,
      deviceCategory
    });

    // Step 2: Upload raw binary directly to Cloudinary (multipart/form-data, no base64)
    const uploaded = await uploadBinaryDirectToCloudinary({
      signParams,
      fileBuffer,
      fileName: safeFileName,
      mimeType: detectedMime
    });

    // Step 3: If orderId already exists, link immediately via POST /api/internal/photos/link
    // (When orderId is assigned later at submit, processWebsiteBRelay links automatically.)
    let linked = false;
    if (orderId) {
      const linkRes = await linkPhotoWithSiteTwo({
        orderId,
        public_id: uploaded.public_id,
        resource_type: uploaded.resource_type,
        type: uploaded.type,
        bytes: uploaded.bytes,
        format: uploaded.format,
        uploaded_at: uploaded.uploaded_at,
        slotLabel,
        sessionId,
        deviceCategory,
        sha256
      });
      linked = linkRes.linked;
    }

    res.status(200).json({
      success: true,
      publicId: uploaded.public_id,
      public_id: uploaded.public_id,
      assetRef: uploaded.public_id,
      resource_type: uploaded.resource_type,
      type: uploaded.type,
      mimeType: detectedMime,
      format: uploaded.format,
      bytes: uploaded.bytes,
      sizeBytes: uploaded.bytes,
      sha256,
      slotLabel,
      uploaded_at: uploaded.uploaded_at,
      uploadedAtISO: uploaded.uploaded_at,
      linked
    });
  } catch (err: any) {
    const code = typeof err?.message === 'string' ? err.message : 'UPLOAD_ERROR';

    if (code === 'PAYLOAD_TOO_LARGE' || code === 'FILE_TOO_LARGE') {
      res.status(413).json({
        success: false,
        error: 'Photo exceeds the maximum allowed size.'
      });
      return;
    }

    // Log ONLY a fixed internal code — never secrets, signatures, nonces, or URLs
    console.warn('[PhotoUpload] Transfer failed with code:', code);

    res.status(502).json({
      success: false,
      error: 'Unable to complete photo upload right now. Please try again.'
    });
  } finally {
    // Wipe all binary buffers immediately in finally
    for (const buf of buffersToWipe) {
      try { buf.fill(0); } catch {}
    }
    if (fileBuffer) {
      try { fileBuffer.fill(0); } catch {}
      fileBuffer = null;
    }
    // Clear all signed upload credentials/signatures
    if (signParams) {
      signParams.fields = {};
      signParams.uploadUrl = '';
      signParams = null;
    }
  }
}

/**
 * Express route handler: POST /api/photos/link
 * Links an already-uploaded authenticated Cloudinary asset to an orderId via Website 2.
 */
export async function handlePhotoLink(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  const body = req.body || {};
  const orderId = sanitizeText(body.orderId, 120);
  const publicId = sanitizeText(body.public_id || body.publicId, 260);
  if (!orderId || !publicId) {
    res.status(400).json({
      success: false,
      error: 'Order reference and photo reference are required.'
    });
    return;
  }

  const linkRes = await linkPhotoWithSiteTwo({
    orderId,
    public_id: publicId,
    resource_type: sanitizeText(body.resource_type || 'image', 24),
    type: sanitizeText(body.type || 'authenticated', 32),
    bytes: Number.isFinite(Number(body.bytes)) ? Number(body.bytes) : 0,
    format: sanitizeText(body.format, 16),
    uploaded_at: sanitizeText(body.uploaded_at || body.uploadedAtISO, 60) || new Date().toISOString(),
    slotLabel: sanitizeText(body.slotLabel, 120),
    sessionId: sanitizeText(body.sessionId, 120),
    deviceCategory: sanitizeText(body.deviceCategory, 120),
    sha256: sanitizeText(body.sha256, 80)
  });

  if (!linkRes.linked) {
    res.status(linkRes.status === 'not_configured' ? 503 : 502).json({
      success: false,
      error: 'Unable to link photo right now. Please try again.'
    });
    return;
  }

  res.status(200).json({ success: true, linked: true });
}

/**
 * Express route handler: GET/POST /api/photos/signed-url
 * Requests a short-lived signed view URL from Website 2 for private authenticated preview.
 */
export async function handlePhotoSignedUrl(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  const source = req.method === 'GET' ? req.query : req.body || {};
  const publicId = sanitizeText(source.public_id || source.publicId, 260);
  const orderId = sanitizeText(source.orderId, 120);
  const resourceType = sanitizeText(source.resource_type || 'image', 24);

  if (!publicId) {
    res.status(400).json({
      success: false,
      error: 'Photo reference is required.'
    });
    return;
  }

  try {
    const signedUrl = await requestSiteTwoSignedPhotoUrl({
      public_id: publicId,
      orderId,
      resource_type: resourceType,
      method: req.method === 'GET' ? 'GET' : 'POST'
    });
    res.status(200).json({ success: true, url: signedUrl });
  } catch (err: any) {
    const code = typeof err?.message === 'string' ? err.message : 'VIEW_URL_FAILED';
    if (code === 'PHOTO_SERVICE_NOT_CONFIGURED') {
      res.status(503).json({
        success: false,
        error: 'Photo preview service is temporarily unavailable.'
      });
      return;
    }
    console.warn('[PhotoUpload] Signed preview URL failed with code:', code);
    res.status(502).json({
      success: false,
      error: 'Unable to generate photo preview right now.'
    });
  }
}
