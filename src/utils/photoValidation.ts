export const ALLOWED_PHOTO_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp'
] as const;

export type AllowedPhotoMimeType = (typeof ALLOWED_PHOTO_MIME_TYPES)[number];

export const DEFAULT_MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

export const PHOTO_ACCEPT_ATTRIBUTE = 'image/jpeg,image/png,image/webp';

/**
 * Inspects real file header magic bytes (never trusts extension or declared MIME alone).
 * Returns the verified MIME type or null if unsupported/spoofed.
 */
export function detectImageMimeFromMagicBytes(bytes: Uint8Array): AllowedPhotoMimeType | null {
  if (!bytes || bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF" at 0..3 and "WEBP" at 8..11
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export interface ClientPhotoValidationResult {
  valid: boolean;
  detectedMime?: AllowedPhotoMimeType;
  error?: string;
}

export function formatMaxSizeMb(maxBytes: number): string {
  const mb = maxBytes / (1024 * 1024);
  return Number.isInteger(mb) ? `${mb} MB` : `${mb.toFixed(1)} MB`;
}

export async function validatePhotoFileOnClient(
  file: File,
  maxBytes: number = DEFAULT_MAX_PHOTO_BYTES
): Promise<ClientPhotoValidationResult> {
  if (!file || typeof file.size !== 'number' || file.size <= 0) {
    return {
      valid: false,
      error: 'Selected file is empty. Please choose a valid JPEG, PNG, or WebP photo.'
    };
  }

  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `Photo is too large. Maximum allowed size is ${formatMaxSizeMb(maxBytes)}.`
    };
  }

  const declaredType = (file.type || '').toLowerCase().trim();
  if (
    declaredType &&
    !(ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(declaredType)
  ) {
    return {
      valid: false,
      error: 'Only JPEG, PNG, and WebP photos are allowed.'
    };
  }

  let headerBytes: Uint8Array | null = null;
  try {
    const slice = await file.slice(0, 16).arrayBuffer();
    headerBytes = new Uint8Array(slice);
    const detectedMime = detectImageMimeFromMagicBytes(headerBytes);
    if (!detectedMime) {
      return {
        valid: false,
        error: 'Invalid image file signature. Only real JPEG, PNG, and WebP photos are allowed.'
      };
    }

    if (declaredType && declaredType !== detectedMime) {
      return {
        valid: false,
        error: 'File content does not match its declared image type.'
      };
    }

    return { valid: true, detectedMime };
  } catch {
    return {
      valid: false,
      error: 'Could not verify the selected photo. Please try another image.'
    };
  } finally {
    if (headerBytes) {
      headerBytes.fill(0);
    }
  }
}

export async function computeFileSha256Hex(file: File): Promise<string> {
  let bytes: Uint8Array | null = null;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buf = await file.arrayBuffer();
      bytes = new Uint8Array(buf);
      const digest = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback empty hash if WebCrypto is unavailable
  } finally {
    if (bytes) {
      bytes.fill(0);
    }
  }
  return '';
}

export interface SignedPhotoConfig {
  maxPhotoBytes: number;
  allowedMimeTypes: AllowedPhotoMimeType[];
  uploadConfigured: boolean;
}

