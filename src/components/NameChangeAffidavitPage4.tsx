import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, FileCheck2, Plus, UploadCloud, X } from 'lucide-react';
import { TopicHeader } from './TopicHeader';
import { WhiteSelect } from './WhiteSelect';
import { AutoExpandTextarea } from './AutoExpandTextarea';
import { INDIAN_28_STATES, INDIAN_8_UTS } from './AddressFieldGroup';
import { InAppMediaUploadButton } from './InAppMediaUpload';
import {
  MaskedAadhaarLast4Input,
  SmartPanInput,
  formatMaskedAadhaar,
  isValidPanFormat,
  normalizeAadhaarLast4
} from './SmartIdentityInputs';
import {
  CircleIndicator,
  optionCardClass,
  TOPIC_DIVIDER_CLASS,
  SUBQUESTION_DIVIDER_CLASS
} from './OptionControl';
import { useExampleDetails } from '../hooks/useExampleDetails';
import {
  readFileAsUploadPayload,
  UploadedDocumentPayload
} from '../services/encryptionService';

export const NAME_CHANGE_REASON_OPTIONS = [
  'Personal Preference / Spelling Correction',
  'After Marriage / Family Change',
  'Numerology / Belief / Astrological Reason',
  'Other Reason'
] as const;

export const NAME_CHANGE_PURPOSE_OPTIONS = [
  'Government Records / ID / Bank / Official Department',
  'Specific Purpose / Gazette / Publication / Other'
] as const;

export const NAME_CHANGE_NEWSPAPER_OPTIONS = [
  'Yes, I will publish it in a newspaper or official notice if required.',
  'No, I had declared only affidavit for now.'
] as const;

// Priority order requested (top to bottom)
export const DOCUMENTS_TO_CORRECT_OPTIONS = [
  'PAN Card',
  'Aadhaar Card',
  'Voter ID',
  'Passport',
  'Marksheet',
  'Ration Card',
  'Driving License',
  'Utility Bill',
  'Birth Certificate',
  'Death Certificate',
  'Loan Document',
  'Debit Card',
  'Credit Card',
  'Bank Passbook',
  'Visa'
] as const;

export const CUSTOM_DOCUMENT_OPTION = '__CUSTOM_DOCUMENT__' as const;

export const NAME_CHANGE_DECLARATION_POINTS = {
  goodFaith:
    'I confirm this name change is made in good faith, not to deceive anyone, avoid debts/legal duties, and there are no pending criminal proceedings or court restraint against me.',
  samePerson:
    'I confirm that my existing record and future documents under the new name belong to one and the same person.',
  renounceFormer:
    'I permanently renounce and abandon my former name and declare that I shall at all times hereafter use only my new adopted name.',
  trueAndAgree:
    'I declare that the above information is true and correct to my personal knowledge and belief, nothing material has been concealed therefrom, and I sign and agree to these terms.'
} as const;

export interface DocumentCorrectionEntry {
  number: string;
  expiry?: string;
  extra?: string;
}

export interface NameChangeDetails {
  newFirstName: string;
  newMiddleName: string;
  newLastName: string;
  reasonForChange: '' | (typeof NAME_CHANGE_REASON_OPTIONS)[number];
  reasonOtherDetail: string;
  proofDocumentName: string;
  proofDocumentType: string;
  existingIdTypeAndNumber: string;
  existingCardExpiry: string;
  showProofDetails: boolean;
  proofDetails: string;
  showProofUpload: boolean;
  whereNameWillBeUpdated: string;
  wrongFirstName: string;
  wrongMiddleName: string;
  wrongLastName: string;
  documentsToCorrect: string[];
  customDocumentsToCorrect: string[];
  documentCorrectionDetails: Record<string, DocumentCorrectionEntry>;
  purposeOfAffidavit: '' | (typeof NAME_CHANGE_PURPOSE_OPTIONS)[number];
  purposeSpecificDetail: string;
  newspaperNoticeChoice: '' | (typeof NAME_CHANGE_NEWSPAPER_OPTIONS)[number];
  newspaperNoticeDetail: string;
  confirmGoodFaithNoFraud: boolean;
  confirmSamePerson: boolean;
  confirmRenounceFormerName: boolean;
  confirmTrueAndAgreeTerms: boolean;
  verificationState: string;
  verificationCity: string;
}

export const DEFAULT_NAME_CHANGE_DETAILS: NameChangeDetails = {
  newFirstName: '',
  newMiddleName: '',
  newLastName: '',
  reasonForChange: '',
  reasonOtherDetail: '',
  proofDocumentName: '',
  proofDocumentType: '',
  existingIdTypeAndNumber: '',
  existingCardExpiry: '',
  showProofDetails: false,
  proofDetails: '',
  showProofUpload: false,
  whereNameWillBeUpdated: '',
  wrongFirstName: '',
  wrongMiddleName: '',
  wrongLastName: '',
  documentsToCorrect: [],
  customDocumentsToCorrect: [],
  documentCorrectionDetails: {},
  purposeOfAffidavit: '',
  purposeSpecificDetail: '',
  newspaperNoticeChoice: '',
  newspaperNoticeDetail: '',
  confirmGoodFaithNoFraud: false,
  confirmSamePerson: false,
  confirmRenounceFormerName: false,
  confirmTrueAndAgreeTerms: false,
  verificationState: 'Uttar Pradesh',
  verificationCity: ''
};

