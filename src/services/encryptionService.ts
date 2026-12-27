import { showToast } from './toastService';
import {
  FINAL_LEGAL_DECLARATION_CHECKBOXES,
  IMPORTANT_LEGAL_NOTICE_TEXT
} from '../data/legalConsentTexts';
import { updateOrderIdInScopedStorage } from '../utils/userOrderStorage';

export const WEBSITE_B_API_ENDPOINT = 'https://2nd-bew.vercel.app/api/receive-order';

export interface ReservedGlobalIdResult {
  seq: number;
  orderId: string;
  noticeVersion?: string;
  serverTimestampUTC?: string;
  serverTimestampIST?: string;
  ipAddress?: string;
}

/**
 * Atomically reserves the next unique sequential Document ID (cot_har_1, cot_har_2, ...)
 * via server-side PostgreSQL row-locked increment and captures fresh server request metadata
 * (noticeVersion, serverTimestampUTC, serverTimestampIST, ipAddress).
 */
export async function reserveGlobalDocumentId(): Promise<ReservedGlobalIdResult> {
  const res = await fetch('/api/document-counter/reserve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store'
  });
  const data = await res.json().catch(() => null);
  if (res.ok && data?.success) {
    const seq = Number(data?.seq);
    if (Number.isFinite(seq) && seq >= 1) {
      const orderId =
        typeof data?.documentId === 'string' && data.documentId
          ? data.documentId
          : `cot_har_${Math.floor(seq)}`;
      return {
        seq: Math.floor(seq),
        orderId,
        ...(typeof data?.noticeVersion === 'string' && data.noticeVersion
          ? { noticeVersion: data.noticeVersion }
          : {}),
        ...(typeof data?.serverTimestampUTC === 'string' && data.serverTimestampUTC
          ? { serverTimestampUTC: data.serverTimestampUTC }
          : {}),
        ...(typeof data?.serverTimestampIST === 'string' && data.serverTimestampIST
          ? { serverTimestampIST: data.serverTimestampIST }
          : {}),
        ...(typeof data?.ipAddress === 'string' && data.ipAddress
          ? { ipAddress: data.ipAddress }
          : {})
      };
    }
  }
  throw new Error(data?.error || 'Unable to reserve a unique sequential Document ID.');
}

let cachedNextIdHint: { seq: number; orderId: string; fetchedAt: number } | null = null;
let inFlightNextIdPromise: Promise<{ seq: number; orderId: string }> | null = null;

/**
 * Fetches the next candidate app-wide Document ID (cot_har_1, cot_har_2, ...)
 * without incrementing the global counter yet.
 */
export async function fetchNextGlobalDocumentId(): Promise<{ seq: number; orderId: string }> {
  if (cachedNextIdHint && Date.now() - cachedNextIdHint.fetchedAt < 10_000) {
    return { seq: cachedNextIdHint.seq, orderId: cachedNextIdHint.orderId };
  }
  if (!inFlightNextIdPromise) {
    inFlightNextIdPromise = (async () => {
      try {
        const res = await fetch('/api/document-counter/next', {
          method: 'GET',
          cache: 'no-store'
        });
        if (res.ok) {
          const data = await res.json();
          const seq = Number(data?.nextSeq);
          if (Number.isFinite(seq) && seq >= 1) {
            const orderId =
              typeof data?.documentId === 'string' && data.documentId
                ? data.documentId
                : `cot_har_${Math.floor(seq)}`;
            cachedNextIdHint = { seq: Math.floor(seq), orderId, fetchedAt: Date.now() };
            return { seq: Math.floor(seq), orderId };
          }
        }
      } catch (err) {
        console.warn('[Document Counter] Could not fetch next global ID:', err);
      }
      return cachedNextIdHint
        ? { seq: cachedNextIdHint.seq, orderId: cachedNextIdHint.orderId }
        : { seq: 1, orderId: 'cot_har_1' };
    })().finally(() => {
      inFlightNextIdPromise = null;
    });
  }
  return await inFlightNextIdPromise;
}

/**
 * Confirms an already-reserved Document ID or atomically allocates one if none was reserved.
 */
export async function commitGlobalDocumentId(
  reservedOrderId?: string
): Promise<{ seq: number; orderId: string } | null> {
  try {
    const res = await fetch('/api/document-counter/commit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reservedOrderId ? { reservedOrderId } : {})
    });
    if (res.ok) {
      const data = await res.json();
      const seq = Number(data?.seq);
      if (Number.isFinite(seq) && seq >= 1) {
        const orderId =
          typeof data?.documentId === 'string' && data.documentId
            ? data.documentId
            : `cot_har_${Math.floor(seq)}`;
        return { seq: Math.floor(seq), orderId };
      }
    }
  } catch (err) {
    console.warn('[Document Counter] Failed to commit global ID:', err);
  }
  return null;
}

export function generateSequentialOrderId(): string {
  return `cot_har_${Date.now()}`;
}

export function getInstantCandidateOrderId(): string {
  if (cachedNextIdHint && Date.now() - cachedNextIdHint.fetchedAt < 120_000) {
    const chosen = cachedNextIdHint.orderId;
    const nextSeq = cachedNextIdHint.seq + 1;
    cachedNextIdHint = {
      seq: nextSeq,
      orderId: `cot_har_${nextSeq}`,
      fetchedAt: cachedNextIdHint.fetchedAt
    };
    return chosen;
  }
  return generateSequentialOrderId();
}

export interface LightweightMetadata {
  firstPartyName: string;
  formName: string;
  timestamp: string;
  totalPrice: number | string;
  orderId?: string;
  docDate?: string;
  docTime?: string;
  deliveryType?: string;
  showStatus?: ShowStatusType;
  submissionType?: 'form' | 'request';
}

export interface UploadedDocumentPayload {
  fieldLabel: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploaded: boolean;
  dataUrl?: string;
}

export interface AnnotatedField {
  label: string;
  rawLabel?: string;
  value: any;
  displayValue?: any;
  optional: boolean;
  requirement?: 'Mandatory' | 'Optional';
  filled: boolean;
  fieldType?: 'input' | 'checkbox';
  status:
    | 'Mandatory - Filled'
    | 'Mandatory - Not Filled'
    | 'Optional - Filled'
    | 'Optional - Not Filled';
}

export interface DossierSection {
  pageNumber?: number | string;
  sectionTitle: string;
  fields: AnnotatedField[];
}

export type ShowStatusType = 'Form' | 'Request 1-Hour Callback' | 'Request';

export interface SubmissionOverview {
  showStatus?: ShowStatusType;
  orderId: string;
  requestType: string;
  mainCategory: string;
  subCategory: string;
  documentTitle: string;
  submittedDate: string;
  submittedTime: string;
  submittedTimestampISO: string;
}

export interface AddressComponents {
  house_flat_building: string;
  street_or_road: string;
  area: string;
  landmark_optional: string;
  city: string;
  state_or_ut: string;
  pin_code: string;
}

