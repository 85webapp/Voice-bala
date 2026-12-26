import React, { useState } from 'react';
import { UploadCloud, FileCheck2, Sparkles, Loader2, RotateCcw, AlertCircle } from 'lucide-react';
import { TopicHeader } from './TopicHeader';
import { WhiteSelect } from './WhiteSelect';
import { AutoExpandTextarea } from './AutoExpandTextarea';
import { SmartDatePicker } from './DateOfBirthPicker';
import { INDIAN_28_STATES, INDIAN_8_UTS } from './AddressFieldGroup';
import { InAppMediaUploadButton } from './InAppMediaUpload';
import {
  SmartPanInput,
  MaskedAadhaarLast4Input,
  isValidPanFormat,
  normalizeAadhaarLast4,
  formatMaskedAadhaar
} from './SmartIdentityInputs';
import {
  CircleIndicator,
  optionCardClass,
  TOPIC_DIVIDER_CLASS
} from './OptionControl';
import { useExampleDetails } from '../hooks/useExampleDetails';
import { isValidDdMmYyyyDate } from './DobCorrectionAffidavitPage4';
import {
  readFileAsUploadPayload,
  UploadedDocumentPayload
} from '../services/encryptionService';

export const LOSS_DOCUMENT_TYPE_OPTIONS = [
  'Aadhaar Card',
  'PAN Card',
  'Voter ID',
  'Driving License',
  'Passport',
  'Visa',
  'Bank Passbook',
  'Debit Card',
  'Credit Card',
  'Loan Document',
  'Marksheet',
  'Birth Certificate',
  'Ration Card',
  'Utility Bill',
  'Custom'
] as const;

export const LOSS_POLICE_REPORT_OPTIONS = [
  'Yes, searched thoroughly and filed a police complaint / lost report',
  'Yes, searched thoroughly but no police complaint yet'
] as const;

export const LOSS_PURPOSE_OPTIONS = [
  'To get a duplicate copy',
  'To re-issue / reuse for official work',
  'To update an official record',
  'Other purpose'
] as const;

export const LOSS_DECLARATION_POINTS = {
  notSecurityOrHeld:
    'I confirm the lost document is not given as security, kept on loan/pledge, or held by anyone else to my knowledge.',
  ifFoundLater:
    'If I find the lost document later, I will inform the office/authority or handle it as required, and I will not misuse it.',
  honestIntent:
    'I confirm I am making the affidavit honestly to get my work done, not to cheat anyone, hide debts/money, or escape any legal or police case.',
  trueAndAgree:
    'I confirm all the details I gave are true, nothing important is hidden, and I sign and agree to these terms.'
} as const;

export interface LostDocumentEntry {
  id: string;
  documentType: string;
  customDocumentName: string;
  documentNumber: string;
  documentDetails: string;
}

export function createEmptyLostDocumentEntry(index: number): LostDocumentEntry {
  return {
    id: `lost-doc-${index}-${Date.now()}`,
    documentType: '',
    customDocumentName: '',
    documentNumber: '',
    documentDetails: ''
  };
}

export function getResolvedLostDocName(entry: LostDocumentEntry): string {
  if (entry.documentType === 'Custom') {
    return entry.customDocumentName.trim();
  }
  return entry.documentType.trim();
}

export function getFormattedLostDocNumber(entry: LostDocumentEntry): string {
  if (entry.documentType === 'Aadhaar Card') {
    return formatMaskedAadhaar(entry.documentNumber);
  }
  return entry.documentNumber.trim();
}

export interface LossOfDocumentDetails {
  // 0. Number of Lost Documents (1..5)
  documentCount: number;
  documents: LostDocumentEntry[];

  // 1. Synced summary fields (for backward compatibility with submission payload)
  lostDocumentName: string;
  lostDocumentNumber: string;
  lostDocumentDetails: string;

  // 2. When, Where, and How Lost
  dateOfLoss: string;
  lostPlace: string;
  howLostDescription: string;

  // 3. Search and Police Report
  searchAndPoliceStatus: '' | (typeof LOSS_POLICE_REPORT_OPTIONS)[number];
  policeReportReference: string;
  searchReasonOrNote: string;