export function formatAdoptedFullName(details: NameChangeDetails): string {
  return [
    details.newFirstName.trim(),
    details.newMiddleName.trim(),
    details.newLastName.trim()
  ]
    .filter(Boolean)
    .join(' ');
}

export function formatWrongFullName(details: NameChangeDetails): string {
  return [
    details.wrongFirstName.trim(),
    details.wrongMiddleName.trim(),
    details.wrongLastName.trim()
  ]
    .filter(Boolean)
    .join(' ');
}

function isCardDoc(docType: string): boolean {
  return docType === 'Debit Card' || docType === 'Credit Card';
}

function formatCardNumberDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function formatCardExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function isValidExpiry(exp: string): boolean {
  const match = (exp || '').trim().match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  return Boolean(match);
}

function getDocNumberMeta(docType: string): {
  label: string;
  placeholder: string;
  uppercase?: boolean;
  extraLabel?: string;
  extraPlaceholder?: string;
} {
  switch (docType) {
    case 'Aadhaar Card':
      return { label: 'Aadhaar Number (Last 4 Digits)', placeholder: '1234' };
    case 'PAN Card':
      return { label: 'PAN Card Number', placeholder: 'ABCDE1234F', uppercase: true };
    case 'Voter ID':
      return { label: 'Voter ID / EPIC Number', placeholder: 'e.g. ABC1234567', uppercase: true };
    case 'Passport':
      return { label: 'Passport Number', placeholder: 'e.g. Z1234567', uppercase: true };
    case 'Marksheet':
      return {
        label: 'Roll No. / Certificate Number',
        placeholder: 'e.g. 1234567',
        extraLabel: 'Board / Exam / Year (Optional)',
        extraPlaceholder: 'e.g. 10th CBSE (2018)'
      };
    case 'Ration Card':
      return { label: 'Ration Card Number', placeholder: 'e.g. 091234567890', uppercase: true };
    case 'Driving License':
      return { label: 'Driving License Number', placeholder: 'e.g. UP14 20200012345', uppercase: true };
    case 'Utility Bill':
      return {
        label: 'Consumer / Account Number',
        placeholder: 'e.g. 9876543210',
        extraLabel: 'Provider / Bill Type (Optional)',
        extraPlaceholder: 'e.g. Electricity / Water / Gas'
      };
    case 'Birth Certificate':
      return {
        label: 'Registration / Certificate Number',
        placeholder: 'e.g. B-2001-091234',
        uppercase: true
      };
    case 'Death Certificate':
      return {
        label: 'Registration / Certificate Number',
        placeholder: 'e.g. D-2023-091234',
        uppercase: true
      };
    case 'Loan Document':
      return {
        label: 'Loan Account Number',
        placeholder: 'e.g. LN1234567890',
        extraLabel: 'Bank / Lender Name (Optional)',
        extraPlaceholder: 'e.g. SBI / HDFC Bank'
      };
    case 'Debit Card':
    case 'Credit Card':
      return { label: 'Card Number', placeholder: '1234 5678 9012 3456' };
    case 'Bank Passbook':
      return {
        label: 'Bank Account Number',
        placeholder: 'e.g. 123456789012',
        extraLabel: 'Bank Name / Branch (Optional)',
        extraPlaceholder: 'e.g. SBI, Noida Sector 62'
      };
    case 'Visa':
      return { label: 'Visa Number', placeholder: 'e.g. V12345678', uppercase: true };
    default:
      return {
        label: 'ID / Document Number',
        placeholder: 'Enter document number or reference'
      };
  }
}

export function formatDocumentEntryValue(
  docType: string,
  entry?: DocumentCorrectionEntry | null
): string {
  if (!entry) return '';
  if (docType === 'Aadhaar Card') {
    const last4 = normalizeAadhaarLast4(entry.number || '');
    return last4 ? formatMaskedAadhaar(last4) : '';
  }
  if (isCardDoc(docType)) {
    const card = formatCardNumberDisplay(entry.number || '');
    const exp = (entry.expiry || '').trim();
    if (!card && !exp) return '';
    return [card, exp ? `Exp: ${exp}` : ''].filter(Boolean).join(' | ');
  }
  const parts = [(entry.number || '').trim()];
  if (entry.extra?.trim()) {
    parts.push(`(${entry.extra.trim()})`);
  }
  return parts.filter(Boolean).join(' ');
}

export function formatDocumentsToCorrectSummary(details: NameChangeDetails): string {
  return details.documentsToCorrect
    .map((docName) => {
      const formatted = formatDocumentEntryValue(
        docName,
        details.documentCorrectionDetails?.[docName]
      );
      return formatted ? `${docName}: ${formatted}` : docName;
    })
    .join('; ');
}

export function hasNameChangeAadhaarDigits(details: NameChangeDetails): boolean {
  if (
    details.proofDocumentType === 'Aadhaar Card' &&
    normalizeAadhaarLast4(details.existingIdTypeAndNumber).length === 4
  ) {
    return true;
  }
  return details.documentsToCorrect.some((docName) => {
    if (docName !== 'Aadhaar Card') return false;
    const entry = details.documentCorrectionDetails?.[docName];
    return normalizeAadhaarLast4(entry?.number || '').length === 4;
  });
}

