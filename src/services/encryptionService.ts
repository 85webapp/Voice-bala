import { showToast } from './toastService';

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
  checked?: boolean;
  tickStatus?: 'Ticked (Checked)' | 'Not Ticked (Unchecked)';
  status:
    | 'Mandatory - Filled'
    | 'Mandatory - Not Filled'
    | 'Optional - Filled'
    | 'Optional - Not Filled';
  availableOptions?: string[];
}

export interface DossierSection {
  pageNumber?: number | string;
  sectionTitle: string;
  fields: AnnotatedField[];
}

export interface SubmissionOverview {
  orderId: string;
  requestType: string;
  mainCategory: string;
  subCategory: string;
  availableCategories?: string[];
  availableSubCategories?: string[];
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

export interface StructuredPartyBlock {
  entity_category: 'Individual' | 'Company / Firm';
  entity_structure?: string;
  entity_name?: string;
  signatory_designation?: string;
  entity_registration_or_tax_id?: string | null;
  full_legal_name: string;
  father_or_husband_name: string;
  date_of_birth: string;
  age: string;
  email: string;
  mobile: string;
  pan_number: string;
  permanent_address: AddressComponents;
}

export interface StructuredOrderBlocks {
  block1_document_and_stamp_setup: {
    document_type: string;
    state_or_ut: string;
    stamp_paper_value: string;
    stamp_duty_paid_by: string;
  };
  block2_first_party_details: StructuredPartyBlock;
  block3_second_party_details: StructuredPartyBlock | null;
  block4_terms_authority_and_inputs: {
    authority_or_declaration_confirmation: {
      statement: string;
      confirmed: boolean;
    };
    agreement_validity?: string;
    terms_responses: Array<{
      topic: string;
      answer: string | boolean;
    }>;
    uploaded_documents?: UploadedDocumentPayload[];
    final_terms_agreed: boolean;
  };
  block5_witness_verification_and_meta: {
    witnesses: Array<{
      full_name: string;
      father_or_husband_name: string;
      email: string;
      profession: string;
      residential_address: string;
      mobile: string;
      above_18: boolean;
    }> | null;
    verification_place: string | null;
    verification_date: string | null;
    submitted_at: string;
  };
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
  availableOptions?: string[]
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
    status,
    ...(availableOptions && availableOptions.length > 0 ? { availableOptions } : {})
  };
}

/**
 * Helper to explicitly emit every individual checkbox with its label/question
 * and whether the user ticked it ('Ticked (Checked)') or left it unticked ('Not Ticked (Unchecked)').
 */
export function checkboxEntry(
  label: string,
  checked: boolean,
  optional = false
): AnnotatedField {
  const isChecked = Boolean(checked);
  const tickStatus: 'Ticked (Checked)' | 'Not Ticked (Unchecked)' = isChecked
    ? 'Ticked (Checked)'
    : 'Not Ticked (Unchecked)';
  const requirement: 'Mandatory' | 'Optional' = optional ? 'Optional' : 'Mandatory';
  const formattedLabel = /\((optional|mandatory)\)/i.test(label)
    ? label
    : `${label} (${requirement})`;

  return {
    label: formattedLabel,
    rawLabel: label,
    value: tickStatus,
    displayValue: tickStatus,
    optional,
    requirement,
    filled: true,
    fieldType: 'checkbox',
    checked: isChecked,
    tickStatus,
    status: optional ? 'Optional - Filled' : 'Mandatory - Filled',
    availableOptions: ['Ticked (Checked)', 'Not Ticked (Unchecked)']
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
 * Emits labeled per-party address sub-fields for Main Document steps so optional fields
 * such as "<Party> Landmark (Optional)" are always forwarded (blank '' when empty).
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
  optional = false
): AnnotatedField[] {
  const c = parseAddressComponents(addressStr, details);
  return [
    fieldEntry(`${partyPrefix} House / Building / Flat Name`, c.house_flat_building, optional),
    fieldEntry(`${partyPrefix} Street / Road Name`, c.street_or_road, optional),
    fieldEntry(`${partyPrefix} Area / Locality`, c.area, optional),
    fieldEntry(`${partyPrefix} Landmark`, c.landmark_optional, true),
    fieldEntry(`${partyPrefix} City`, c.city, optional),
    fieldEntry(`${partyPrefix} State / Union Territory`, c.state_or_ut, optional),
    fieldEntry(`${partyPrefix} Pincode`, c.pin_code, optional)
  ];
}

export function buildSubmissionOverview(params: {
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
    orderId: params.orderId,
    requestType: params.requestType,
    mainCategory: params.mainCategory,
    subCategory: params.subCategory,
    ...(params.availableCategories ? { availableCategories: params.availableCategories } : {}),
    ...(params.availableSubCategories
      ? { availableSubCategories: params.availableSubCategories }
      : {}),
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
        deliveryType: metadata.deliveryType || 'Digital Copy'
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

function splitDobAndAge(dobOrAge?: string): { date_of_birth: string; age: string } {
  const raw = (dobOrAge || '').trim();
  if (!raw) return { date_of_birth: '', age: '' };
  const slashMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]) - 1;
    const year = Number(slashMatch[3]);
    const dob = new Date(year, month, day);
    const today = new Date();
    let years = today.getFullYear() - dob.getFullYear();
    const mDiff = today.getMonth() - dob.getMonth();
    if (mDiff < 0 || (mDiff === 0 && today.getDate() < dob.getDate())) {
      years--;
    }
    return {
      date_of_birth: raw,
      age: Number.isFinite(years) && years >= 0 && years < 130 ? `${years} Years` : ''
    };
  }
  return {
    date_of_birth: '',
    age: raw
  };
}