  // 4. Purpose of Affidavit
  purposes: string[];
  officeBankSchoolDeptName: string;
  exactPurposeText: string;

  // 5. Verification City
  verificationState: string;
  verificationCity: string;

  // 6. Declarations (4 mandatory checkboxes)
  confirmNotSecurityOrHeld: boolean;
  confirmIfFoundLater: boolean;
  confirmHonestIntent: boolean;
  confirmTrueAndAgree: boolean;
}

export const DEFAULT_LOSS_OF_DOCUMENT_DETAILS: LossOfDocumentDetails = {
  documentCount: 1,
  documents: [
    {
      id: 'lost-doc-1',
      documentType: '',
      customDocumentName: '',
      documentNumber: '',
      documentDetails: ''
    }
  ],
  lostDocumentName: '',
  lostDocumentNumber: '',
  lostDocumentDetails: '',
  dateOfLoss: '',
  lostPlace: '',
  howLostDescription: '',
  searchAndPoliceStatus: '',
  policeReportReference: '',
  searchReasonOrNote: '',
  purposes: [],
  officeBankSchoolDeptName: '',
  exactPurposeText: '',
  verificationState: 'Uttar Pradesh',
  verificationCity: '',
  confirmNotSecurityOrHeld: false,
  confirmIfFoundLater: false,
  confirmHonestIntent: false,
  confirmTrueAndAgree: false
};

function syncSummaryFields(details: LossOfDocumentDetails): LossOfDocumentDetails {
  const docs = details.documents.length > 0 ? details.documents : DEFAULT_LOSS_OF_DOCUMENT_DETAILS.documents;
  const isMulti = docs.length > 1;
  const names = docs.map((d, i) => {
    const n = getResolvedLostDocName(d);
    return isMulti ? `1.${i + 1}: ${n || 'Not selected'}` : n;
  });
  const nums = docs.map((d, i) => {
    const num = getFormattedLostDocNumber(d);
    return isMulti ? `1.${i + 1}: ${num || 'N/A'}` : num;
  });
  const dets = docs.map((d, i) => {
    const det = d.documentDetails.trim();
    return isMulti ? `1.${i + 1}: ${det || 'N/A'}` : det;
  });

  return {
    ...details,
    lostDocumentName: names.filter(Boolean).join(' | '),
    lostDocumentNumber: nums.filter(Boolean).join(' | '),
    lostDocumentDetails: dets.filter(Boolean).join(' | ')
  };
}

export function validateLossOfDocumentPage4(details: LossOfDocumentDetails): string | null {
  const docs = details.documents && details.documents.length > 0 ? details.documents : [];
  if (docs.length === 0) {
    return 'Please select Number of Documents and enter lost document details.';
  }

  const isMulti = docs.length > 1;
  for (let i = 0; i < docs.length; i++) {
    const doc = docs[i];
    const tag = isMulti ? ` (${`1.${i + 1}`})` : '';
    if (!doc.documentType) {
      return `Please select Lost Document Name${tag}.`;
    }
    if (doc.documentType === 'Custom' && !doc.customDocumentName.trim()) {
      return `Please enter custom Lost Document Name${tag}.`;
    }
    if (doc.documentType === 'Aadhaar Card') {
      if (normalizeAadhaarLast4(doc.documentNumber).length !== 4) {
        return `Please enter the last 4 digits of Aadhaar card${tag}.`;
      }
    } else if (doc.documentType === 'PAN Card') {
      if (!isValidPanFormat(doc.documentNumber)) {
        return `Please enter a valid 10-character PAN Card number (ABCDE1234F)${tag}.`;
      }
    } else if (!doc.documentNumber.trim()) {
      return `Please enter Lost Document Number${tag}.`;
    }
    if (!doc.documentDetails.trim()) {
      return `Please enter Lost Document Details${tag}.`;
    }
  }

  if (!isValidDdMmYyyyDate(details.dateOfLoss)) {
    return 'Please enter or select a valid Date of Loss (DD/MM/YYYY).';
  }
  if (!details.lostPlace.trim()) {
    return 'Please enter Lost Document Place.';
  }
  if (!details.howLostDescription.trim()) {
    return 'Please explain how the document was lost.';
  }
  if (!details.searchAndPoliceStatus) {
    return 'Please select an option under Search and Police Report.';
  }
  if (details.purposes.length === 0) {
    return 'Please select at least one option under Purpose of Affidavit.';
  }
  if (!details.officeBankSchoolDeptName.trim()) {
    return 'Please enter Office, bank, school, or department name.';
  }
  if (!details.exactPurposeText.trim()) {
    return 'Please write the exact purpose under Purpose of Affidavit.';
  }
  if (!details.verificationState.trim()) {
    return 'Please select State under Verification City.';
  }
  if (!details.verificationCity.trim()) {
    return 'Please enter City / Place under Verification City.';
  }
  if (
    !details.confirmNotSecurityOrHeld ||
    !details.confirmIfFoundLater ||
    !details.confirmHonestIntent ||
    !details.confirmTrueAndAgree
  ) {
    return 'Please tick all 4 declaration checkboxes before continuing.';
  }
  return null;
}