/**
 * Computes exact local Indian Date & Time with seconds for top-level Website 2 display.
 */
export function formatSubmissionDateTime(dateInput: Date = new Date()): {
  submittedDate: string;
  submittedTime: string;
  submittedTimestampISO: string;
} {
  const submittedTimestampISO = dateInput.toISOString();
  try {
    const submittedDate = dateInput.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata'
    });
    const submittedTime = dateInput.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata'
    });
    return { submittedDate, submittedTime, submittedTimestampISO };
  } catch {
    return {
      submittedDate: submittedTimestampISO.split('T')[0],
      submittedTime: submittedTimestampISO.split('T')[1]?.slice(0, 8) || '',
      submittedTimestampISO
    };
  }
}

/**
 * Helper to create a structured annotated field so optional & empty fields are NEVER omitted.
 * Marks Mandatory vs (Optional) in the label/metadata and leaves unfilled optional values blank ('') with explicit status.
 */
export function fieldEntry(
  label: string,
  value: any,
  optional = false,
  _legacyUnused?: string[]
): AnnotatedField {
  let filled = false;
  if (Array.isArray(value)) {
    filled = value.length > 0;
  } else if (typeof value === 'boolean') {
    filled = true;
  } else if (typeof value === 'number') {
    filled = !Number.isNaN(value);
  } else if (value && typeof value === 'object') {
    filled = Object.keys(value).length > 0;
  } else if (value !== undefined && value !== null) {
    filled = String(value).trim().length > 0;
  }

  const normalizedValue = filled ? value : '';
  const requirement: 'Mandatory' | 'Optional' = optional ? 'Optional' : 'Mandatory';
  const formattedLabel = /\((optional|mandatory)\)/i.test(label)
    ? label
    : `${label} (${requirement})`;

  const status: AnnotatedField['status'] = optional
    ? filled
      ? 'Optional - Filled'
      : 'Optional - Not Filled'
    : filled
    ? 'Mandatory - Filled'
    : 'Mandatory - Not Filled';

  return {
    label: formattedLabel,
    rawLabel: label,
    value: normalizedValue,
    displayValue: filled ? value : '',
    optional,
    requirement,
    filled,
    fieldType: 'input',
    status
  };
}

/**
 * Emits a clean checkbox declaration field without raw booleans,
 * "Ticked (Checked)" / "Not Ticked (Unchecked)" boilerplate, or option lists.
 * Unchecked optional checkboxes remain blank ('') with 'Optional - Not Filled'.
 */
export function checkboxEntry(
  label: string,
  checked: boolean,
  optional = false,
  confirmedValue?: string
): AnnotatedField {
  const isChecked = Boolean(checked);
  const requirement: 'Mandatory' | 'Optional' = optional ? 'Optional' : 'Mandatory';
  const formattedLabel = /\((optional|mandatory)\)/i.test(label)
    ? label
    : `${label} (${requirement})`;
  const displayVal = isChecked
    ? confirmedValue || `Agreed & Confirmed: ${label}`
    : '';

  return {
    label: formattedLabel,
    rawLabel: label,
    value: displayVal,
    displayValue: displayVal,
    optional,
    requirement,
    filled: isChecked,
    fieldType: 'checkbox',
    status: optional
      ? isChecked
        ? 'Optional - Filled'
        : 'Optional - Not Filled'
      : isChecked
      ? 'Mandatory - Filled'
      : 'Mandatory - Not Filled'
  };
}

/**
 * Normalizes an AddressData object or comma-separated Indian address string into 7 clean components,
 * preserving Landmark (Optional) as '' when omitted.
 */
export function parseAddressComponents(
  addressStr?: string,
  details?: Partial<{
    flatBuilding: string;
    areaStreet: string;
    areaOrSociety: string;
    landmark: string;
    city: string;
    state: string;
    pincode: string;
  }> | null
): AddressComponents {
  if (
    details &&
    (details.flatBuilding ||
      details.areaStreet ||
      details.areaOrSociety ||
      details.city ||
      details.pincode)
  ) {
    return {
      house_flat_building: (details.flatBuilding || '').trim(),
      street_or_road: (details.areaStreet || '').trim(),
      area: (details.areaOrSociety || '').trim(),
      landmark_optional: (details.landmark || '').trim(),
      city: (details.city || '').trim(),
      state_or_ut: (details.state || '').trim(),
      pin_code: (details.pincode || '').trim()
    };
  }

  const raw = (addressStr || '').trim();
  if (!raw) {
    return {
      house_flat_building: '',
      street_or_road: '',
      area: '',
      landmark_optional: '',
      city: '',
      state_or_ut: '',
      pin_code: ''
    };
  }

  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  let pin_code = '';
  let landmark_optional = '';
  const remaining: string[] = [];

  for (const part of parts) {
    const pinMatch = /^PIN\s*:\s*(\d{6})$/i.exec(part) || /^(\d{6})$/.exec(part);
    if (pinMatch) {
      pin_code = pinMatch[1];
      continue;
    }
    const lmMatch = /^Near\s+(.+)$/i.exec(part);
    if (lmMatch) {
      landmark_optional = lmMatch[1].trim();
      continue;
    }
    remaining.push(part);
  }

  const state_or_ut = remaining.length >= 2 ? remaining.pop() || '' : '';
  const city = remaining.length >= 2 ? remaining.pop() || '' : '';
  const house_flat_building = remaining[0] || raw;
  const street_or_road = remaining[1] || '';
  const area = remaining.slice(2).join(', ');

  return {
    house_flat_building,
    street_or_road,
    area,
    landmark_optional,
    city,
    state_or_ut,
    pin_code
  };
}

/**
 * Emits labeled per-party or property address sub-fields in exact AddressFieldGroup visual sequence:
 * State / Union Territory -> PIN Code -> City -> Area (or Society Name / Locality)
 * -> Landmark (Optional, standard variant only) -> House No. / Flat No. / Building Name (or Building No.) -> Street / Road Name.
 */
export function buildAddressAnnotatedFields(
  partyPrefix: string,
  addressStr?: string,
  details?: Partial<{
    flatBuilding: string;
    areaStreet: string;
    areaOrSociety: string;
    landmark: string;
    city: string;
    state: string;
    pincode: string;
  }> | null,
  optional = false,
  variant: 'standard' | 'property' = 'standard'
): AnnotatedField[] {
  const c = parseAddressComponents(addressStr, details);
  const areaLabel = variant === 'property' ? 'Society Name / Locality' : 'Area';
  const buildingLabel =
    variant === 'property'
      ? 'House No. / Flat No. / Building No.'
      : 'House No. / Flat No. / Building Name';

  return [
    fieldEntry(`${partyPrefix} State / Union Territory`, c.state_or_ut, optional),
    fieldEntry(`${partyPrefix} PIN Code`, c.pin_code, optional),
    fieldEntry(`${partyPrefix} City`, c.city, optional),
    fieldEntry(`${partyPrefix} ${areaLabel}`, c.area, optional),
    ...(variant === 'standard'
      ? [fieldEntry(`${partyPrefix} Landmark`, c.landmark_optional, true)]
      : []),
    fieldEntry(`${partyPrefix} ${buildingLabel}`, c.house_flat_building, optional),
    fieldEntry(`${partyPrefix} Street / Road Name`, c.street_or_road, optional)
  ];
}