export async function fetchSignedPhotoConfig(): Promise<SignedPhotoConfig> {
  try {
    const res = await fetch('/api/photos/config', { method: 'GET', cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      const maxBytes = Number(data?.maxPhotoBytes);
      return {
        maxPhotoBytes:
          Number.isFinite(maxBytes) && maxBytes > 0 ? maxBytes : DEFAULT_MAX_PHOTO_BYTES,
        allowedMimeTypes: [...ALLOWED_PHOTO_MIME_TYPES],
        uploadConfigured: Boolean(data?.uploadConfigured)
      };
    }
  } catch {
    // Use safe default client cap
  }
  return {
    maxPhotoBytes: DEFAULT_MAX_PHOTO_BYTES,
    allowedMimeTypes: [...ALLOWED_PHOTO_MIME_TYPES],
    uploadConfigured: false
  };
}

export interface SignedPhotoUploadResult {
  success: true;
  publicId: string;
  public_id: string;
  assetRef: string;
  resource_type: string;
  type: string;
  mimeType: AllowedPhotoMimeType;
  format: string;
  bytes: number;
  sizeBytes: number;
  sha256: string;
  slotLabel: string;
  uploaded_at: string;
  uploadedAtISO: string;
  linked: boolean;
}

export async function uploadPhotoViaSignedFlow(params: {
  file: File;
  slotLabel: string;
  sessionId: string;
  orderId?: string;
  deviceCategory?: string;
  maxPhotoBytes?: number;
}): Promise<SignedPhotoUploadResult> {
  const { file, slotLabel, sessionId, orderId, deviceCategory, maxPhotoBytes } = params;

  const validation = await validatePhotoFileOnClient(
    file,
    maxPhotoBytes || DEFAULT_MAX_PHOTO_BYTES
  );
  if (!validation.valid || !validation.detectedMime) {
    throw new Error(validation.error || 'Only JPEG, PNG, and WebP photos are allowed.');
  }

  // Send strictly as multipart/form-data — NO base64 encoding
  const formData = new FormData();
  formData.append('photo', file, sanitizeClientFileName(file.name, validation.detectedMime));
  formData.append('slotLabel', slotLabel.slice(0, 120));
  formData.append('sessionId', sessionId.slice(0, 120));
  if (orderId) formData.append('orderId', orderId.slice(0, 80));
  if (deviceCategory) formData.append('deviceCategory', deviceCategory.slice(0, 120));

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 30_000);

  try {
    const res = await fetch('/api/photos/signed-upload', {
      method: 'POST',
      body: formData,
      signal: controller.signal
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || (!data?.publicId && !data?.assetRef)) {
      const safeMessage =
        typeof data?.error === 'string' && data.error.trim().length > 0 && data.error.length <= 200
          ? data.error.trim()
          : 'Unable to upload photo right now. Please try again.';
      throw new Error(safeMessage);
    }

    const resolvedPublicId = String(data.public_id || data.publicId || data.assetRef);
    const resolvedBytes = Number.isFinite(Number(data.bytes ?? data.sizeBytes))
      ? Number(data.bytes ?? data.sizeBytes)
      : file.size;
    const resolvedUploadedAt =
      typeof (data.uploaded_at || data.uploadedAtISO) === 'string'
        ? String(data.uploaded_at || data.uploadedAtISO)
        : new Date().toISOString();

    return {
      success: true,
      publicId: resolvedPublicId,
      public_id: resolvedPublicId,
      assetRef: String(data.assetRef || resolvedPublicId),
      resource_type: String(data.resource_type || 'image'),
      type: String(data.type || 'authenticated'),
      mimeType: (ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(String(data.mimeType))
        ? (String(data.mimeType) as AllowedPhotoMimeType)
        : validation.detectedMime,
      format: String(data.format || validation.detectedMime.replace('image/', '')),
      bytes: resolvedBytes,
      sizeBytes: resolvedBytes,
      sha256: typeof data.sha256 === 'string' ? data.sha256 : '',
      slotLabel: typeof data.slotLabel === 'string' ? data.slotLabel : slotLabel,
      uploaded_at: resolvedUploadedAt,
      uploadedAtISO: resolvedUploadedAt,
      linked: Boolean(data.linked)
    };
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error('Photo upload timed out. Please try again.');
    }
    throw err instanceof Error
      ? err
      : new Error('Unable to upload photo right now. Please try again.');
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function sanitizeClientFileName(rawName: string, mime: AllowedPhotoMimeType): string {
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const base = (rawName || `photo.${ext}`)
    .replace(/[^\w.\-]/g, '_')
    .replace(/\.+/g, '.')
    .slice(0, 80);
  if (!base || base === '.') return `photo.${ext}`;
  const withoutExt = base.replace(/\.[a-z0-9]+$/i, '');
  return `${withoutExt || 'photo'}.${ext}`;
}