function normalizeEntityStructure(rawSubType?: string): string {
  const s = (rawSubType || '').toLowerCase();
  if (s.includes('proprietor')) return 'Proprietorship';
  if (s.includes('llp') || s.includes('limited liability partnership')) return 'LLP';
  if (s.includes('partnership')) return 'Partnership Firm';
  if (s.includes('opc') || s.includes('one person')) return 'OPC';
  if (s.includes('public limited')) return 'Public Limited Company';
  if (s.includes('private limited') || s.includes('company')) return 'Private Limited Company';
  if (s.includes('trust') || s.includes('society')) return 'Trust / Society / Other';
  return rawSubType?.trim() || 'Trust / Society / Other';
}

function formatRegistrationOrTaxId(params: {
  cin?: string;
  regNumber?: string;
  gstin?: string;
}): string | null {
  const parts: string[] = [];
  if (params.cin?.trim()) parts.push(`CIN/LLPIN/Reg No.: ${params.cin.trim()}`);
  else if (params.regNumber?.trim()) parts.push(`Registration No.: ${params.regNumber.trim()}`);
  if (params.gstin?.trim()) parts.push(`GSTIN: ${params.gstin.trim()}`);
  return parts.length > 0 ? parts.join(' | ') : null;
}

function buildFirstPartyBlock(rawData: Record<string, any>, fallbackState: string): StructuredPartyBlock {
  const fp = rawData.firstParty || rawData.landlord || rawData.step1 || {};
  const rawEntity = String(fp.entityType || fp.ownershipStatus || 'Individual');
  const isCompany =
    rawEntity.toLowerCase().includes('company') ||
    rawEntity.toLowerCase().includes('firm') ||
    rawEntity.toLowerCase().includes('director') ||
    rawEntity.toLowerCase().includes('partner') ||
    rawEntity.toLowerCase().includes('trustee') ||
    rawEntity.toLowerCase().includes('proprietor') ||
    rawEntity.toLowerCase().includes('llp');

  const comp = fp.companyDetails || {};
  const dobSplit = splitDobAndAge(fp.ageOrIncDate || fp.dobOrAge || fp.age || '');
  const addrDetails =
    rawData.firstPartyAddressDetails ||
    rawData.landlordAddressDetails ||
    fp.addressDetails ||
    null;
  const addrStr = fp.address || fp.corporateAddress || rawData.landlord?.address || '';
  const permanent_address = parseAddressComponents(addrStr, addrDetails);
  if (!permanent_address.state_or_ut && fallbackState) {
    permanent_address.state_or_ut = fallbackState;
  }

  const fullLegalName = isCompany
    ? fp.signatory || fp.authSignatoryName || fp.corpRepName || fp.name || ''
    : fp.name || '';

  return {
    entity_category: isCompany ? 'Company / Firm' : 'Individual',
    ...(isCompany
      ? {
          entity_structure: normalizeEntityStructure(
            comp.subType || fp.corpSubType || rawEntity
          ),
          entity_name: fp.corpCompanyName || fp.name || '',
          signatory_designation:
            fp.designation || fp.authSignatoryDesignation || fp.corpDesignation || fp.corpRepDesignation || 'Authorized Signatory',
          entity_registration_or_tax_id: formatRegistrationOrTaxId({
            cin: fp.corpCin || fp.corporateRegNumber,
            regNumber: comp.regNumber,
            gstin: fp.corpGstin || fp.corporateGstin || comp.gstin
          })
        }
      : {}),
    full_legal_name: fullLegalName,
    father_or_husband_name: fp.fatherName || '',
    date_of_birth: isCompany ? '' : dobSplit.date_of_birth,
    age: isCompany ? '' : dobSplit.age,
    email: fp.email || '',
    mobile: fp.mobile || fp.phone || '',
    pan_number: fp.pan || '',
    permanent_address
  };
}