export function buildSubmissionOverview(params: {
  showStatus?: ShowStatusType;
  orderId: string;
  requestType: string;
  mainCategory: string;
  subCategory: string;
  availableCategories?: string[];
  availableSubCategories?: string[];
  documentTitle: string;
  date?: Date;
}): SubmissionOverview {
  const { submittedDate, submittedTime, submittedTimestampISO } = formatSubmissionDateTime(
    params.date || new Date()
  );
  return {
    ...(params.showStatus ? { showStatus: params.showStatus } : {}),
    orderId: params.orderId,
    requestType: params.requestType,
    mainCategory: params.mainCategory,
    subCategory: params.subCategory,
    documentTitle: params.documentTitle,
    submittedDate,
    submittedTime,
    submittedTimestampISO
  };
}

/**
 * Reads a user-selected File object into base64 dataUrl + metadata for real Website 2 transmission.
 * Enforces 1.8 MB per-file limit to keep serverless JSON bodies within Vercel limits.
 */
export async function readFileAsUploadPayload(
  file: File,
  fieldLabel: string,
  maxBytes = 1.8 * 1024 * 1024
): Promise<UploadedDocumentPayload | null> {
  if (!file) return null;
  if (file.size > maxBytes) {
    showToast(
      `File "${file.name}" is too large (${(file.size / (1024 * 1024)).toFixed(
        2
      )} MB). Please upload a file under 1.8 MB.`,
      'warning',
      5000
    );
    return null;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        fieldLabel,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        uploaded: true,
        dataUrl: typeof reader.result === 'string' ? reader.result : undefined
      });
    };
    reader.onerror = () => {
      showToast(`Could not read file "${file.name}". Please try another file.`, 'error', 4000);
      resolve(null);
    };
    reader.readAsDataURL(file);
  });
}

export interface EncryptedSubmissionResult {
  encryptedPayload: string;
  signature: string;
  websiteBUrl: string;
  timestamp: string;
  rawFormData?: Record<string, any>;
}

/**
 * Packages the combined form payload on the client.
 * Actual AES-256 encryption (with PUBLIC_KEY) and HMAC-SHA256 signing (with WEBSITE_SECRET_KEY)
 * execute strictly on the server inside /api/website-b/relay so zero secrets ever exist in browser code.
 */
export function encryptFormDataAndSign(formData: Record<string, any>): EncryptedSubmissionResult {
  const timestamp = new Date().toISOString();
  return {
    encryptedPayload: '',
    signature: '',
    websiteBUrl: WEBSITE_B_API_ENDPOINT,
    timestamp,
    rawFormData: formData
  };
}

/**
 * Saves ONLY lightweight basic metadata to Website 1's Neon PostgreSQL backend:
 * - Order / Document ID
 * - First Party Name (Applicant's Name)
 * - Document / Form Name
 * - Date & Exact Time (IST Date, IST Time, ISO Timestamp)
 * - Total Price / Amount
 * - Nature of Delivery / Type
 */
export async function saveLightweightMetadata(
  metadata: LightweightMetadata,
  options?: { keepalive?: boolean }
): Promise<{ success: boolean; error?: string }> {
  try {
    const rawTs = metadata.timestamp || new Date().toISOString();
    const parsedDate = new Date(rawTs);
    const validDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
    const docDate =
      metadata.docDate ||
      validDate.toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    const docTime =
      metadata.docTime ||
      validDate.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });

    const response = await fetch('/api/orders/metadata', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      ...(options?.keepalive ? { keepalive: true } : {}),
      body: JSON.stringify({
        orderId: metadata.orderId || '',
        firstPartyName: metadata.firstPartyName,
        formName: metadata.formName,
        docDate,
        docTime,
        timestamp: validDate.toISOString(),
        totalPrice: String(metadata.totalPrice),
        deliveryType: metadata.deliveryType || 'Digital Copy',
        showStatus:
          metadata.showStatus ||
          (metadata.submissionType === 'request' ? 'Request' : 'Form'),
        submissionType:
          metadata.submissionType ||
          (metadata.showStatus === 'Request' || metadata.showStatus === 'Request 1-Hour Callback'
            ? 'request'
            : 'form')
      })
    });

    if (!response.ok) {
      console.warn('Metadata server save responded with non-200:', response.status);
      return { success: false, error: `HTTP ${response.status}` };
    }
    return { success: true };
  } catch (err: any) {
    console.warn('Metadata server save failed:', err);
    return { success: false, error: err?.message || 'Network error' };
  }
}

export interface ServerBSyncResult {
  success: boolean;
  deliveredDirect: boolean;
  status: 'synced' | 'failed';
  message: string;
  error?: string;
  endpoint: string;
  committedOrderId?: string;
}

export interface ProofOfDocumentSection {
  sectionNumber: 2;
  sectionName: 'Proof of Document';
  pageNumber: 'Proof';
  sectionTitle: 'Proof of Document';
  fields: AnnotatedField[];
}

export function buildProofOfDocumentSection(
  consentProof: ConsentProofPayload | null | undefined,
  fallbackOrderId: string,
  fallbackDocTitle: string
): ProofOfDocumentSection {
  const documentId = consentProof?.documentId || fallbackOrderId;
  const draftReferenceId = consentProof?.draftReferenceId || fallbackOrderId;
  const documentType = consentProof?.documentType || fallbackDocTitle;
  const noticeVersion = consentProof?.noticeVersion || getDefaultNoticeVersion();
  const actionEvent = consentProof?.actionEvent || 'I Agree & Submit';
  const importantLegalNotice = consentProof?.importantLegalNotice || IMPORTANT_LEGAL_NOTICE_TEXT;
  const declarations: ConsentDeclarationRecord[] =
    Array.isArray(consentProof?.declarations) && consentProof.declarations.length > 0
      ? consentProof.declarations
      : FINAL_LEGAL_DECLARATION_CHECKBOXES.map((item) => ({
          id: item.id,
          statement: item.fullText,
          status: 'Not Accepted' as const
        }));
  const clientTimestamp = consentProof?.clientTimestamp || new Date().toISOString();
  const serverTimestampUTC = consentProof?.serverTimestampUTC || '';
  const serverTimestampIST = consentProof?.serverTimestampIST || '';
  const ipAddress = consentProof?.ipAddress || '';
  const userAgent =
    consentProof?.userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : '');

  const fields: AnnotatedField[] = [
    fieldEntry('Document ID', documentId, false),
    fieldEntry('Draft Reference ID', draftReferenceId, false),
    fieldEntry('Document Type', documentType, false),
    fieldEntry('Notice Version', noticeVersion, false),
    fieldEntry('Action Event', actionEvent, false),
    fieldEntry('Important Legal Notice & User Indemnity', importantLegalNotice, false),
    ...declarations.map((d) =>
      checkboxEntry(d.statement, d.status === 'Accepted', false, 'Accepted')
    ),
    fieldEntry('Client Timestamp (ISO)', clientTimestamp, false),
    fieldEntry('Server Timestamp (UTC)', serverTimestampUTC, true),
    fieldEntry('Server Timestamp (IST)', serverTimestampIST, true),
    fieldEntry('Client IP Address', ipAddress, true),
    fieldEntry('User Agent', userAgent, true)
  ];

  return {
    sectionNumber: 2,
    sectionName: 'Proof of Document',
    pageNumber: 'Proof',
    sectionTitle: 'Proof of Document',
    fields
  };
}