export function validateNameChangePage4(
  details: NameChangeDetails,
  proofFile?: UploadedDocumentPayload | null
): string | null {
  if (!details.newFirstName.trim()) {
    return 'Please enter First Name under New Name Being Adopted.';
  }
  if (!details.reasonForChange) {
    return 'Please select a Reason for Name Change.';
  }
  if (!details.proofDocumentType) {
    return 'Please select Document Name under Existing ID and Record Details.';
  }
  if (
    details.proofDocumentType === CUSTOM_DOCUMENT_OPTION &&
    !details.proofDocumentName.trim()
  ) {
    return 'Please enter Custom Document Name under Existing ID and Record Details.';
  }

  const sec3Type =
    details.proofDocumentType === CUSTOM_DOCUMENT_OPTION
      ? details.proofDocumentName.trim()
      : details.proofDocumentType;

  if (sec3Type === 'Aadhaar Card') {
    if (normalizeAadhaarLast4(details.existingIdTypeAndNumber).length !== 4) {
      return 'Please enter the last 4 digits of your Aadhaar Card under Existing ID and Record Details.';
    }
  } else if (sec3Type === 'PAN Card') {
    if (!isValidPanFormat(details.existingIdTypeAndNumber)) {
      return 'Please enter a valid 10-character PAN Card Number under Existing ID and Record Details.';
    }
  } else if (isCardDoc(sec3Type)) {
    const digits = details.existingIdTypeAndNumber.replace(/\D/g, '');
    if (digits.length < 12) {
      return `Please enter a valid ${sec3Type} number under Existing ID and Record Details.`;
    }
    if (!isValidExpiry(details.existingCardExpiry)) {
      return `Please enter a valid expiry date (MM/YY) for your ${sec3Type}.`;
    }
  } else if (!details.existingIdTypeAndNumber.trim()) {
    return 'Please enter ID / Document Number under Existing ID and Record Details.';
  }

  if (!details.showProofDetails && !details.showProofUpload) {
    return 'Please select Document Details or Upload Document under Existing ID and Record Details.';
  }
  if (details.showProofDetails) {
    const cleaned = details.proofDetails.replace(/^[•\-\s]+/gm, '').trim();
    if (!cleaned) {
      return 'Please enter your details inside the Document Details box.';
    }
  }
  if (details.showProofUpload && !proofFile) {
    return 'Please choose and upload a file under Upload Document.';
  }
  if (!details.wrongFirstName.trim()) {
    return 'Please enter First Name under Wrong / Defective Name.';
  }

  // Validate per-document details for every selected document in Section 5
  for (const docName of details.documentsToCorrect) {
    const entry = details.documentCorrectionDetails?.[docName] || { number: '' };
    if (docName === 'Aadhaar Card') {
      if (normalizeAadhaarLast4(entry.number).length !== 4) {
        return 'Please enter the last 4 digits of Aadhaar Card under Document(s) to Correct.';
      }
    } else if (docName === 'PAN Card') {
      if (!isValidPanFormat(entry.number)) {
        return 'Please enter a valid 10-character PAN Card Number under Document(s) to Correct.';
      }
    } else if (isCardDoc(docName)) {
      if (entry.number.replace(/\D/g, '').length < 12) {
        return `Please enter a valid ${docName} number under Document(s) to Correct.`;
      }
      if (!isValidExpiry(entry.expiry || '')) {
        return `Please enter a valid expiry date (MM/YY) for ${docName} under Document(s) to Correct.`;
      }
    } else if (!entry.number.trim()) {
      return `Please enter details / number for ${docName} under Document(s) to Correct.`;
    }
  }

  if (!details.purposeOfAffidavit) {
    return 'Please select an option under Purpose of Affidavit.';
  }
  if (!details.newspaperNoticeChoice) {
    return 'Please select an option under Newspaper or Official Notice.';
  }
  if (
    !details.confirmGoodFaithNoFraud ||
    !details.confirmSamePerson ||
    !details.confirmRenounceFormerName ||
    !details.confirmTrueAndAgreeTerms
  ) {
    return 'Please tick all 4 declaration checkboxes before continuing.';
  }
  if (!details.verificationState.trim()) {
    return 'Please select State under Verification Place.';
  }
  if (!details.verificationCity.trim()) {
    return 'Please enter City / Place under Verification Place.';
  }
  return null;
}

interface NameChangeAffidavitPage4Props {
  value: NameChangeDetails;
  onChange: (next: NameChangeDetails) => void;
  proofFile?: UploadedDocumentPayload | null;
  onProofFileChange?: (file: UploadedDocumentPayload | null) => void;
  onVerificationStateManualEdit?: () => void;
  onVerificationCityManualEdit?: () => void;
}