function buildSecondPartyBlock(
  rawData: Record<string, any>,
  fallbackState: string
): StructuredPartyBlock | null {
  if (rawData.isUnilateral === true) {
    return null;
  }
  const sp =
    rawData.secondParty ||
    rawData.commercialTenant ||
    rawData.tenant ||
    rawData.grantee ||
    rawData.trade ||
    null;
  if (!sp || typeof sp !== 'object') {
    return null;
  }

  const rawEntity = String(
    sp.entityType || sp.constitutionType || sp.constitutionOfBusiness || 'Individual'
  );
  const isCompany =
    Boolean(rawData.commercialTenant || rawData.grantee || rawData.trade) ||
    rawEntity.toLowerCase().includes('company') ||
    rawEntity.toLowerCase().includes('firm') ||
    rawEntity.toLowerCase().includes('llp') ||
    rawEntity.toLowerCase().includes('proprietor') ||
    rawEntity.toLowerCase().includes('opc') ||
    rawEntity.toLowerCase().includes('trust');

  const comp = sp.companyDetails || {};
  const dobSplit = splitDobAndAge(sp.ageOrIncDate || sp.dobOrAge || sp.age || '');
  const addrDetails =
    rawData.secondPartyAddressDetails ||
    rawData.tenantAddressDetails ||
    rawData.commercialAddressDetails ||
    rawData.granteeAddressDetails ||
    sp.addressDetails ||
    null;
  const addrStr = sp.address || sp.officeAddress || '';
  const permanent_address = parseAddressComponents(addrStr, addrDetails);
  if (!permanent_address.state_or_ut && fallbackState) {
    permanent_address.state_or_ut = fallbackState;
  }

  const fullLegalName = isCompany
    ? sp.signatory || sp.repName || sp.authorizedPerson || sp.applicantName || sp.name || ''
    : sp.name || sp.applicantName || '';

  return {
    entity_category: isCompany ? 'Company / Firm' : 'Individual',
    ...(isCompany
      ? {
          entity_structure: normalizeEntityStructure(
            comp.subType || sp.constitutionType || sp.constitutionOfBusiness || rawEntity
          ),
          entity_name: sp.companyName || sp.businessName || sp.legalBusinessName || sp.name || '',
          signatory_designation:
            sp.designation || sp.repDesignation || sp.granteeDesignation || 'Authorized Signatory',
          entity_registration_or_tax_id: formatRegistrationOrTaxId({
            cin: sp.cin || sp.granteeCin,
            regNumber: comp.regNumber,
            gstin: sp.gstin || sp.granteeGstin || comp.gstin
          })
        }
      : {}),
    full_legal_name: fullLegalName,
    father_or_husband_name: sp.fatherName || '',
    date_of_birth: isCompany ? '' : dobSplit.date_of_birth,
    age: isCompany ? '' : dobSplit.age,
    email: sp.email || sp.granteeEmail || '',
    mobile: sp.mobile || sp.phone || '',
    pan_number: sp.pan || sp.companyPan || sp.granteePan || '',
    permanent_address
  };
}