export interface PhotoAnnexureLogSection {
  sectionNumber: 3;
  sectionName: 'Annexure Photo Evidence Log';
  pageNumber: 'Annexure Log';
  sectionTitle: 'Annexure Photo Evidence Log';
  fields: AnnotatedField[];
}

function sanitizePhotoAnnexureLogForPayload(
  rawLog: any,
  fallbackOrderId: string
): Record<string, any> | null {
  if (!rawLog || typeof rawLog !== 'object') return null;
  const rawPhotos = Array.isArray(rawLog.photos) ? rawLog.photos : [];
  if (rawPhotos.length === 0) return null;

  const photos = rawPhotos
    .filter((p: any) => p && typeof p === 'object')
    .map((p: any) => {
      const publicId = String(p.public_id || p.publicId || p.assetRef || '');
      const bytes = Number.isFinite(Number(p.bytes ?? p.sizeBytes))
        ? Number(p.bytes ?? p.sizeBytes)
        : 0;
      const uploadedAt = String(p.uploaded_at || p.uploadedAtISO || '');
      return {
        slotLabel: String(p.slotLabel || 'Device Photo'),
        isCustom: Boolean(p.isCustom),
        publicId,
        public_id: publicId,
        assetRef: String(p.assetRef || publicId),
        resource_type: String(p.resource_type || 'image'),
        type: String(p.type || 'authenticated'),
        fileName: String(p.fileName || ''),
        mimeType: String(p.mimeType || ''),
        format: String(p.format || ''),
        bytes,
        sizeBytes: bytes,
        sha256: String(p.sha256 || ''),
        uploaded_at: uploadedAt,
        uploadedAtISO: uploadedAt,
        linked: Boolean(p.linked)
      };
    });

  const declarations = Array.isArray(rawLog.declarations)
    ? rawLog.declarations.map((d: any) => ({
        id: String(d?.id || ''),
        statement: String(d?.statement || ''),
        status: d?.status === 'Accepted' ? 'Accepted' : 'Not Accepted'
      }))
    : [];

  return {
    orderId: String(rawLog.orderId || fallbackOrderId),
    sessionId: String(rawLog.sessionId || ''),
    deviceCategory: String(rawLog.deviceCategory || 'Electronics Gadget'),
    partyName: String(rawLog.partyName || 'Applicant'),
    wantsPhotoAnnexure: 'yes',
    hindiDeclarationText: String(rawLog.hindiDeclarationText || ''),
    declarations,
    photoCount: photos.length,
    photos,
    clientTimestamp: String(rawLog.clientTimestamp || new Date().toISOString()),
    serverTimestampUTC: String(rawLog.serverTimestampUTC || ''),
    serverTimestampIST: String(rawLog.serverTimestampIST || ''),
    ipAddress: String(rawLog.ipAddress || ''),
    userAgent: String(rawLog.userAgent || '')
  };
}

function buildPhotoAnnexureSection(
  log: Record<string, any>
): PhotoAnnexureLogSection {
  const photos = Array.isArray(log.photos) ? log.photos : [];
  const declarations = Array.isArray(log.declarations) ? log.declarations : [];

  const fields: AnnotatedField[] = [
    fieldEntry('Order ID', String(log.orderId || ''), false),
    fieldEntry('Annexure Session ID', String(log.sessionId || ''), false),
    fieldEntry('Device Category', String(log.deviceCategory || ''), false),
    fieldEntry('Applicant / Party Name', String(log.partyName || ''), false),
    fieldEntry('Total Attached Photos', String(photos.length), false),
    ...photos.map((p: any, idx: number) =>
      fieldEntry(
        `Photo ${idx + 1} — ${p.slotLabel || 'Device Photo'}`,
        `AssetRef: ${p.assetRef || p.publicId || 'N/A'} | PublicID: ${p.publicId || 'N/A'} | Type: ${p.mimeType || 'N/A'} | Size: ${Math.max(1, Math.round((Number(p.sizeBytes) || 0) / 1024))} KB | SHA-256: ${p.sha256 || 'N/A'} | Uploaded: ${p.uploadedAtISO || 'N/A'}`,
        true
      )
    ),
    ...declarations.map((d: any) =>
      checkboxEntry(
        String(d.statement || d.id || 'Annexure Confirmation'),
        d.status === 'Accepted',
        false,
        'Accepted'
      )
    ),
    fieldEntry('Client Timestamp (ISO)', String(log.clientTimestamp || ''), false),
    fieldEntry('Server Timestamp (UTC)', String(log.serverTimestampUTC || ''), true),
    fieldEntry('Server Timestamp (IST)', String(log.serverTimestampIST || ''), true),
    fieldEntry('Client IP Address', String(log.ipAddress || ''), true),
    fieldEntry('User Agent', String(log.userAgent || ''), true)
  ];

  return {
    sectionNumber: 3,
    sectionName: 'Annexure Photo Evidence Log',
    pageNumber: 'Annexure Log',
    sectionTitle: 'Annexure Photo Evidence Log',
    fields
  };
}

/**
 * Builds the canonical, zero-duplication payload sent from Website 1 to Website 2:
 * - Lean top-level routing/indexing fields
 * - `legalData`: `{ submissionOverview, documentSections: [Main Document, Proof of Document], consentProof }`
 * - No duplicate `structuredBlocks`, `block1..5`, `sections`, `registrationData`, `formData`, or `raw_payload`
 */