interface LossOfDocumentAffidavitPage4Props {
  value: LossOfDocumentDetails;
  onChange: (next: LossOfDocumentDetails) => void;
  lostDocFile?: UploadedDocumentPayload | null;
  onLostDocFileChange?: (file: UploadedDocumentPayload | null) => void;
  onVerificationStateManualEdit?: () => void;
  onVerificationCityManualEdit?: () => void;
}

export const LossOfDocumentAffidavitPage4: React.FC<LossOfDocumentAffidavitPage4Props> = ({
  value,
  onChange,
  lostDocFile = null,
  onLostDocFileChange,
  onVerificationStateManualEdit,
  onVerificationCityManualEdit
}) => {
  const { getPlaceholder } = useExampleDetails();
  const [isReadingFile, setIsReadingFile] = useState(false);

  // AI Story Reorganization state
  const [isReorganizing, setIsReorganizing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [previousStoryDraft, setPreviousStoryDraft] = useState<string | null>(null);

  const documents =
    value.documents && value.documents.length > 0
      ? value.documents
      : DEFAULT_LOSS_OF_DOCUMENT_DETAILS.documents;
  const documentCount = value.documentCount || documents.length || 1;
  const isMulti = documentCount > 1;

  const commitChange = (next: LossOfDocumentDetails) => {
    onChange(syncSummaryFields(next));
  };

  const handleDocumentCountChange = (countStr: string) => {
    const count = Math.min(5, Math.max(1, Number(countStr) || 1));
    const nextDocs = [...documents];
    while (nextDocs.length < count) {
      nextDocs.push(createEmptyLostDocumentEntry(nextDocs.length + 1));
    }
    if (nextDocs.length > count) {
      nextDocs.length = count;
    }
    commitChange({
      ...value,
      documentCount: count,
      documents: nextDocs
    });
  };

  const updateDocEntry = <K extends keyof LostDocumentEntry>(
    index: number,
    key: K,
    val: LostDocumentEntry[K]
  ) => {
    const nextDocs = documents.map((doc, idx) => {
      if (idx !== index) return doc;
      if (key === 'documentType') {
        const nextType = String(val);
        // Reset number cleanly when switching into/out of specialized formats (Aadhaar / PAN)
        const shouldResetNum =
          doc.documentType === 'Aadhaar Card' ||
          doc.documentType === 'PAN Card' ||
          nextType === 'Aadhaar Card' ||
          nextType === 'PAN Card';
        return {
          ...doc,
          documentType: nextType,
          documentNumber: shouldResetNum ? '' : doc.documentNumber,
          customDocumentName: nextType === 'Custom' ? doc.customDocumentName : ''
        };
      }
      return { ...doc, [key]: val };
    });
    commitChange({ ...value, documents: nextDocs });
  };

  const handleLostDocFile = async (file: File) => {
    setIsReadingFile(true);
    try {
      const label = value.lostDocumentName.trim()
        ? `Lost Document Copy (${value.lostDocumentName.trim()})`
        : 'Lost Document Optional Photo/File';
      const payload = await readFileAsUploadPayload(file, label);
      if (payload) {
        onLostDocFileChange?.(payload);
      }
    } finally {
      setIsReadingFile(false);
    }
  };

  const update = <K extends keyof LossOfDocumentDetails>(
    key: K,
    val: LossOfDocumentDetails[K]
  ) => {
    commitChange({ ...value, [key]: val });
  };

  const togglePurpose = (option: string) => {
    const exists = value.purposes.includes(option);
    const nextPurposes = exists
      ? value.purposes.filter((item) => item !== option)
      : [...value.purposes, option];
    commitChange({
      ...value,
      purposes: nextPurposes
    });
  };

  const handleReorganizeStoryByAi = async () => {
    const raw = value.howLostDescription.trim();
    setAiError(null);
    if (!raw) {
      setAiError('Please write your story in the box first, then click Reorganize Story by AI.');
      return;
    }

    setIsReorganizing(true);
    try {
      const resolvedNames = documents
        .map((d) => getResolvedLostDocName(d))
        .filter(Boolean)
        .join(', ');

      const res = await fetch('/api/reorganize-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          story: raw,
          documentNames: resolvedNames,
          dateOfLoss: value.dateOfLoss,
          lostPlace: value.lostPlace
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.reorganizedStory) {
        setAiError(data?.error || 'Failed to reorganize story with AI. Please try again.');
        return;
      }

      setPreviousStoryDraft(value.howLostDescription);
      commitChange({
        ...value,
        howLostDescription: data.reorganizedStory
      });
    } catch {
      setAiError('Network error while connecting to AI service. Please try again.');
    } finally {
      setIsReorganizing(false);
    }
  };

  const handleUndoAiStory = () => {
    if (previousStoryDraft === null) return;
    commitChange({
      ...value,
      howLostDescription: previousStoryDraft
    });
    setPreviousStoryDraft(null);
    setAiError(null);
  };

  return (
    <div className="space-y-6">
      {/* 0. Number of Documents Selector (Placed at the VERY TOP) */}
      <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-4 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <label className="block text-xs sm:text-sm font-black text-slate-900">
              Number of Lost Documents <span className="text-red-500 font-bold">*</span>
            </label>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Select how many documents were lost. Selecting 2 or more automatically splits details into 1.1, 1.2, etc.
            </p>
          </div>
          <div className="w-full sm:w-44 shrink-0" data-validation-key="number of documents">
            <WhiteSelect
              variant="compact"
              value={String(documentCount)}
              onChange={handleDocumentCountChange}
              options={[
                { value: '1', label: '1 Document' },
                { value: '2', label: '2 Documents' },
                { value: '3', label: '3 Documents' },
                { value: '4', label: '4 Documents' },
                { value: '5', label: '5 Documents' }
              ]}
              aria-label="Number of Lost Documents"
            />
          </div>
        </div>
      </div>

      {/* 1. Loss of Document Details (Single: 1, Multiple: 1.1, 1.2, ...) */}
      <div className="space-y-4">
        <TopicHeader
          number={1}
          title="Loss of Document Details"
          question={
            isMulti
              ? `Enter details for all ${documentCount} lost documents below (1.1 to 1.${documentCount}).`
              : 'Which document is lost and what are its details or number?'
          }
          required
        />

        <div className="space-y-4">
          {documents.map((doc, idx) => {
            const subLabel = isMulti ? `1.${idx + 1}` : null;
            const isAadhaar = doc.documentType === 'Aadhaar Card';
            const isPan = doc.documentType === 'PAN Card';
            const isCustom = doc.documentType === 'Custom';

            return (
              <div
                key={doc.id || idx}
                className={
                  isMulti
                    ? 'rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5'
                    : 'space-y-3.5'
                }
              >
                {subLabel && (
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-200/80">
                    <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-lg bg-slate-900 text-white text-xs font-black">
                      {subLabel}
                    </span>
                    <span className="text-xs sm:text-sm font-black text-slate-900">
                      Loss of Document Details
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Lost Document Name Dropdown */}
                  <div data-validation-key={`lost document name ${subLabel || ''}`.trim()}>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Lost Document Name <span className="text-red-500 font-bold">*</span>
                    </label>
                    <WhiteSelect
                      variant="compact"
                      value={doc.documentType}
                      onChange={(val) => updateDocEntry(idx, 'documentType', val)}
                      placeholder="Select Lost Document"
                      options={LOSS_DOCUMENT_TYPE_OPTIONS.map((opt) => ({
                        value: opt,
                        label: opt === 'Custom' ? 'Custom (Enter Other Document)' : opt
                      }))}
                      aria-label={`Lost Document Name ${subLabel || ''}`}
                    />
                  </div>

                  {/* Dynamic Lost Document Number Input */}
                  <div data-validation-key={`lost document number ${subLabel || ''}`.trim()}>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isAadhaar
                        ? 'Masked Aadhaar Number (Last 4 Digits)'
                        : isPan
                        ? 'PAN Card Number'
                        : 'Lost Document Number'}{' '}
                      <span className="text-red-500 font-bold">*</span>
                    </label>

                    {isAadhaar ? (
                      <div>
                        <MaskedAadhaarLast4Input
                          value={doc.documentNumber}
                          onValueChange={(val) => updateDocEntry(idx, 'documentNumber', val)}
                          accentColor="blue"
                          ariaLabel={`Last 4 digits of Aadhaar card ${subLabel || ''}`}
                        />
                        <p className="text-[10px] text-slate-500 font-medium mt-1">
                          For privacy, enter only the last 4 digits of your Aadhaar card.
                        </p>
                      </div>
                    ) : isPan ? (
                      <SmartPanInput
                        value={doc.documentNumber}
                        onValueChange={(val) => updateDocEntry(idx, 'documentNumber', val)}
                        placeholder={getPlaceholder('ABCDE1234F')}
                        required
                        ariaLabel={`PAN Card Number ${subLabel || ''}`}
                      />
                    ) : (
                      <input
                        type="text"
                        required
                        value={doc.documentNumber}
                        onChange={(e) => updateDocEntry(idx, 'documentNumber', e.target.value)}
                        placeholder={getPlaceholder('e.g. Certificate No. / Roll No. / Reg. No.')}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    )}
                  </div>
                </div>

                {/* Custom Document Name Input when 'Custom' is chosen */}
                {isCustom && (
                  <div data-validation-key={`custom lost document name ${subLabel || ''}`.trim()}>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Enter Custom Document Name <span className="text-red-500 font-bold">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={doc.customDocumentName}
                      onChange={(e) => updateDocEntry(idx, 'customDocumentName', e.target.value)}
                      placeholder={getPlaceholder('e.g. Vehicle RC / Sale Deed / Share Certificate')}
                      className="w-full bg-white border border-blue-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                )}

                {/* Lost Document Details */}
                <div data-validation-key={`lost document details ${subLabel || ''}`.trim()}>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Lost Document Details <span className="text-red-500 font-bold">*</span>
                  </label>
                  <AutoExpandTextarea
                    minRows={2}
                    required
                    value={doc.documentDetails}
                    onChange={(e) => updateDocEntry(idx, 'documentDetails', e.target.value)}
                    placeholder={getPlaceholder(
                      'Mention issuing board/authority, issue year, branch/account info, or holder particulars...'
                    )}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Optional Lost Document Photo / File Upload (In-App Camera & Gallery Sheet) */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-xs font-bold text-slate-800">
              {lostDocFile ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <FileCheck2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {lostDocFile.fileName} ({Math.max(1, Math.round(lostDocFile.sizeBytes / 1024))} KB)
                  </span>
                </span>
              ) : (
                <>
                  Upload Lost Document Photo / Copy{' '}
                  <span className="text-slate-400 font-normal">(Optional)</span>
                </>
              )}
            </span>
            <span className="block text-[11px] text-slate-500 mt-0.5">
              Optional photocopy, scan, or screenshot — all formats supported
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <InAppMediaUploadButton
              title="Upload Lost Document Copy"
              helperText="Use camera or pick any file format (image, PDF, DOC, etc.)"
              disabled={isReadingFile}
              onFileSelected={handleLostDocFile}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                lostDocFile
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>
                {isReadingFile ? 'Reading...' : lostDocFile ? 'Change File' : 'Upload File'}
              </span>
            </InAppMediaUploadButton>
            {lostDocFile && (
              <button
                type="button"
                onClick={() => onLostDocFileChange?.(null)}
                className="px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-600 hover:text-rose-600 text-xs font-semibold cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. When, Where, and How Lost */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-3.5`}>
        <TopicHeader
          number={2}
          title="When, Where, and How Lost"
          question="When, where, and how did you lose the document?"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div data-validation-key="date of loss">
            <SmartDatePicker
              label="Date of Loss"
              value={value.dateOfLoss}
              onChange={(val) => update('dateOfLoss', val)}
              required
              compact
              placeholder="DD/MM/YYYY"
            />
          </div>

          <div data-validation-key="lost document place">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Lost Document Place <span className="text-red-500 font-bold">*</span>
            </label>
            <input
              type="text"
              required
              value={value.lostPlace}
              onChange={(e) => update('lostPlace', e.target.value)}
              placeholder={getPlaceholder('e.g. Sector 18 Metro Station, Noida / Transit to Delhi')}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div data-validation-key="how the document was lost" className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            How the Document Was Lost <span className="text-red-500 font-bold">*</span>
          </label>
          <AutoExpandTextarea
            minRows={3}
            required
            value={value.howLostDescription}
            onChange={(e) => {
              if (aiError) setAiError(null);
              update('howLostDescription', e.target.value);
            }}
            placeholder={getPlaceholder(
              'Write in your own words how your document got lost (e.g. mera folder metro me gir gaya tha jab mai office ja raha tha)...'
            )}
            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          {/* AI Story Reorganizer Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={handleReorganizeStoryByAi}
              disabled={isReorganizing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              {isReorganizing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Reorganizing with AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Reorganize Story by AI</span>
                </>
              )}
            </button>

            {previousStoryDraft !== null && !isReorganizing && (
              <button
                type="button"
                onClick={handleUndoAiStory}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo AI Rewrite</span>
              </button>
            )}

            <span className="text-[11px] text-slate-500">
              Fixes grammar, spelling &amp; formats your story cleanly for the affidavit.
            </span>
          </div>

          {aiError && (
            <div className="flex items-start gap-1.5 rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{aiError}</span>
            </div>
          )}
        </div>
      </div>

      {/* 3. Search and Police Report */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-3`} data-validation-key="search and police report">
        <TopicHeader
          number={3}
          title="Search and Police Report"
          question="Did you look for the document and did you file a police complaint or lost report?"
          required
        />

        <div className="grid grid-cols-1 gap-2">
          {LOSS_POLICE_REPORT_OPTIONS.map((option) => {
            const isSelected = value.searchAndPoliceStatus === option;
            return (
              <label key={option} className={optionCardClass(isSelected)}>
                <input
                  type="radio"
                  name="lossPoliceStatus"
                  checked={isSelected}
                  onChange={() => update('searchAndPoliceStatus', option)}
                  className="sr-only"
                />
                <CircleIndicator checked={isSelected} />
                <span>{option}</span>
              </label>
            );
          })}
        </div>

        {value.searchAndPoliceStatus === LOSS_POLICE_REPORT_OPTIONS[0] && (
          <div className="rounded-xl bg-emerald-50/55 border border-emerald-200/80 p-3 space-y-1.5 animate-fadeIn">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-bold text-slate-700">
                Police Station / NCR / Lost Report Number &amp; Date
              </label>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-100/90 text-emerald-800 border border-emerald-300/80 text-[10px] font-semibold">
                Optional
              </span>
            </div>
            <input
              type="text"
              value={value.policeReportReference}
              onChange={(e) => update('policeReportReference', e.target.value)}
              placeholder={getPlaceholder('e.g. Lost Report / NCR No. 1245/2026, Sector 20 Police Station')}
              className="w-full bg-white border border-emerald-200 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        )}

        {value.searchAndPoliceStatus === LOSS_POLICE_REPORT_OPTIONS[1] && (
          <div className="rounded-xl bg-emerald-50/55 border border-emerald-200/80 p-3.5 space-y-2 animate-fadeIn">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-bold text-slate-900">
                Reason or note if needed
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-100/90 text-emerald-800 border border-emerald-300/80 text-[11px] font-semibold">
                Optional
              </span>
            </div>
            <AutoExpandTextarea
              minRows={2}
              value={value.searchReasonOrNote}
              onChange={(e) => update('searchReasonOrNote', e.target.value)}
              placeholder={getPlaceholder('Add any search efforts or reason why a police complaint has not been filed yet...')}
              className="w-full bg-white border border-emerald-200 rounded-xl p-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        )}
      </div>

      {/* 4. Purpose of Affidavit */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-3.5`}>
        <TopicHeader
          number={4}
          title="Purpose of Affidavit"
          question="Why do you need this lost document affidavit and where will you use it?"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" data-validation-key="purpose of affidavit">
          {LOSS_PURPOSE_OPTIONS.map((option) => {
            const isSelected = value.purposes.includes(option);
            return (
              <label key={option} className={optionCardClass(isSelected, '', true)}>
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => togglePurpose(option)}
                  className="sr-only"
                />
                <CircleIndicator checked={isSelected} className="mt-0.5" />
                <span>{option}</span>
              </label>
            );
          })}
        </div>

        <div data-validation-key="office, bank, school, or department name">
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Office, bank, school, or department name <span className="text-red-500 font-bold">*</span>
          </label>
          <input
            type="text"
            required
            value={value.officeBankSchoolDeptName}
            onChange={(e) => update('officeBankSchoolDeptName', e.target.value)}
            placeholder={getPlaceholder('e.g. CBSE Regional Office / State Bank of India / RTO Office')}
            className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div data-validation-key="exact purpose">
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Write the exact purpose <span className="text-red-500 font-bold">*</span>
          </label>
          <AutoExpandTextarea
            minRows={2}
            required
            value={value.exactPurposeText}
            onChange={(e) => update('exactPurposeText', e.target.value)}
            placeholder={getPlaceholder('e.g. To apply for duplicate Class 10 marksheet from CBSE board / duplicate RC from RTO...')}
            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* 5. Verification City */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-3`}>
        <TopicHeader
          number={5}
          title="Verification City"
          question="In which city are you signing or getting this affidavit verified?"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div data-validation-key="verification state">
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

          <div data-validation-key="verification city">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              City / Place <span className="text-red-500 font-bold">*</span>
            </label>
            <input
              type="text"
              required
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

      {/* 6. Declarations */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-2.5`} data-validation-key="declaration checkboxes">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            Declarations <span className="text-red-500 font-bold">*</span>
          </span>
          <span className="text-[11px] text-slate-500 font-medium shrink-0">
            All 4 required
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <label className={optionCardClass(value.confirmNotSecurityOrHeld, '', true)}>
            <input
              type="checkbox"
              checked={value.confirmNotSecurityOrHeld}
              onChange={(e) => update('confirmNotSecurityOrHeld', e.target.checked)}
              className="sr-only"
            />
            <CircleIndicator checked={value.confirmNotSecurityOrHeld} className="mt-0.5" />
            <span className="leading-relaxed">{LOSS_DECLARATION_POINTS.notSecurityOrHeld}</span>
          </label>

          <label className={optionCardClass(value.confirmIfFoundLater, '', true)}>
            <input
              type="checkbox"
              checked={value.confirmIfFoundLater}
              onChange={(e) => update('confirmIfFoundLater', e.target.checked)}
              className="sr-only"
            />
            <CircleIndicator checked={value.confirmIfFoundLater} className="mt-0.5" />
            <span className="leading-relaxed">{LOSS_DECLARATION_POINTS.ifFoundLater}</span>
          </label>

          <label className={optionCardClass(value.confirmHonestIntent, '', true)}>
            <input
              type="checkbox"
              checked={value.confirmHonestIntent}
              onChange={(e) => update('confirmHonestIntent', e.target.checked)}
              className="sr-only"
            />
            <CircleIndicator checked={value.confirmHonestIntent} className="mt-0.5" />
            <span className="leading-relaxed">{LOSS_DECLARATION_POINTS.honestIntent}</span>
          </label>

          <label className={optionCardClass(value.confirmTrueAndAgree, '', true)}>
            <input
              type="checkbox"
              checked={value.confirmTrueAndAgree}
              onChange={(e) => update('confirmTrueAndAgree', e.target.checked)}
              className="sr-only"
            />
            <CircleIndicator checked={value.confirmTrueAndAgree} className="mt-0.5" />
            <span className="leading-relaxed">{LOSS_DECLARATION_POINTS.trueAndAgree}</span>
          </label>
        </div>
      </div>
    </div>
  );
};