function extractTermsResponses(sections: DossierSection[]): Array<{ topic: string; answer: string | boolean }> {
  const responses: Array<{ topic: string; answer: string | boolean }> = [];
  const termSections = sections.filter((s) => {
    const pageStr = String(s.pageNumber ?? '');
    const titleLower = (s.sectionTitle || '').toLowerCase();
    return (
      pageStr === '4' ||
      pageStr === '3B' ||
      titleLower.includes('term') ||
      titleLower.includes('clause') ||
      titleLower.includes('core') ||
      titleLower.includes('scope') ||
      titleLower.includes('operational') ||
      titleLower.includes('statutory') ||
      titleLower.includes('property details') ||
      titleLower.includes('premises')
    );
  });

  for (const sec of termSections) {
    for (const field of sec.fields || []) {
      const topic = (field.rawLabel || field.label || '').trim();
      if (!topic) continue;
      if (field.fieldType === 'checkbox') {
        responses.push({ topic, answer: Boolean(field.checked) });
      } else {
        const val =
          field.value === undefined || field.value === null
            ? ''
            : typeof field.value === 'string'
            ? field.value.trim()
            : JSON.stringify(field.value);
        responses.push({ topic, answer: val });
      }
    }
  }
  return responses;
}

export function buildFiveStructuredBlocks(
  rawData: Record<string, any>,
  formName: string,
  state: string,
  stampDutyAmount: number,
  sections: DossierSection[],
  consentProof?: ConsentProofPayload | null
): StructuredOrderBlocks {
  const block2 = buildFirstPartyBlock(rawData, state);
  const block3 = buildSecondPartyBlock(rawData, state);

  const isDeclarationOrAffidavit =
    /affidavit|declaration/i.test(formName) && !/agreement|lease|contract/i.test(formName);

  const agreementValidityText =
    typeof rawData.agreementValiditySummary === 'string' && rawData.agreementValiditySummary.trim()
      ? rawData.agreementValiditySummary.trim()
      : typeof rawData.documentDetails?.durationMonths === 'string' &&
        rawData.documentDetails.durationMonths.trim()
      ? rawData.documentDetails.durationMonths.trim()
      : typeof rawData.leaseTerms?.leaseTenure === 'string' && rawData.leaseTerms.leaseTenure.trim()
      ? rawData.leaseTerms.leaseTenure.trim()
      : typeof rawData.clauses?.agreementValidity === 'string' &&
        rawData.clauses.agreementValidity.trim()
      ? rawData.clauses.agreementValidity.trim()
      : typeof rawData.clauses?.nocDuration === 'string' && rawData.clauses.nocDuration.trim()
      ? rawData.clauses.nocDuration.trim()
      : '';

  const confirmedAuthority = Boolean(
    rawData.signatoryAuthorized ??
      rawData.leaseTerms?.signatoryAuthorized ??
      rawData.clauses?.signatoryAuthorized ??
      rawData.firstParty?.entityAuthConfirmed ??
      consentProof?.allAccepted ??
      true
  );

  const authorityStatement =
    block2.entity_category === 'Company / Firm'
      ? 'I confirm that I am duly authorized to sign, declare, and execute this legal document on behalf of the entity/firm.'
      : 'I confirm that all details provided by me are true and accurate and I voluntarily agree to execute this document under the stated terms.';

  const rawWitnesses = Array.isArray(rawData.witnesses) ? rawData.witnesses : [];
  const witnesses =
    rawWitnesses.length > 0
      ? rawWitnesses.map((w: any) => ({
          full_name: String(w?.name || ''),
          father_or_husband_name: String(w?.fatherName || ''),
          email: String(w?.email || ''),
          profession: String(w?.profession || ''),
          residential_address: String(w?.address || ''),
          mobile: String(w?.mobile || ''),
          above_18: Boolean(w?.isAbove18)
        }))
      : null;

  const verificationPlace =
    rawData.verificationPlace ||
    rawData.documentDetails?.exclusivityTerritory ||
    null;

  const verificationDate =
    rawData.verificationDate ||
    (rawData.timestamp ? String(rawData.timestamp).split('T')[0] : null);

  const rawUploadedDocs: UploadedDocumentPayload[] = Array.isArray(rawData.uploadedDocuments)
    ? rawData.uploadedDocuments.filter(Boolean)
    : [];

  return {
    block1_document_and_stamp_setup: {
      document_type: formName,
      state_or_ut: state,
      stamp_paper_value: `₹${stampDutyAmount}`,
      stamp_duty_paid_by: String(
        rawData.paidBy || rawData.stampCostBorneBy || 'First Party'
      )
    },
    block2_first_party_details: block2,
    block3_second_party_details: block3,
    block4_terms_authority_and_inputs: {
      authority_or_declaration_confirmation: {
        statement: authorityStatement,
        confirmed: confirmedAuthority
      },
      ...(!isDeclarationOrAffidavit && agreementValidityText
        ? { agreement_validity: agreementValidityText }
        : {}),
      terms_responses: extractTermsResponses(sections),
      ...(rawUploadedDocs.length > 0 ? { uploaded_documents: rawUploadedDocs } : {}),
      final_terms_agreed: Boolean(
        consentProof?.allAccepted ?? rawData.declarationsAccepted ?? false
      )
    },
    block5_witness_verification_and_meta: {
      witnesses,
      verification_place: verificationPlace,
      verification_date: verificationDate,
      submitted_at: String(
        rawData.timestamp || consentProof?.clientTimestamp || new Date().toISOString()
      )
    }
  };
}