export function buildWebsiteBPayload(
  result: EncryptedSubmissionResult,
  metadata: LightweightMetadata,
  explicitFormData?: Record<string, any>
): Record<string, any> {
  const rawData: Record<string, any> = explicitFormData || result.rawFormData || {};

  const clientName =
    rawData.clientName ||
    rawData.client_name ||
    metadata.firstPartyName ||
    rawData.firstParty?.name ||
    rawData.firstPartyName ||
    rawData.landlord?.name ||
    rawData.landlordName ||
    rawData.tenant?.name ||
    rawData.tenantName ||
    rawData.applicantName ||
    rawData.step1?.legalName ||
    rawData.step1?.entrepreneurName ||
    rawData.name ||
    'Applicant';

  const clientPhone =
    rawData.clientPhone ||
    rawData.client_phone ||
    rawData.firstParty?.mobile ||
    rawData.firstParty?.phone ||
    rawData.firstPartyMobile ||
    rawData.landlord?.mobile ||
    rawData.landlordMobile ||
    rawData.tenant?.mobile ||
    rawData.tenantMobile ||
    rawData.applicantPhone ||
    rawData.step1?.mobile ||
    rawData.step1?.phone ||
    rawData.mobile ||
    rawData.phone ||
    rawData.shippingPhone ||
    '';

  const clientEmail =
    rawData.clientEmail ||
    rawData.client_email ||
    rawData.firstParty?.email ||
    rawData.firstPartyEmail ||
    rawData.landlord?.email ||
    rawData.landlordEmail ||
    rawData.applicantEmail ||
    rawData.step1?.email ||
    rawData.email ||
    '';

  const formName =
    metadata.formName ||
    rawData.submissionOverview?.documentTitle ||
    rawData.formName ||
    rawData.form_name ||
    rawData.documentTitle ||
    rawData.docTitle ||
    rawData.selectedDocTitle ||
    rawData.service ||
    'Legal Document';

  const category =
    rawData.submissionOverview?.mainCategory ||
    rawData.category ||
    rawData.documentCategory ||
    rawData.serviceCategory ||
    'Legal Documents';

  const state =
    rawData.state ||
    rawData.selectedState ||
    rawData.firstParty?.state ||
    rawData.landlord?.state ||
    rawData.step1?.state ||
    '';

  const orderId =
    metadata.orderId ||
    rawData.orderId ||
    rawData.urn ||
    generateSequentialOrderId();

  const uploadedDocuments: UploadedDocumentPayload[] = Array.isArray(rawData.uploadedDocuments)
    ? rawData.uploadedDocuments.filter(Boolean)
    : [];

  const fallbackDateTime = formatSubmissionDateTime(
    result.timestamp ? new Date(result.timestamp) : new Date()
  );

  const rawOverview = rawData.submissionOverview;
  const resolvedRequestType = String(rawOverview?.requestType || rawData.requestType || '');
  const showStatus: ShowStatusType =
    rawData.showStatus ||
    rawOverview?.showStatus ||
    (/1-hour callback/i.test(resolvedRequestType) && /agreement|affidavit|document/i.test(resolvedRequestType)
      ? 'Request 1-Hour Callback'
      : /registration request|insurance request|filing request|notice handling request|website & digital|bank loan|1-hour callback request \(registration\)/i.test(resolvedRequestType)
      ? 'Request'
      : 'Form');

  const submissionOverview: SubmissionOverview = rawOverview
    ? {
        showStatus,
        orderId: rawOverview.orderId || orderId,
        requestType: rawOverview.requestType || rawData.requestType || 'Legal Document Request',
        mainCategory: rawOverview.mainCategory || category,
        subCategory: rawOverview.subCategory || rawData.subCategory || formName,
        documentTitle: rawOverview.documentTitle || formName,
        submittedDate: rawOverview.submittedDate || fallbackDateTime.submittedDate,
        submittedTime: rawOverview.submittedTime || fallbackDateTime.submittedTime,
        submittedTimestampISO:
          rawOverview.submittedTimestampISO ||
          result.timestamp ||
          metadata.timestamp ||
          fallbackDateTime.submittedTimestampISO
      }
    : {
        showStatus,
        orderId,
        requestType: rawData.requestType || 'Legal Document Request',
        mainCategory: category,
        subCategory: rawData.subCategory || formName,
        documentTitle: formName,
        submittedDate: fallbackDateTime.submittedDate,
        submittedTime: fallbackDateTime.submittedTime,
        submittedTimestampISO:
          result.timestamp || metadata.timestamp || fallbackDateTime.submittedTimestampISO
      };

  const rawMainDocumentSteps: DossierSection[] = Array.isArray(rawData.sections)
    ? rawData.sections
    : [];

  const hasShowStatusStep = rawMainDocumentSteps.some(
    (s) => s?.sectionTitle === 'Show Status'
  );
  const mainDocumentSteps: DossierSection[] = hasShowStatusStep
    ? rawMainDocumentSteps
    : [
        {
          pageNumber: 0,
          sectionTitle: 'Show Status',
          fields: [fieldEntry('Show Status', showStatus, false)]
        },
        ...rawMainDocumentSteps
      ];

  const consentProof: ConsentProofPayload | null = rawData.consentProof || null;
  const proofSection = buildProofOfDocumentSection(consentProof, orderId, formName);
  const photoAnnexureLog = sanitizePhotoAnnexureLogForPayload(rawData.photoAnnexureLog, orderId);
  const annexureSection = photoAnnexureLog ? buildPhotoAnnexureSection(photoAnnexureLog) : null;

  const documentSections: Array<Record<string, any>> = [
    {
      sectionNumber: 1,
      sectionName: 'Main Document',
      steps: mainDocumentSteps,
      ...(uploadedDocuments.length > 0 ? { uploadedDocuments } : {})
    },
    proofSection,
    ...(annexureSection ? [annexureSection] : [])
  ];

  const normalizedLegalData: Record<string, any> = {
    showStatus,
    submissionOverview,
    documentSections,
    ...(consentProof ? { consentProof } : {}),
    ...(photoAnnexureLog ? { photoAnnexureLog } : {})
  };

  return {
    showStatus,
    orderId,
    referenceCode: orderId,
    formName,
    documentTitle: formName,
    category,
    ...(state ? { state } : {}),
    clientName,
    clientPhone: clientPhone || '',
    clientEmail,
    totalPrice: metadata.totalPrice,
    submittedDate: submissionOverview.submittedDate,
    submittedTime: submissionOverview.submittedTime,
    timestamp: result.timestamp || metadata.timestamp || new Date().toISOString(),
    submissionOverview,
    legalData: normalizedLegalData,
    ...(consentProof ? { consentProof } : {}),
    ...(photoAnnexureLog ? { photoAnnexureLog } : {}),
    source: 'Website A'
  };
}

/**
 * Sends the structured order & proof payload to Website A's backend relay (/api/website-b/relay),
 * which performs single-pass AES-256 encryption (PUBLIC_KEY) and HMAC-SHA256 signing (WEBSITE_SECRET_KEY)
 * strictly on the server before forwarding to Website B.
 */