export const NameChangeAffidavitPage4: React.FC<NameChangeAffidavitPage4Props> = ({
  value,
  onChange,
  proofFile = null,
  onProofFileChange,
  onVerificationStateManualEdit,
  onVerificationCityManualEdit
}) => {
  const { getPlaceholder } = useExampleDetails();
  const [isReadingProofFile, setIsReadingProofFile] = useState(false);
  const [customDocInput, setCustomDocInput] = useState('');
  const [isMultiSelectOpen, setIsMultiSelectOpen] = useState(false);
  const multiSelectRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isMultiSelectOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (multiSelectRef.current && !multiSelectRef.current.contains(e.target as Node)) {
        setIsMultiSelectOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMultiSelectOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isMultiSelectOpen]);

  const update = <K extends keyof NameChangeDetails>(
    key: K,
    val: NameChangeDetails[K]
  ) => {
    onChange({ ...value, [key]: val });
  };

  const handleSection3DocTypeChange = (selected: string) => {
    if (selected === CUSTOM_DOCUMENT_OPTION) {
      onChange({
        ...value,
        proofDocumentType: CUSTOM_DOCUMENT_OPTION,
        proofDocumentName: '',
        existingIdTypeAndNumber: '',
        existingCardExpiry: ''
      });
    } else {
      onChange({
        ...value,
        proofDocumentType: selected,
        proofDocumentName: selected,
        existingIdTypeAndNumber: '',
        existingCardExpiry: ''
      });
    }
  };

  const toggleDocumentToCorrect = (docName: string) => {
    const exists = value.documentsToCorrect.includes(docName);
    const nextDocs = exists
      ? value.documentsToCorrect.filter((d) => d !== docName)
      : [...value.documentsToCorrect, docName];

    const nextDetails = { ...(value.documentCorrectionDetails || {}) };
    if (!exists && !nextDetails[docName]) {
      nextDetails[docName] = { number: '', expiry: '', extra: '' };
    }
    onChange({
      ...value,
      documentsToCorrect: nextDocs,
      documentCorrectionDetails: nextDetails
    });
  };

  const updateDocumentEntry = (
    docName: string,
    patch: Partial<DocumentCorrectionEntry>
  ) => {
    const current = value.documentCorrectionDetails?.[docName] || { number: '', expiry: '', extra: '' };
    onChange({
      ...value,
      documentCorrectionDetails: {
        ...(value.documentCorrectionDetails || {}),
        [docName]: { ...current, ...patch }
      }
    });
  };

  const handleAddCustomDocument = () => {
    const cleaned = customDocInput.trim();
    if (!cleaned) return;
    const allKnown = [
      ...DOCUMENTS_TO_CORRECT_OPTIONS,
      ...value.customDocumentsToCorrect
    ];
    const matchExisting = allKnown.find((d) => d.toLowerCase() === cleaned.toLowerCase());
    if (matchExisting) {
      if (!value.documentsToCorrect.includes(matchExisting)) {
        onChange({
          ...value,
          documentsToCorrect: [...value.documentsToCorrect, matchExisting],
          documentCorrectionDetails: {
            ...(value.documentCorrectionDetails || {}),
            [matchExisting]: value.documentCorrectionDetails?.[matchExisting] || {
              number: '',
              expiry: '',
              extra: ''
            }
          }
        });
      }
      setCustomDocInput('');
      return;
    }
    onChange({
      ...value,
      customDocumentsToCorrect: [...value.customDocumentsToCorrect, cleaned],
      documentsToCorrect: [...value.documentsToCorrect, cleaned],
      documentCorrectionDetails: {
        ...(value.documentCorrectionDetails || {}),
        [cleaned]: { number: '', expiry: '', extra: '' }
      }
    });
    setCustomDocInput('');
  };

  const handleDetailsChange = (nextRaw: string) => {
    if (!value.proofDetails && nextRaw && !nextRaw.startsWith('•')) {
      update('proofDetails', `• ${nextRaw}`);
      return;
    }
    update('proofDetails', nextRaw);
  };

  const handleDetailsKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey) return;
    e.preventDefault();
    const el = e.currentTarget;
    const start = el.selectionStart ?? value.proofDetails.length;
    const end = el.selectionEnd ?? value.proofDetails.length;
    const before = value.proofDetails.slice(0, start);
    const after = value.proofDetails.slice(end);
    const prefix = before.length === 0 ? '• ' : `${before}\n• `;
    const nextValue = `${prefix}${after}`;
    update('proofDetails', nextValue);
    const nextCaret = prefix.length;
    requestAnimationFrame(() => {
      try {
        el.selectionStart = nextCaret;
        el.selectionEnd = nextCaret;
      } catch {}
    });
  };

  const handleProofFileObject = async (file: File) => {
    setIsReadingProofFile(true);
    try {
      const resolvedName =
        value.proofDocumentType === CUSTOM_DOCUMENT_OPTION
          ? value.proofDocumentName.trim()
          : value.proofDocumentType || value.proofDocumentName.trim();
      const label = resolvedName
        ? `Existing Name Proof (${resolvedName})`
        : 'Existing Name Proof Document';
      const payload = await readFileAsUploadPayload(file, label);
      if (payload) {
        onProofFileChange?.(payload);
      }
    } finally {
      setIsReadingProofFile(false);
    }
  };

  const section3EffectiveType =
    value.proofDocumentType === CUSTOM_DOCUMENT_OPTION
      ? value.proofDocumentName.trim()
      : value.proofDocumentType;
  const section3Meta = getDocNumberMeta(section3EffectiveType);

  const section3Options = [
    ...DOCUMENTS_TO_CORRECT_OPTIONS.map((doc) => ({ value: doc, label: doc })),
    { value: CUSTOM_DOCUMENT_OPTION, label: '+ Add Custom Document' }
  ];

  const allMultiSelectDocs = [
    ...DOCUMENTS_TO_CORRECT_OPTIONS,
    ...value.customDocumentsToCorrect
  ];

  return (
    <div className="space-y-6">
      {/* 1. New Name Being Adopted */}
      <div className="space-y-3">
        <TopicHeader
          number={1}
          title="New Name Being Adopted"
          question="What is the new full name you want to adopt?"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              First Name <span className="text-red-500 font-bold">*</span>
            </label>
            <input
              type="text"
              value={value.newFirstName}
              onChange={(e) => update('newFirstName', e.target.value)}
              placeholder={getPlaceholder('e.g. Aarav')}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Middle Name <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={value.newMiddleName}
              onChange={(e) => update('newMiddleName', e.target.value)}
              placeholder={getPlaceholder('e.g. Kumar')}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Surname or Last Name
            </label>
            <input
              type="text"
              value={value.newLastName}
              onChange={(e) => update('newLastName', e.target.value)}
              placeholder={getPlaceholder('e.g. Sharma')}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>
      </div>

      {/* 2. Reason for Name Change */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-2.5`}>
        <TopicHeader
          number={2}
          title="Reason for Name Change"
          question="Why do you want to change your name?"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {NAME_CHANGE_REASON_OPTIONS.map((option) => {
            const isSelected = value.reasonForChange === option;
            return (
              <label key={option} className={optionCardClass(isSelected)}>
                <input
                  type="radio"
                  name="nameChangeReason"
                  checked={isSelected}
                  onChange={() => update('reasonForChange', option)}
                  className="sr-only"
                />
                <CircleIndicator checked={isSelected} />
                <span>{option}</span>
              </label>
            );
          })}
        </div>

        {value.reasonForChange === 'Other Reason' && (
          <div className="pt-1 animate-fadeIn">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Specify Other Reason{' '}
              <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <AutoExpandTextarea
              minRows={2}
              value={value.reasonOtherDetail}
              onChange={(e) => update('reasonOtherDetail', e.target.value)}
              placeholder={getPlaceholder('Briefly mention the reason for changing your name...')}
              className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        )}
      </div>

      {/* 3. Existing ID and Record Details */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-3`}>
        <TopicHeader
          number={3}
          title="Existing ID and Record Details"
          question="Which existing ID, document, or record currently carries your existing name?"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Document Name <span className="text-red-500 font-bold">*</span>
            </label>
            <WhiteSelect
              variant="compact"
              value={value.proofDocumentType}
              onChange={handleSection3DocTypeChange}
              options={section3Options}
              placeholder="Select document..."
              aria-label="Document Name"
            />
            {value.proofDocumentType === CUSTOM_DOCUMENT_OPTION && (
              <input
                type="text"
                value={value.proofDocumentName}
                onChange={(e) => update('proofDocumentName', e.target.value)}
                placeholder="Enter custom document name"
                className="mt-2 w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            )}
          </div>

          <div>
            {section3EffectiveType === 'Aadhaar Card' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Aadhaar Number (Last 4 Digits) <span className="text-red-500 font-bold">*</span>
                </label>
                <MaskedAadhaarLast4Input
                  value={value.existingIdTypeAndNumber}
                  onValueChange={(last4) => update('existingIdTypeAndNumber', last4)}
                  accentColor="blue"
                  ariaLabel="Last 4 digits of existing Aadhaar card"
                />
              </div>
            ) : section3EffectiveType === 'PAN Card' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  PAN Card Number <span className="text-red-500 font-bold">*</span>
                </label>
                <SmartPanInput
                  value={value.existingIdTypeAndNumber}
                  onValueChange={(formatted) => update('existingIdTypeAndNumber', formatted)}
                  placeholder={getPlaceholder('ABCDE1234F')}
                  ariaLabel="Existing PAN Card Number"
                />
              </div>
            ) : isCardDoc(section3EffectiveType) ? (
              <div className="grid grid-cols-[1fr_96px] gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {section3EffectiveType} Number <span className="text-red-500 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={value.existingIdTypeAndNumber}
                    onChange={(e) =>
                      update('existingIdTypeAndNumber', formatCardNumberDisplay(e.target.value))
                    }
                    placeholder="1234 5678 9012 3456"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Expiry <span className="text-red-500 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    value={value.existingCardExpiry}
                    onChange={(e) =>
                      update('existingCardExpiry', formatCardExpiryInput(e.target.value))
                    }
                    placeholder="MM/YY"
                    className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm font-mono text-center text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {section3Meta.label} <span className="text-red-500 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={value.existingIdTypeAndNumber}
                  onChange={(e) =>
                    update(
                      'existingIdTypeAndNumber',
                      section3Meta.uppercase ? e.target.value.toUpperCase() : e.target.value
                    )
                  }
                  placeholder={getPlaceholder(section3Meta.placeholder)}
                  className={`w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                    section3Meta.uppercase ? 'font-mono uppercase' : ''
                  }`}
                />
              </div>
            )}
          </div>
        </div>

        {/* Two Proof Options: Document Details | Upload Document */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700">
              Provide Supporting Details or Document <span className="text-red-500 font-bold">*</span>
            </span>
            <span className="text-[11px] text-slate-500 font-medium">
              Select either or both
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className={optionCardClass(value.showProofDetails, '', true)}>
              <input
                type="checkbox"
                checked={value.showProofDetails}
                onChange={(e) => {
                  const checked = e.target.checked;
                  onChange({
                    ...value,
                    showProofDetails: checked,
                    proofDetails: checked && !value.proofDetails ? '• ' : value.proofDetails
                  });
                }}
                className="sr-only"
              />
              <CircleIndicator checked={value.showProofDetails} />
              <span>Document Details</span>
            </label>

            <label className={optionCardClass(value.showProofUpload, '', true)}>
              <input
                type="checkbox"
                checked={value.showProofUpload}
                onChange={(e) => update('showProofUpload', e.target.checked)}
                className="sr-only"
              />
              <CircleIndicator checked={value.showProofUpload} />
              <span>Upload Document</span>
            </label>
          </div>

          {value.showProofDetails && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 animate-fadeIn">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="block text-xs font-bold text-slate-800">
                  Document Details <span className="text-red-500 font-bold">*</span>
                </label>
                <span className="text-[11px] text-blue-700 font-semibold">
                  Press Enter for next bullet point (•)
                </span>
              </div>
              <AutoExpandTextarea
                minRows={3}
                value={value.proofDetails}
                onFocus={() => {
                  if (!value.proofDetails.trim()) {
                    update('proofDetails', '• ');
                  }
                }}
                onChange={(e) => handleDetailsChange(e.target.value)}
                onKeyDown={handleDetailsKeyDown}
                placeholder={getPlaceholder(
                  "• 10th Roll Number: 1234567\n• Father's Name: Ramesh Kumar\n• Board / Issuing Authority: CBSE (2018)"
                )}
                className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs sm:text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          )}

          {value.showProofUpload && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
              <div className="min-w-0">
                <span className="block text-xs font-bold text-slate-800">
                  {proofFile ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                      <FileCheck2 className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {proofFile.fileName} ({Math.max(1, Math.round(proofFile.sizeBytes / 1024))} KB)
                      </span>
                    </span>
                  ) : (
                    <>
                      Upload Proof Document <span className="text-red-500 font-bold">*</span>
                    </>
                  )}
                </span>
                <span className="block text-[11px] text-slate-500 mt-0.5">
                  Attach photo, video, or PDF copy (Max 1.8 MB — forwarded securely with your form)
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <InAppMediaUploadButton
                  title="Upload Proof Document"
                  helperText="Choose Camera, Photos / Videos, or Files."
                  disabled={isReadingProofFile}
                  onFileSelected={handleProofFileObject}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                    proofFile
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'
                      : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                  }`}
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>
                    {isReadingProofFile
                      ? 'Reading...'
                      : proofFile
                      ? 'Change File'
                      : 'Choose File'}
                  </span>
                </InAppMediaUploadButton>
                {proofFile && (
                  <button
                    type="button"
                    onClick={() => onProofFileChange?.(null)}
                    className="px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-600 hover:text-rose-600 text-xs font-semibold cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Where Name Will Be Updated{' '}
            <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <input
            type="text"
            value={value.whereNameWillBeUpdated}
            onChange={(e) => update('whereNameWillBeUpdated', e.target.value)}
            placeholder={getPlaceholder('e.g. Passport, Bank Account, School Marksheet')}
            className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* 4. Wrong / Defective Name Details (Standalone Section) */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-3`}>
        <TopicHeader
          number={4}
          title="Wrong / Defective Name Details"
          question="What is the incorrect or defective name printed on your existing records?"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              First Name <span className="text-red-500 font-bold">*</span>
            </label>
            <input
              type="text"
              value={value.wrongFirstName}
              onChange={(e) => update('wrongFirstName', e.target.value)}
              placeholder={getPlaceholder('e.g. Arav')}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Middle Name <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={value.wrongMiddleName}
              onChange={(e) => update('wrongMiddleName', e.target.value)}
              placeholder={getPlaceholder('e.g. Kumar')}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Last Name <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={value.wrongLastName}
              onChange={(e) => update('wrongLastName', e.target.value)}
              placeholder={getPlaceholder('e.g. Shrama')}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>
      </div>

      {/* 5. Document(s) to Correct (Separate Section with Multi-Select Dropdown + Per-Document Details) */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-3`}>
        <TopicHeader
          number={5}
          title="Document(s) to Correct"
          question="Select all documents where the wrong name needs to be corrected and enter each document's details."
        />

        {/* Multi-Select Dropdown */}
        <div ref={multiSelectRef} className="relative">
          <button
            type="button"
            onClick={() => setIsMultiSelectOpen((prev) => !prev)}
            className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-900 flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
            aria-expanded={isMultiSelectOpen}
            aria-haspopup="listbox"
          >
            <span className={value.documentsToCorrect.length > 0 ? 'text-slate-900 font-semibold truncate' : 'text-slate-500 truncate'}>
              {value.documentsToCorrect.length === 0
                ? 'Select document(s) to correct...'
                : `${value.documentsToCorrect.length} selected: ${value.documentsToCorrect.join(', ')}`}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                isMultiSelectOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isMultiSelectOpen && (
            <div
              role="listbox"
              aria-multiselectable="true"
              className="absolute z-40 mt-1.5 w-full bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden animate-fadeIn"
            >
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                {allMultiSelectDocs.map((docName) => {
                  const isSelected = value.documentsToCorrect.includes(docName);
                  return (
                    <button
                      key={docName}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => toggleDocumentToCorrect(docName)}
                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs sm:text-sm cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50 text-blue-900 font-bold'
                          : 'text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="truncate">{docName}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Add Custom Document inside Dropdown */}
              <div className="p-2.5 bg-slate-50 border-t border-slate-200 flex items-center gap-2">
                <input
                  type="text"
                  value={customDocInput}
                  onChange={(e) => setCustomDocInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomDocument();
                    }
                  }}
                  placeholder="Add other document name..."
                  className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={handleAddCustomDocument}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Dedicated Per-Document Detail Cards */}
        {value.documentsToCorrect.length > 0 && (
          <div className="space-y-3 pt-1">
            {value.documentsToCorrect.map((docName) => {
              const entry = value.documentCorrectionDetails?.[docName] || {
                number: '',
                expiry: '',
                extra: ''
              };
              const meta = getDocNumberMeta(docName);

              return (
                <div
                  key={docName}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 animate-fadeIn"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                      {docName}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleDocumentToCorrect(docName)}
                      aria-label={`Remove ${docName}`}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {docName === 'Aadhaar Card' ? (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        {meta.label} <span className="text-red-500 font-bold">*</span>
                      </label>
                      <MaskedAadhaarLast4Input
                        value={entry.number}
                        onValueChange={(last4) =>
                          updateDocumentEntry(docName, { number: last4 })
                        }
                        accentColor="blue"
                        ariaLabel={`Last 4 digits of ${docName}`}
                      />
                    </div>
                  ) : docName === 'PAN Card' ? (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        {meta.label} <span className="text-red-500 font-bold">*</span>
                      </label>
                      <SmartPanInput
                        value={entry.number}
                        onValueChange={(formatted) =>
                          updateDocumentEntry(docName, { number: formatted })
                        }
                        placeholder={getPlaceholder('ABCDE1234F')}
                        ariaLabel={`${docName} number`}
                      />
                    </div>
                  ) : isCardDoc(docName) ? (
                    <div className="grid grid-cols-[1fr_104px] gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          {docName} Number <span className="text-red-500 font-bold">*</span>
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={entry.number}
                          onChange={(e) =>
                            updateDocumentEntry(docName, {
                              number: formatCardNumberDisplay(e.target.value)
                            })
                          }
                          placeholder="1234 5678 9012 3456"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Expiry <span className="text-red-500 font-bold">*</span>
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={5}
                          value={entry.expiry || ''}
                          onChange={(e) =>
                            updateDocumentEntry(docName, {
                              expiry: formatCardExpiryInput(e.target.value)
                            })
                          }
                          placeholder="MM/YY"
                          className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs sm:text-sm font-mono text-center text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className={meta.extraLabel ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' : ''}>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          {meta.label} <span className="text-red-500 font-bold">*</span>
                        </label>
                        <input
                          type="text"
                          value={entry.number}
                          onChange={(e) =>
                            updateDocumentEntry(docName, {
                              number: meta.uppercase
                                ? e.target.value.toUpperCase()
                                : e.target.value
                            })
                          }
                          placeholder={getPlaceholder(meta.placeholder)}
                          className={`w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 ${
                            meta.uppercase ? 'font-mono uppercase' : ''
                          }`}
                        />
                      </div>
                      {meta.extraLabel && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            {meta.extraLabel}
                          </label>
                          <input
                            type="text"
                            value={entry.extra || ''}
                            onChange={(e) =>
                              updateDocumentEntry(docName, { extra: e.target.value })
                            }
                            placeholder={getPlaceholder(meta.extraPlaceholder || '')}
                            className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 6. Purpose of Affidavit */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-2.5`}>
        <TopicHeader
          number={6}
          title="Purpose of Affidavit"
          question="For what purpose or authority will this name change affidavit be used?"
          required
        />

        <div className="grid grid-cols-1 gap-2">
          {NAME_CHANGE_PURPOSE_OPTIONS.map((option) => {
            const isSelected = value.purposeOfAffidavit === option;
            return (
              <label key={option} className={optionCardClass(isSelected)}>
                <input
                  type="radio"
                  name="nameChangePurpose"
                  checked={isSelected}
                  onChange={() => update('purposeOfAffidavit', option)}
                  className="sr-only"
                />
                <CircleIndicator checked={isSelected} />
                <span>{option}</span>
              </label>
            );
          })}
        </div>

        {value.purposeOfAffidavit === 'Specific Purpose / Gazette / Publication / Other' && (
          <div className="pt-1 animate-fadeIn">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Specific Purpose / Authority Details{' '}
              <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={value.purposeSpecificDetail}
              onChange={(e) => update('purposeSpecificDetail', e.target.value)}
              placeholder={getPlaceholder('e.g. Central Gazette of India / University Records')}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        )}
      </div>

      {/* 7. Newspaper or Official Notice */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-2.5`}>
        <TopicHeader
          number={7}
          title="Newspaper or Official Notice"
          question="Will you publish this name change in a newspaper or official government notice if required?"
          required
        />

        <div className="grid grid-cols-1 gap-2">
          {NAME_CHANGE_NEWSPAPER_OPTIONS.map((option) => {
            const isSelected = value.newspaperNoticeChoice === option;
            return (
              <label key={option} className={optionCardClass(isSelected)}>
                <input
                  type="radio"
                  name="nameChangeNewspaperNotice"
                  checked={isSelected}
                  onChange={() => update('newspaperNoticeChoice', option)}
                  className="sr-only"
                />
                <CircleIndicator checked={isSelected} />
                <span>{option}</span>
              </label>
            );
          })}
        </div>

        {value.newspaperNoticeChoice ===
          'Yes, I will publish it in a newspaper or official notice if required.' && (
          <div className={`${SUBQUESTION_DIVIDER_CLASS} animate-fadeIn`}>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Newspaper/Notice Detail{' '}
              <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <AutoExpandTextarea
              minRows={2}
              value={value.newspaperNoticeDetail}
              onChange={(e) => update('newspaperNoticeDetail', e.target.value)}
              placeholder={getPlaceholder('e.g. Newspaper name, publication date, or Gazette reference...')}
              className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        )}
      </div>

      {/* 4 Direct-Text Declaration Checkboxes */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-2.5`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            Mandatory Confirmations &amp; Declarations <span className="text-red-500 font-bold">*</span>
          </span>
          <span className="text-[11px] text-slate-500 font-medium shrink-0">
            All 4 required
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <label className={optionCardClass(value.confirmGoodFaithNoFraud, '', true)}>
            <input
              type="checkbox"
              checked={value.confirmGoodFaithNoFraud}
              onChange={(e) => update('confirmGoodFaithNoFraud', e.target.checked)}
              className="sr-only"
            />
            <CircleIndicator checked={value.confirmGoodFaithNoFraud} className="mt-0.5" />
            <span className="leading-relaxed">{NAME_CHANGE_DECLARATION_POINTS.goodFaith}</span>
          </label>

          <label className={optionCardClass(value.confirmSamePerson, '', true)}>
            <input
              type="checkbox"
              checked={value.confirmSamePerson}
              onChange={(e) => update('confirmSamePerson', e.target.checked)}
              className="sr-only"
            />
            <CircleIndicator checked={value.confirmSamePerson} className="mt-0.5" />
            <span className="leading-relaxed">{NAME_CHANGE_DECLARATION_POINTS.samePerson}</span>
          </label>

          <label className={optionCardClass(value.confirmRenounceFormerName, '', true)}>
            <input
              type="checkbox"
              checked={value.confirmRenounceFormerName}
              onChange={(e) => update('confirmRenounceFormerName', e.target.checked)}
              className="sr-only"
            />
            <CircleIndicator checked={value.confirmRenounceFormerName} className="mt-0.5" />
            <span className="leading-relaxed">
              {NAME_CHANGE_DECLARATION_POINTS.renounceFormer}
            </span>
          </label>

          <label className={optionCardClass(value.confirmTrueAndAgreeTerms, '', true)}>
            <input
              type="checkbox"
              checked={value.confirmTrueAndAgreeTerms}
              onChange={(e) => update('confirmTrueAndAgreeTerms', e.target.checked)}
              className="sr-only"
            />
            <CircleIndicator checked={value.confirmTrueAndAgreeTerms} className="mt-0.5" />
            <span className="leading-relaxed">{NAME_CHANGE_DECLARATION_POINTS.trueAndAgree}</span>
          </label>
        </div>
      </div>

      {/* 8. Verification Place */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-3`}>
        <TopicHeader
          number={8}
          title="Verification Place"
          question="In which city or place is the affidavit being verified or executed?"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              State / Union Territory <span className="text-red-500 font-bold">*</span>
            </label>
            <WhiteSelect
              variant="compact"
              value={value.verificationState}
              onChange={(val) => {
                onVerificationStateManualEdit?.();
                update('verificationState', val);
              }}
              options={[
                ...INDIAN_28_STATES.map((s) => ({
                  value: s,
                  label: s,
                  group: '28 Indian States'
                })),
                ...INDIAN_8_UTS.map((ut) => ({
                  value: ut,
                  label: ut,
                  group: '8 Union Territories'
                }))
              ]}
              aria-label="Verification State or Union Territory"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              City / Place <span className="text-red-500 font-bold">*</span>
            </label>
            <input
              type="text"
              value={value.verificationCity}
              onChange={(e) => {
                onVerificationCityManualEdit?.();
                update('verificationCity', e.target.value);
              }}
              placeholder={getPlaceholder('Enter City / Place')}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