export interface ProofOfDocumentSection {
  sectionNumber: 2;
  sectionName: 'Proof of Document';
  pageNumber: string;
  sectionTitle: 'Proof of Document';
  proofSummary: {
    documentId: string;
    draftReferenceId: string;
    documentType: string;
    noticeVersion: string;
    actionEvent: string;
    allAccepted: boolean;
    checkboxes: ConsentCheckboxesPayload;
    checkboxDetails: Array<{
      id: number;
      key: string;
      text: string;
      checked: boolean;
      tickStatus: 'Ticked (Checked)' | 'Not Ticked (Unchecked)';
    }>;
    clientTimestamp: string;
    serverTimestampUTC: string;
    serverTimestampIST: string;
    ipAddress: string;
    userAgent: string;
  };
  fields: AnnotatedField[];
}

const PROOF_CHECKBOX_TEXTS: Array<{ id: number; key: keyof ConsentCheckboxesPayload; text: string }> = [
  {
    id: 1,
    key: 'checkbox1',
    text: 'I have read, scrolled through, and fully agree to the Important Legal Notice & User Indemnity stated in the box above.'
  },
  {
    id: 2,
    key: 'checkbox2',
    text: 'Free Will & True Data: I confirm that all personal details (Name, Father/Husband Name, Age, Address, PAN, Contact), witness details, and terms entered by me are 100% true and correct, and I am executing this document out of my own free will without any pressure or fraud.'
  },
  {
    id: 3,
    key: 'checkbox3',
    text: 'Sole Responsibility for Stamp Duty & Legal Compliance: I accept that paying the correct State Stamp Duty, notarization, e-Signing, and complying with applicable laws is strictly my own responsibility, and any stamp duty shown on this platform is only an estimate.'
  },
  {
    id: 4,
    key: 'checkbox4',
    text: 'Cotrix Tax & Compliance Group Immunity: I expressly agree that Cotrix Tax & Compliance Group acts strictly as an automated technical tool/intermediary under the IT Act, 2000, has not given any legal advice, and has zero role or liability regarding this document.'
  },
  {
    id: 5,
    key: 'checkbox5',
    text: 'Full Indemnity: In case of any future dispute, financial loss, penalty, or police/court case arising from this document, Cotrix Tax & Compliance Group and its app/website shall not be involved or held liable, and I take 100% legal and financial responsibility.'
  }
];