export async function postEncryptedPayloadToWebsiteB(
  result: EncryptedSubmissionResult,
  metadata: LightweightMetadata,
  explicitFormData?: Record<string, any>
): Promise<ServerBSyncResult> {
  const payloadObject = buildWebsiteBPayload(result, metadata, explicitFormData);
  const postBody = JSON.stringify(payloadObject);

  let syncError: string | undefined = undefined;

  try {
    const relayRes = await fetch('/api/website-b/relay', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: postBody
    });

    const relayData = await relayRes.json().catch(() => null);
    const resolvedEndpoint =
      typeof relayData?.targetUrl === 'string' && relayData.targetUrl.trim()
        ? relayData.targetUrl.trim()
        : WEBSITE_B_API_ENDPOINT;

    if (relayRes.ok && (relayData?.success || relayData?.deliveredToWebsiteB)) {
      const committed = await commitGlobalDocumentId(payloadObject.orderId);
      return {
        success: true,
        deliveredDirect: false,
        status: 'synced',
        message: 'Document delivered successfully.',
        endpoint: resolvedEndpoint,
        committedOrderId: committed?.orderId || payloadObject.orderId
      };
    }

    syncError =
      relayData?.error ||
      `HTTP ${relayRes.status} ${relayRes.statusText || 'Error'}`;
  } catch (relayErr: any) {
    syncError = relayErr?.message || 'Unable to reach order relay server';
  }

  const errName = syncError || 'Website B unreachable';
  console.warn('[Website B Delivery Pending / Not Counted]:', errName);

  return {
    success: false,
    deliveredDirect: false,
    status: 'failed',
    message: `Sync Failed: [${errName}]`,
    error: syncError,
    endpoint: WEBSITE_B_API_ENDPOINT
  };
}

/**
 * Plays a crisp, Google Pay-style harmonic confirmation chime using Web Audio API.
 */
export function playConfirmationChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const notes = [
      { freq: 659.25, delay: 0, dur: 0.28, vol: 0.16 },
      { freq: 987.77, delay: 0.085, dur: 0.34, vol: 0.18 },
      { freq: 1318.51, delay: 0.17, dur: 0.55, vol: 0.2 }
    ];

    notes.forEach(({ freq, delay, dur, vol }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = ctx.currentTime + delay;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + dur + 0.04);
    });
  } catch {}
}

export interface ConsentDeclarationRecord {
  id: number;
  statement: string;
  status: 'Accepted' | 'Not Accepted';
}

export interface ConsentContextMetadata {
  documentId?: string;
  documentType?: string;
  draftReferenceId?: string;
}

export interface ConsentServerMetadata {
  serverTimestampUTC?: string;
  serverTimestampIST?: string;
  ipAddress?: string;
}

export interface ConsentProofPayload {
  documentId?: string;
  draftReferenceId?: string;
  documentType?: string;
  noticeVersion: string;
  actionEvent: 'I Agree & Submit';
  importantLegalNotice: string;
  declarations: ConsentDeclarationRecord[];
  allAccepted: boolean;
  clientTimestamp: string;
  serverTimestampUTC?: string;
  serverTimestampIST?: string;
  ipAddress?: string;
  userAgent: string;
}

export function getDefaultNoticeVersion(): string {
  const envVer =
    typeof import.meta !== 'undefined'
      ? (import.meta as any).env?.VITE_NOTICE_VERSION ||
        (import.meta as any).env?.NOTICE_VERSION
      : '';
  return typeof envVer === 'string' && envVer.trim() ? envVer.trim() : 'v1.0';
}

let cachedConsentConfig: {
  noticeVersion: string;
  serverTimestampUTC?: string;
  serverTimestampIST?: string;
  ipAddress?: string;
  fetchedAt: number;
} | null = null;
let inFlightConsentConfigPromise: Promise<{
  noticeVersion: string;
  serverTimestampUTC?: string;
  serverTimestampIST?: string;
  ipAddress?: string;
}> | null = null;

export function getCachedConsentNoticeConfig(): {
  noticeVersion: string;
  serverTimestampUTC?: string;
  serverTimestampIST?: string;
  ipAddress?: string;
} {
  if (cachedConsentConfig) {
    return {
      noticeVersion: cachedConsentConfig.noticeVersion,
      serverTimestampUTC: cachedConsentConfig.serverTimestampUTC,
      serverTimestampIST: cachedConsentConfig.serverTimestampIST,
      ipAddress: cachedConsentConfig.ipAddress
    };
  }
  return { noticeVersion: getDefaultNoticeVersion() };
}

export async function fetchConsentNoticeConfig(): Promise<{
  noticeVersion: string;
  serverTimestampUTC?: string;
  serverTimestampIST?: string;
  ipAddress?: string;
}> {
  if (cachedConsentConfig && Date.now() - cachedConsentConfig.fetchedAt < 300_000) {
    return getCachedConsentNoticeConfig();
  }
  if (!inFlightConsentConfigPromise) {
    const fallback = getDefaultNoticeVersion();
    inFlightConsentConfigPromise = (async () => {
      try {
        const res = await fetch('/api/consent/config', {
          method: 'GET',
          cache: 'no-store'
        });
        if (res.ok) {
          const data = await res.json();
          const resolved = {
            noticeVersion:
              typeof data?.noticeVersion === 'string' && data.noticeVersion.trim()
                ? data.noticeVersion.trim()
                : fallback,
            ...(typeof data?.serverTimestampUTC === 'string'
              ? { serverTimestampUTC: data.serverTimestampUTC }
              : {}),
            ...(typeof data?.serverTimestampIST === 'string'
              ? { serverTimestampIST: data.serverTimestampIST }
              : {}),
            ...(typeof data?.ipAddress === 'string' ? { ipAddress: data.ipAddress } : {})
          };
          cachedConsentConfig = { ...resolved, fetchedAt: Date.now() };
          return resolved;
        }
      } catch {
        // Fallback to default notice version
      }
      return { noticeVersion: fallback };
    })().finally(() => {
      inFlightConsentConfigPromise = null;
    });
  }
  return await inFlightConsentConfigPromise;
}

export function prefetchWizardNetworking(): void {
  void fetchConsentNoticeConfig();
  void fetchNextGlobalDocumentId();
}

export async function fetchConsentNoticeVersion(): Promise<string> {
  const cfg = await fetchConsentNoticeConfig();
  return cfg.noticeVersion;
}

/**
 * Builds the `consentProof` object attached inside the primary order payload
 * before encrypting once with PUBLIC_KEY and sending to Website B.
 */
export function buildConsentProof(
  declarationsInput: boolean[],
  noticeVersion: string,
  context?: ConsentContextMetadata,
  serverMeta?: ConsentServerMetadata
): ConsentProofPayload {
  const declarations: ConsentDeclarationRecord[] = FINAL_LEGAL_DECLARATION_CHECKBOXES.map(
    (item, idx) => ({
      id: item.id,
      statement: item.fullText,
      status: Boolean(declarationsInput[idx]) ? 'Accepted' : 'Not Accepted'
    })
  );
  const allAccepted = declarations.every((d) => d.status === 'Accepted');

  return {
    ...(context?.documentId ? { documentId: context.documentId } : {}),
    ...(context?.draftReferenceId ? { draftReferenceId: context.draftReferenceId } : {}),
    ...(context?.documentType ? { documentType: context.documentType } : {}),
    noticeVersion: noticeVersion || getDefaultNoticeVersion(),
    actionEvent: 'I Agree & Submit',
    importantLegalNotice: IMPORTANT_LEGAL_NOTICE_TEXT,
    declarations,
    allAccepted,
    clientTimestamp: new Date().toISOString(),
    ...(serverMeta?.serverTimestampUTC
      ? { serverTimestampUTC: serverMeta.serverTimestampUTC }
      : {}),
    ...(serverMeta?.serverTimestampIST
      ? { serverTimestampIST: serverMeta.serverTimestampIST }
      : {}),
    ...(serverMeta?.ipAddress ? { ipAddress: serverMeta.ipAddress } : {}),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : ''
  };
}

// ---------------------------------------------------------------------------
// Instant Submit + Zero Data Loss Durable Background Delivery Queue
// ---------------------------------------------------------------------------
const PENDING_SUBMISSIONS_STORAGE_KEY = 'ctc_pending_submissions_v1';

interface QueuedSubmissionJob {
  jobId: string;
  tempOrderId: string;
  reservedOrderId?: string;
  reservedMeta?: {
    noticeVersion?: string;
    serverTimestampUTC?: string;
    serverTimestampIST?: string;
    ipAddress?: string;
  };
  payloadObject: Record<string, any>;
  metadata: LightweightMetadata;
  metadataSaved: boolean;
  relayDelivered: boolean;
  attempts: number;
  nextRetryAt: number;
  createdAt: string;
}

let inMemoryFallbackJobs: QueuedSubmissionJob[] = [];
let isDrainingQueue = false;
let retryTimerId: number | null = null;
let queueInitialized = false;
const activeOrderResolvedCallbacks = new Map<string, (confirmedOrderId: string) => void>();

function readPendingJobs(): QueuedSubmissionJob[] {
  if (typeof window === 'undefined') return [...inMemoryFallbackJobs];
  try {
    const raw = window.localStorage.getItem(PENDING_SUBMISSIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const merged = [...parsed];
        for (const memJob of inMemoryFallbackJobs) {
          if (!merged.some((j) => j.jobId === memJob.jobId)) {
            merged.push(memJob);
          }
        }
        return merged;
      }
    }
  } catch {
    // ignore storage read error
  }
  return [...inMemoryFallbackJobs];
}

function writePendingJobs(jobs: QueuedSubmissionJob[]): void {
  inMemoryFallbackJobs = jobs;
  if (typeof window === 'undefined') return;
  try {
    if (jobs.length === 0) {
      window.localStorage.removeItem(PENDING_SUBMISSIONS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(PENDING_SUBMISSIONS_STORAGE_KEY, JSON.stringify(jobs));
    }
  } catch {
    // QuotaExceededError (e.g., large file uploads) falls back cleanly to inMemoryFallbackJobs
  }
}

function updateStoredLocalOrderId(tempOrderId: string, confirmedOrderId: string): void {
  if (typeof window === 'undefined' || !tempOrderId || !confirmedOrderId || tempOrderId === confirmedOrderId) {
    return;
  }
  updateOrderIdInScopedStorage(tempOrderId, confirmedOrderId);

  try {
    window.dispatchEvent(
      new CustomEvent('ctc-order-id-resolved', {
        detail: { tempOrderId, confirmedOrderId }
      })
    );
  } catch {
    // ignore
  }
}

function applyAuthoritativeOrderIdToPayload(
  payload: Record<string, any>,
  confirmedOrderId: string,
  meta?: {
    noticeVersion?: string;
    serverTimestampUTC?: string;
    serverTimestampIST?: string;
    ipAddress?: string;
  }
): Record<string, any> {
  const next = { ...payload };
  next.orderId = confirmedOrderId;
  next.referenceCode = confirmedOrderId;

  if (next.submissionOverview && typeof next.submissionOverview === 'object') {
    next.submissionOverview = { ...next.submissionOverview, orderId: confirmedOrderId };
  }
  if (next.consentProof && typeof next.consentProof === 'object') {
    next.consentProof = {
      ...next.consentProof,
      documentId: confirmedOrderId,
      draftReferenceId: confirmedOrderId,
      ...(meta?.noticeVersion ? { noticeVersion: meta.noticeVersion } : {}),
      ...(meta?.serverTimestampUTC ? { serverTimestampUTC: meta.serverTimestampUTC } : {}),
      ...(meta?.serverTimestampIST ? { serverTimestampIST: meta.serverTimestampIST } : {}),
      ...(meta?.ipAddress ? { ipAddress: meta.ipAddress } : {})
    };
  }
  if (next.legalData && typeof next.legalData === 'object') {
    const updatedOverview = next.legalData.submissionOverview
      ? { ...next.legalData.submissionOverview, orderId: confirmedOrderId }
      : undefined;

    const updatedSections = Array.isArray(next.legalData.documentSections)
      ? next.legalData.documentSections.map((sec: any) => {
          if (!sec || typeof sec !== 'object') return sec;
          if (sec.sectionNumber === 2 || sec.sectionName === 'Proof of Document') {
            return {
              ...sec,
              fields: Array.isArray(sec.fields)
                ? sec.fields.map((f: any) => {
                    if (!f || typeof f !== 'object') return f;
                    const lbl = f.rawLabel || f.label || '';
                    if (lbl === 'Document ID' || lbl === 'Draft Reference ID') {
                      return {
                        ...f,
                        value: confirmedOrderId,
                        displayValue: confirmedOrderId,
                        filled: true
                      };
                    }
                    if (lbl === 'Notice Version' && meta?.noticeVersion) {
                      return {
                        ...f,
                        value: meta.noticeVersion,
                        displayValue: meta.noticeVersion,
                        filled: true
                      };
                    }
                    if (lbl === 'Server Timestamp (UTC)' && meta?.serverTimestampUTC) {
                      return {
                        ...f,
                        value: meta.serverTimestampUTC,
                        displayValue: meta.serverTimestampUTC,
                        filled: true,
                        status: 'Optional - Filled'
                      };
                    }
                    if (lbl === 'Server Timestamp (IST)' && meta?.serverTimestampIST) {
                      return {
                        ...f,
                        value: meta.serverTimestampIST,
                        displayValue: meta.serverTimestampIST,
                        filled: true,
                        status: 'Optional - Filled'
                      };
                    }
                    if (lbl === 'Client IP Address' && meta?.ipAddress) {
                      return {
                        ...f,
                        value: meta.ipAddress,
                        displayValue: meta.ipAddress,
                        filled: true,
                        status: 'Optional - Filled'
                      };
                    }
                    return f;
                  })
                : sec.fields
            };
          }
          return sec;
        })
      : next.legalData.documentSections;

    next.legalData = {
      ...next.legalData,
      ...(updatedOverview ? { submissionOverview: updatedOverview } : {}),
      documentSections: updatedSections,
      ...(next.consentProof ? { consentProof: next.consentProof } : {})
    };
  }
  return next;
}

async function processSingleQueuedJob(job: QueuedSubmissionJob): Promise<QueuedSubmissionJob | null> {
  const working: QueuedSubmissionJob = { ...job };

  // 1. Ensure authoritative race-safe sequential ID (cot_har_<N>) & fresh server metadata
  if (!working.reservedOrderId) {
    try {
      const reserved = await reserveGlobalDocumentId();
      working.reservedOrderId = reserved.orderId;
      working.reservedMeta = {
        noticeVersion: reserved.noticeVersion,
        serverTimestampUTC: reserved.serverTimestampUTC,
        serverTimestampIST: reserved.serverTimestampIST,
        ipAddress: reserved.ipAddress
      };
      working.metadata = { ...working.metadata, orderId: reserved.orderId };
      working.payloadObject = applyAuthoritativeOrderIdToPayload(
        working.payloadObject,
        reserved.orderId,
        working.reservedMeta
      );

      updateStoredLocalOrderId(working.tempOrderId, reserved.orderId);
      const cb = activeOrderResolvedCallbacks.get(working.jobId);
      if (cb) {
        try {
          cb(reserved.orderId);
        } catch {}
      }
      cachedNextIdHint = {
        seq: reserved.seq + 1,
        orderId: `cot_har_${reserved.seq + 1}`,
        fetchedAt: Date.now()
      };
    } catch {
      working.attempts += 1;
      working.nextRetryAt = Date.now() + Math.min(60_000, 1500 * Math.pow(2, working.attempts - 1));
      return working;
    }
  }

  const confirmedOrderId = working.reservedOrderId;
  const relayBodyStr = JSON.stringify(working.payloadObject);
  const canKeepAliveRelay = relayBodyStr.length < 60_000;

  // 2. Execute lightweight metadata save AND Website B encrypted relay in parallel
  const tasks: Promise<void>[] = [];

  if (!working.metadataSaved) {
    tasks.push(
      saveLightweightMetadata(
        { ...working.metadata, orderId: confirmedOrderId },
        { keepalive: true }
      ).then((res) => {
        if (res.success) {
          working.metadataSaved = true;
        }
      })
    );
  }

  if (!working.relayDelivered) {
    tasks.push(
      fetch('/api/website-b/relay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        ...(canKeepAliveRelay ? { keepalive: true } : {}),
        body: relayBodyStr
      })
        .then(async (relayRes) => {
          const relayData = await relayRes.json().catch(() => null);
          if (relayRes.ok && (relayData?.success || relayData?.deliveredToWebsiteB)) {
            working.relayDelivered = true;
          }
        })
        .catch(() => {
          // Leave relayDelivered = false for retry
        })
    );
  }

  await Promise.all(tasks);

  if (working.metadataSaved && working.relayDelivered) {
    activeOrderResolvedCallbacks.delete(working.jobId);
    return null; // Done — remove from durable queue
  }

  working.attempts += 1;
  working.nextRetryAt =
    Date.now() + Math.min(60_000, 1500 * Math.pow(2, Math.min(working.attempts - 1, 5)));
  return working;
}