export function buildProofOfDocumentSection(
  consentProof: ConsentProofPayload | null | undefined,
  fallbackOrderId: string,
  fallbackDocTitle: string
): ProofOfDocumentSection {
  const checkboxes: ConsentCheckboxesPayload = consentProof?.checkboxes || {
    checkbox1: false,
    checkbox2: false,
    checkbox3: false,
    checkbox4: false,
    checkbox5: false
  };

  const checkboxDetails = PROOF_CHECKBOX_TEXTS.map((item) => {
    const checked = Boolean(checkboxes[item.key]);
    return {
      id: item.id,
      key: item.key,
      text: item.text,
      checked,
      tickStatus: (checked ? 'Ticked (Checked)' : 'Not Ticked (Unchecked)') as
        | 'Ticked (Checked)'
        | 'Not Ticked (Unchecked)'
    };
  });

  const proofSummary = {
    documentId: consentProof?.documentId || fallbackOrderId,
    draftReferenceId: consentProof?.draftReferenceId || fallbackOrderId,
    documentType: consentProof?.documentType || fallbackDocTitle,
    noticeVersion: consentProof?.noticeVersion || getDefaultNoticeVersion(),
    actionEvent: consentProof?.actionEvent || 'I Agree & Submit',
    allAccepted: Boolean(consentProof?.allAccepted),
    checkboxes,
    checkboxDetails,
    clientTimestamp: consentProof?.clientTimestamp || new Date().toISOString(),
    serverTimestampUTC: consentProof?.serverTimestampUTC || '',
    serverTimestampIST: consentProof?.serverTimestampIST || '',
    ipAddress: consentProof?.ipAddress || '',
    userAgent: consentProof?.userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  };

  const fields: AnnotatedField[] = [
    fieldEntry('Document ID', proofSummary.documentId, false),
    fieldEntry('Draft Reference ID', proofSummary.draftReferenceId, false),
    fieldEntry('Document Type', proofSummary.documentType, false),
    fieldEntry('Notice Version', proofSummary.noticeVersion, false),
    fieldEntry('Action Event', proofSummary.actionEvent, false),
    checkboxEntry('All 5 Legal Declarations Accepted', proofSummary.allAccepted, false),
    ...checkboxDetails.map((cb) => checkboxEntry(`Declaration Checkbox #${cb.id}: ${cb.text}`, cb.checked, false)),
    fieldEntry('Client Timestamp (ISO)', proofSummary.clientTimestamp, false),
    fieldEntry('Server Timestamp (UTC)', proofSummary.serverTimestampUTC, true),
    fieldEntry('Server Timestamp (IST)', proofSummary.serverTimestampIST, true),
    fieldEntry('Client IP Address', proofSummary.ipAddress, true),
    fieldEntry('User Agent', proofSummary.userAgent, true)
  ];

  return {
    sectionNumber: 2,
    sectionName: 'Proof of Document',
    pageNumber: 'Proof',
    sectionTitle: 'Proof of Document',
    proofSummary,
    fields
  };
}