export async function drainPendingSubmissionQueue(): Promise<void> {
  if (isDrainingQueue) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  isDrainingQueue = true;
  if (retryTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(retryTimerId);
    retryTimerId = null;
  }

  try {
    let jobs = readPendingJobs();
    if (jobs.length === 0) return;

    const now = Date.now();
    const updatedJobs: QueuedSubmissionJob[] = [];
    let earliestNextRetry = Infinity;

    for (const job of jobs) {
      if (job.nextRetryAt > now) {
        updatedJobs.push(job);
        if (job.nextRetryAt < earliestNextRetry) earliestNextRetry = job.nextRetryAt;
        continue;
      }

      const remaining = await processSingleQueuedJob(job);
      if (remaining) {
        updatedJobs.push(remaining);
        if (remaining.nextRetryAt < earliestNextRetry) {
          earliestNextRetry = remaining.nextRetryAt;
        }
      }
    }

    writePendingJobs(updatedJobs);

    if (updatedJobs.length > 0 && typeof window !== 'undefined') {
      const waitMs = Math.max(1200, earliestNextRetry - Date.now());
      retryTimerId = window.setTimeout(() => {
        void drainPendingSubmissionQueue();
      }, waitMs);
    }
  } finally {
    isDrainingQueue = false;
  }
}

export function initBackgroundSubmissionQueue(): void {
  if (queueInitialized || typeof window === 'undefined') return;
  queueInitialized = true;

  window.addEventListener('online', () => {
    void drainPendingSubmissionQueue();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void drainPendingSubmissionQueue();
    }
  });

  // Flush any leftover submissions persisted from an earlier page close/reload
  window.setTimeout(() => {
    void drainPendingSubmissionQueue();
  }, 50);
}

/**
 * Queues the full encrypted payload + lightweight metadata into persistent storage
 * and starts background delivery + ID reservation immediately WITHOUT blocking the UI.
 * Guarantees zero data loss across concurrent traffic, slow networks, or early navigation.
 */
export function submitOrderInBackground(params: {
  result: EncryptedSubmissionResult;
  metadata: LightweightMetadata;
  explicitFormData?: Record<string, any>;
  alreadyReservedOrderId?: string;
  onOrderIdResolved?: (confirmedOrderId: string) => void;
}): { jobId: string; trackingOrderId: string } {
  initBackgroundSubmissionQueue();

  const trackingOrderId =
    params.alreadyReservedOrderId ||
    params.metadata.orderId ||
    getInstantCandidateOrderId();

  const metadataWithId: LightweightMetadata = {
    ...params.metadata,
    orderId: trackingOrderId
  };

  const payloadObject = buildWebsiteBPayload(
    params.result,
    metadataWithId,
    params.explicitFormData
  );

  const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const newJob: QueuedSubmissionJob = {
    jobId,
    tempOrderId: trackingOrderId,
    ...(params.alreadyReservedOrderId ? { reservedOrderId: params.alreadyReservedOrderId } : {}),
    payloadObject,
    metadata: metadataWithId,
    metadataSaved: false,
    relayDelivered: false,
    attempts: 0,
    nextRetryAt: 0,
    createdAt: new Date().toISOString()
  };

  if (params.onOrderIdResolved) {
    activeOrderResolvedCallbacks.set(jobId, params.onOrderIdResolved);
  }

  const currentJobs = readPendingJobs();
  writePendingJobs([...currentJobs, newJob]);

  // Trigger background delivery asynchronously (microtask/macrotask so UI transitions in 0ms)
  queueMicrotask(() => {
    void drainPendingSubmissionQueue();
  });

  return { jobId, trackingOrderId };
}