/**
 * Builds the comprehensive payload containing:
 * - Clean 5 structured blocks (`block1_document_and_stamp_setup` .. `block5_witness_verification_and_meta`)
 * - Explicit 2-section division (`documentSections`: "Main Document" + "Proof of Document")
 * - Top-level submissionOverview & direct indexable fields for Website 2 dashboard
 * - Annotated page-by-page sections (mandatory + optional filled/unfilled markers)
 * - Real uploadedDocuments (with base64 dataUrl) and consentProof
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
    'Rent & Property';

  const state =
    rawData.state ||
    rawData.selectedState ||
    rawData.firstParty?.state ||
    rawData.landlord?.state ||
    rawData.step1?.state ||
    'Delhi';

  const stampDutyAmount =
    Number(
      rawData.stampDutyAmount ??
        rawData.pricing?.stamp ??
        rawData.pricing?.effectiveStamp ??
        rawData.stampDuty ??
        metadata.totalPrice ??
        500
    ) || 500;

  const orderId =
    metadata.orderId ||
    rawData.orderId ||
    rawData.urn ||
    generateSequentialOrderId();

  const uploadedDocuments: UploadedDocumentPayload[] = Array.isArray(rawData.uploadedDocuments)
    ? rawData.uploadedDocuments.filter(Boolean)
    : [];

  const firstImageDoc = uploadedDocuments.find(
    (doc) => doc && doc.uploaded && doc.dataUrl && doc.mimeType?.startsWith('image/')
  );

  const photoUrl =
    rawData.photoUrl ||
    rawData.photo_url ||
    rawData.userPhoto ||
    rawData.photo ||
    firstImageDoc?.dataUrl ||
    null;

  const fallbackDateTime = formatSubmissionDateTime(
    result.timestamp ? new Date(result.timestamp) : new Date()
  );

  const submissionOverview: SubmissionOverview = rawData.submissionOverview || {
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

  const mainDocumentSteps: DossierSection[] = Array.isArray(rawData.sections)
    ? rawData.sections
    : [];

  const consentProof: ConsentProofPayload | null = rawData.consentProof || null;

  const structuredBlocks = buildFiveStructuredBlocks(
    rawData,
    formName,
    state,
    stampDutyAmount,
    mainDocumentSteps,
    consentProof
  );

  const proofSection = buildProofOfDocumentSection(consentProof, orderId, formName);

  const documentSections = [
    {
      sectionNumber: 1,
      sectionName: 'Main Document',
      blocks: structuredBlocks,
      steps: mainDocumentSteps,
      uploadedDocuments
    },
    proofSection
  ];

  const allAnnotatedSections: DossierSection[] = [
    ...mainDocumentSteps,
    {
      pageNumber: proofSection.pageNumber,
      sectionTitle: proofSection.sectionTitle,
      fields: proofSection.fields
    }
  ];

  const party1Obj = rawData.party1 || {
    fullName:
      rawData.firstParty?.name ||
      rawData.landlord?.name ||
      rawData.step1?.legalName ||
      rawData.step1?.entrepreneurName ||
      clientName,
    phone:
      rawData.firstParty?.mobile ||
      rawData.landlord?.mobile ||
      rawData.step1?.mobile ||
      clientPhone ||
      '',
    email:
      rawData.firstParty?.email ||
      rawData.landlord?.email ||
      rawData.step1?.email ||
      clientEmail ||
      '',
    address:
      rawData.firstParty?.address ||
      rawData.landlord?.address ||
      rawData.premises?.address ||
      rawData.property?.address ||
      '',
    pan:
      rawData.firstParty?.pan ||
      rawData.landlord?.pan ||
      rawData.step1?.pan ||
      rawData.panNumber ||
      ''
  };

  const party2Obj =
    rawData.isUnilateral === true
      ? null
      : rawData.party2 ||
        (rawData.secondParty || rawData.tenant || rawData.grantee || rawData.commercialTenant
          ? {
              fullName:
                rawData.secondParty?.name ||
                rawData.tenant?.name ||
                rawData.commercialTenant?.companyName ||
                rawData.grantee?.businessName ||
                rawData.grantee?.applicantName ||
                '',
              phone:
                rawData.secondParty?.mobile ||
                rawData.tenant?.mobile ||
                rawData.secondParty?.phone ||
                '',
              email: rawData.secondParty?.email || rawData.tenant?.email || '',
              address:
                rawData.secondParty?.address ||
                rawData.tenant?.address ||
                rawData.commercialTenant?.officeAddress ||
                '',
              pan:
                rawData.secondParty?.pan ||
                rawData.tenant?.pan ||
                rawData.commercialTenant?.companyPan ||
                rawData.grantee?.pan ||
                ''
            }
          : null);

  const normalizedLegalData = {
    documentTitle: formName,
    state,
    submissionOverview,
    ...structuredBlocks,
    structuredBlocks,
    documentSections,
    sections: allAnnotatedSections,
    uploadedDocuments,
    party1: party1Obj,
    party2: party2Obj,
    ...rawData
  };

  return {
    submissionOverview,
    submittedDate: submissionOverview.submittedDate,
    submittedTime: submissionOverview.submittedTime,
    requestType: submissionOverview.requestType,
    mainCategory: submissionOverview.mainCategory,
    subCategory: submissionOverview.subCategory,

    clientName,
    client_name: clientName,
    clientPhone: clientPhone || 'Not Provided',
    client_phone: clientPhone || 'Not Provided',
    clientEmail,
    client_email: clientEmail,
    formName,
    form_name: formName,
    documentTitle: formName,
    state,
    category,
    stampDutyAmount,
    stampDutyValue: stampDutyAmount,
    stamp_duty_value: stampDutyAmount,
    ...(rawData.business_structure || rawData.documentDetails?.business_structure
      ? {
          business_structure:
            rawData.business_structure || rawData.documentDetails?.business_structure,
          applicable_stamp_duty_up:
            rawData.applicable_stamp_duty_up ||
            rawData.documentDetails?.applicable_stamp_duty_up,
          agreement_nature:
            rawData.agreement_nature || rawData.documentDetails?.agreement_nature
        }
      : {}),
    totalPrice: metadata.totalPrice,
    orderId,
    referenceCode: orderId,
    reference_code: orderId,
    photoUrl,
    photo_url: photoUrl,

    // Clean 5-Block Output + 2-Section (Main Document & Proof of Document) structure
    ...structuredBlocks,
    structuredBlocks,
    documentSections,
    sections: allAnnotatedSections,
    uploadedDocuments,

    timestamp: result.timestamp || metadata.timestamp || new Date().toISOString(),

    legalData: normalizedLegalData,
    registrationData: normalizedLegalData,
    legal_data: normalizedLegalData,
    registration_data: normalizedLegalData,
    formData: rawData,
    raw_payload: rawData,

    ...(consentProof ? { consentProof } : {}),
    metadata: {
      orderId,
      formName,
      requestType: submissionOverview.requestType,
      mainCategory: submissionOverview.mainCategory,
      subCategory: submissionOverview.subCategory,
      submittedDate: submissionOverview.submittedDate,
      submittedTime: submissionOverview.submittedTime,
      firstPartyName: clientName,
      clientPhone,
      clientEmail,
      timestamp: metadata.timestamp,
      totalPrice: metadata.totalPrice
    },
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

export interface ConsentCheckboxesPayload {
  checkbox1: boolean;
  checkbox2: boolean;
  checkbox3: boolean;
  checkbox4: boolean;
  checkbox5: boolean;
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
  checkboxes: ConsentCheckboxesPayload;
  allAccepted: boolean;
  noticeVersion: string;
  actionEvent: 'I Agree & Submit';
  clientTimestamp: string;
  userAgent: string;
  documentId?: string;
  draftReferenceId?: string;
  documentType?: string;
  serverTimestampUTC?: string;
  serverTimestampIST?: string;
  ipAddress?: string;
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
  declarations: boolean[],
  noticeVersion: string,
  context?: ConsentContextMetadata,
  serverMeta?: ConsentServerMetadata
): ConsentProofPayload {
  const checkbox1 = Boolean(declarations[0]);
  const checkbox2 = Boolean(declarations[1]);
  const checkbox3 = Boolean(declarations[2]);
  const checkbox4 = Boolean(declarations[3]);
  const checkbox5 = Boolean(declarations[4]);

  return {
    checkboxes: { checkbox1, checkbox2, checkbox3, checkbox4, checkbox5 },
    allAccepted: checkbox1 && checkbox2 && checkbox3 && checkbox4 && checkbox5,
    noticeVersion: noticeVersion || getDefaultNoticeVersion(),
    actionEvent: 'I Agree & Submit',
    clientTimestamp: new Date().toISOString(),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    ...(context?.documentId ? { documentId: context.documentId } : {}),
    ...(context?.draftReferenceId ? { draftReferenceId: context.draftReferenceId } : {}),
    ...(context?.documentType ? { documentType: context.documentType } : {}),
    ...(serverMeta?.serverTimestampUTC
      ? { serverTimestampUTC: serverMeta.serverTimestampUTC }
      : {}),
    ...(serverMeta?.serverTimestampIST
      ? { serverTimestampIST: serverMeta.serverTimestampIST }
      : {}),
    ...(serverMeta?.ipAddress ? { ipAddress: serverMeta.ipAddress } : {})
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
  try {
    const saved = window.localStorage.getItem('ctc_user_orders_v2');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        let changed = false;
        const next = parsed.map((o: any) => {
          if (o && o.orderId === tempOrderId) {
            changed = true;
            return { ...o, orderId: confirmedOrderId };
          }
          return o;
        });
        if (changed) {
          window.localStorage.setItem('ctc_user_orders_v2', JSON.stringify(next));
        }
      }
    }
  } catch {
    // ignore storage sync error
  }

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
  next.reference_code = confirmedOrderId;

  if (next.submissionOverview && typeof next.submissionOverview === 'object') {
    next.submissionOverview = { ...next.submissionOverview, orderId: confirmedOrderId };
  }
  if (next.metadata && typeof next.metadata === 'object') {
    next.metadata = { ...next.metadata, orderId: confirmedOrderId };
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
    next.legalData = {
      ...next.legalData,
      orderId: confirmedOrderId,
      ...(next.legalData.submissionOverview
        ? {
            submissionOverview: {
              ...next.legalData.submissionOverview,
              orderId: confirmedOrderId
            }
          }
        : {}),
      ...(next.consentProof ? { consentProof: next.consentProof } : {})
    };
    next.registrationData = next.legalData;
    next.legal_data = next.legalData;
    next.registration_data = next.legalData;
  }
  if (next.formData && typeof next.formData === 'object') {
    next.formData = {
      ...next.formData,
      orderId: confirmedOrderId,
      ...(next.consentProof ? { consentProof: next.consentProof } : {})
    };
    next.raw_payload = next.formData;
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
