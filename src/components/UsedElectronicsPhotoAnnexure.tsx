import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, FileCheck2, Image as ImageIcon, Plus, ShieldCheck, Trash2, UploadCloud } from 'lucide-react';
import { InAppMediaUploadButton } from './InAppMediaUpload';
import { CircleIndicator, optionCardClass } from './OptionControl';
import {
  DEFAULT_MAX_PHOTO_BYTES,
  fetchSignedPhotoConfig,
  formatMaxSizeMb,
  uploadPhotoViaSignedFlow
} from '../utils/photoValidation';

export interface AnnexurePhotoItem {
  id: string;
  slotLabel: string;
  isCustom: boolean;
  publicId: string;
  public_id?: string;
  assetRef: string;
  resource_type?: string;
  type?: string;
  fileName: string;
  mimeType: string;
  format: string;
  bytes?: number;
  sizeBytes: number;
  sha256: string;
  uploaded_at?: string;
  uploadedAtISO: string;
  linked?: boolean;
  /** UI-only ephemeral blob object URL for local thumbnail preview; never sent in payload */
  previewObjectUrl?: string;
}

export interface CustomAnnexureSlotDef {
  id: string;
  label: string;
}

export interface DevicePhotoAnnexureState {
  wantsPhotoAnnexure: '' | 'yes' | 'no';
  photos: AnnexurePhotoItem[];
  customSlots: CustomAnnexureSlotDef[];
  confirmExactDeclaration: boolean;
  confirmGenuineCurrentSession: boolean;
  confirmAuditMetadataLog: boolean;
  sessionId: string;
}

export function createAnnexureSessionId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `annex_${crypto.randomUUID()}`;
    }
  } catch {}
  return `annex_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createDefaultDevicePhotoAnnexure(): DevicePhotoAnnexureState {
  return {
    wantsPhotoAnnexure: '',
    photos: [],
    customSlots: [],
    confirmExactDeclaration: false,
    confirmGenuineCurrentSession: false,
    confirmAuditMetadataLog: false,
    sessionId: createAnnexureSessionId()
  };
}

export function getAdaptivePhotoSlots(gadgetCategory: string): string[] {
  switch (gadgetCategory) {
    case 'Mobile Phone':
      return [
        'Front View',
        'Back View',
        'Side / Frame Condition',
        'Screen On / Display Check',
        'IMEI / About Phone Screenshot',
        'Box & Accessories'
      ];
    case 'Laptop':
      return [
        'Front / Lid Closed',
        'Back / Bottom Serial Label',
        'Screen On & Keyboard',
        'Ports / Hinges / Edges',
        'Charger & Accessories'
      ];
    case 'Desktop PC / Monitor':
      return [
        'Monitor (Front / Screen On)',
        'CPU / Cabinet Exterior',
        'Internal Components / Motherboard',
        'Back Ports & Wiring',
        'Keyboard / Mouse / Peripherals',
        'System Specs Screenshot'
      ];
    case 'Tablet / iPad':
      return [
        'Front / Screen',
        'Back Body',
        'Side / Edges',
        'Screen On / IMEI Settings',
        'Accessories / Stylus / Box'
      ];
    case 'Gaming Console (PlayStation, Xbox, etc.)':
      return [
        'Console Front View',
        'Console Back / Serial & Ports',
        'Controller(s)',
        'Boot / Working Display',
        'Cables & Box'
      ];
    case 'Camera / Lens':
      return [
        'Camera Body Front',
        'Camera Body Back / LCD',
        'Lens Glass Close-up',
        'Serial Number Label',
        'Battery / Charger / Bag'
      ];
    case 'Smartwatch / Audio Gear':
      return [
        'Product Front View',
        'Product Back / Serial',
        'Charging Case / Dock',
        'Accessories / Strap / Box'
      ];
    default:
      return [
        'Front View',
        'Back View',
        'Side / Condition View',
        'Serial / Model Label',
        'Working Proof / Accessories'
      ];
  }
}

export function buildHindiAnnexureDeclaration(applicantName: string): string {
  const cleanName = (applicantName || '').trim() || 'नाम';
  return `मैं (${cleanName}) अपने पूरे होशो-हवास में पुष्टि करता/करती हूँ कि इस Annexure में दी गई फ़ोटो उसी डिवाइस/कंपोनेंट्स की हैं जिन्हें मैं सौंप/खरीद रहा/रही हूँ; इनका रंग, मॉडल और पहचान विवरण सही है।`;
}

export const ANNEXURE_EXTRA_CHECKBOXES = {
  genuineSession:
    'I confirm these photo(s) are genuine, unedited, belong strictly to the listed device/components, and were captured or selected by me during this submission session.',
  auditConsent:
    'I agree to store my session metadata (IP address, Timestamp, Order ID, asset reference ID, and SHA-256 file hash) in the order’s separate Annexure audit log for dispute protection.'
} as const;

export function validateDevicePhotoAnnexure(
  state: DevicePhotoAnnexureState
): string | null {
  if (!state.wantsPhotoAnnexure) {
    return 'Please confirm whether you want to attach device photos as an Annexure (Yes or No).';
  }
  if (state.wantsPhotoAnnexure === 'yes' && state.photos.length > 0) {
    if (
      !state.confirmExactDeclaration ||
      !state.confirmGenuineCurrentSession ||
      !state.confirmAuditMetadataLog
    ) {
      return 'Please tick all 3 Annexure photo verification checkboxes before proceeding.';
    }
  }
  return null;
}

export interface PhotoAnnexureLogPayload {
  orderId: string;
  sessionId: string;
  deviceCategory: string;
  partyName: string;
  wantsPhotoAnnexure: 'yes' | 'no';
  hindiDeclarationText: string;
  declarations: Array<{
    id: string;
    statement: string;
    status: 'Accepted' | 'Not Accepted';
  }>;
  photoCount: number;
  photos: Array<{
    slotLabel: string;
    isCustom: boolean;
    publicId: string;
    public_id: string;
    assetRef: string;
    resource_type: string;
    type: string;
    fileName: string;
    mimeType: string;
    format: string;
    bytes: number;
    sizeBytes: number;
    sha256: string;
    uploaded_at: string;
    uploadedAtISO: string;
    linked: boolean;
  }>;
  clientTimestamp: string;
  serverTimestampUTC?: string;
  serverTimestampIST?: string;
  ipAddress?: string;
  userAgent: string;
}

export function buildPhotoAnnexureLog(params: {
  state: DevicePhotoAnnexureState;
  orderId: string;
  deviceCategory: string;
  partyName: string;
  serverMeta?: {
    serverTimestampUTC?: string;
    serverTimestampIST?: string;
    ipAddress?: string;
  };
}): PhotoAnnexureLogPayload | null {
  const { state, orderId, deviceCategory, partyName, serverMeta } = params;
  if (state.wantsPhotoAnnexure !== 'yes' || state.photos.length === 0) {
    return null;
  }
  const hindiText = buildHindiAnnexureDeclaration(partyName);
  return {
    orderId,
    sessionId: state.sessionId,
    deviceCategory: deviceCategory || 'Electronics Gadget',
    partyName: partyName || 'Applicant',
    wantsPhotoAnnexure: 'yes',
    hindiDeclarationText: hindiText,
    declarations: [
      {
        id: 'hindi_annexure_declaration',
        statement: hindiText,
        status: state.confirmExactDeclaration ? 'Accepted' : 'Not Accepted'
      },
      {
        id: 'genuine_current_session',
        statement: ANNEXURE_EXTRA_CHECKBOXES.genuineSession,
        status: state.confirmGenuineCurrentSession ? 'Accepted' : 'Not Accepted'
      },
      {
        id: 'audit_metadata_log_consent',
        statement: ANNEXURE_EXTRA_CHECKBOXES.auditConsent,
        status: state.confirmAuditMetadataLog ? 'Accepted' : 'Not Accepted'
      }
    ],
    photoCount: state.photos.length,
    photos: state.photos.map((p) => ({
      slotLabel: p.slotLabel,
      isCustom: p.isCustom,
      publicId: p.publicId,
      public_id: p.public_id || p.publicId,
      assetRef: p.assetRef,
      resource_type: p.resource_type || 'image',
      type: p.type || 'authenticated',
      fileName: p.fileName,
      mimeType: p.mimeType,
      format: p.format,
      bytes: p.bytes ?? p.sizeBytes,
      sizeBytes: p.sizeBytes,
      sha256: p.sha256,
      uploaded_at: p.uploaded_at || p.uploadedAtISO,
      uploadedAtISO: p.uploadedAtISO,
      linked: Boolean(p.linked)
    })),
    clientTimestamp: new Date().toISOString(),
    serverTimestampUTC: serverMeta?.serverTimestampUTC,
    serverTimestampIST: serverMeta?.serverTimestampIST,
    ipAddress: serverMeta?.ipAddress,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : ''
  };
}

function revokePreviewUrl(url?: string) {
  if (!url) return;
  try {
    URL.revokeObjectURL(url);
  } catch {}
}

interface UsedElectronicsPhotoAnnexureProps {
  gadgetCategory: string;
  partyName: string;
  value: DevicePhotoAnnexureState;
  onChange: (next: DevicePhotoAnnexureState) => void;
}

export const UsedElectronicsPhotoAnnexure: React.FC<UsedElectronicsPhotoAnnexureProps> = ({
  gadgetCategory,
  partyName,
  value,
  onChange
}) => {
  const [customSlotName, setCustomSlotName] = useState('');
  const [loadingSlotKey, setLoadingSlotKey] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [maxPhotoBytes, setMaxPhotoBytes] = useState<number>(DEFAULT_MAX_PHOTO_BYTES);
  const latestPhotosRef = useRef<AnnexurePhotoItem[]>(value.photos);

  useEffect(() => {
    latestPhotosRef.current = value.photos;
  }, [value.photos]);

  useEffect(() => {
    let active = true;
    void fetchSignedPhotoConfig().then((cfg) => {
      if (active) {
        setMaxPhotoBytes(cfg.maxPhotoBytes);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      for (const item of latestPhotosRef.current) {
        revokePreviewUrl(item.previewObjectUrl);
      }
    };
  }, []);

  const adaptiveSlots = useMemo(
    () => getAdaptivePhotoSlots(gadgetCategory),
    [gadgetCategory]
  );

  const hindiDeclaration = useMemo(
    () => buildHindiAnnexureDeclaration(partyName),
    [partyName]
  );

  const allSlots = useMemo(
    () => [
      ...adaptiveSlots.map((label) => ({ key: `std:${label}`, label, isCustom: false })),
      ...value.customSlots.map((c) => ({ key: `custom:${c.id}`, label: c.label, isCustom: true, customId: c.id }))
    ],
    [adaptiveSlots, value.customSlots]
  );

  const findPhotoForSlot = (label: string) =>
    value.photos.find((p) => p.slotLabel.toLowerCase() === label.toLowerCase());

  const handleFileForSlot = async (
    slotLabel: string,
    isCustom: boolean,
    slotKey: string,
    file: File
  ) => {
    setSlotError(null);
    setLoadingSlotKey(slotKey);
    let previewObjectUrl: string | undefined;

    try {
      const uploaded = await uploadPhotoViaSignedFlow({
        file,
        slotLabel,
        sessionId: value.sessionId,
        deviceCategory: gadgetCategory || 'Electronics Gadget',
        maxPhotoBytes
      });

      // Local ephemeral blob preview — never base64 and never sent to server
      try {
        previewObjectUrl = URL.createObjectURL(file);
      } catch {}

      const existing = findPhotoForSlot(slotLabel);
      if (existing?.previewObjectUrl) {
        revokePreviewUrl(existing.previewObjectUrl);
      }

      const nextItem: AnnexurePhotoItem = {
        id: `${slotKey}_${Date.now()}`,
        slotLabel,
        isCustom,
        publicId: uploaded.publicId,
        public_id: uploaded.public_id,
        assetRef: uploaded.assetRef,
        resource_type: uploaded.resource_type,
        type: uploaded.type,
        fileName: file.name || `photo.${uploaded.format}`,
        mimeType: uploaded.mimeType,
        format: uploaded.format,
        bytes: uploaded.bytes,
        sizeBytes: uploaded.sizeBytes,
        sha256: uploaded.sha256,
        uploaded_at: uploaded.uploaded_at,
        uploadedAtISO: uploaded.uploadedAtISO,
        linked: uploaded.linked,
        previewObjectUrl
      };

      const remaining = value.photos.filter(
        (p) => p.slotLabel.toLowerCase() !== slotLabel.toLowerCase()
      );
      onChange({
        ...value,
        photos: [...remaining, nextItem]
      });
    } catch (err: any) {
      revokePreviewUrl(previewObjectUrl);
      setSlotError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to upload photo right now. Please try again.'
      );
    } finally {
      setLoadingSlotKey(null);
    }
  };

  const handleRemovePhoto = (slotLabel: string) => {
    const existing = findPhotoForSlot(slotLabel);
    if (existing?.previewObjectUrl) {
      revokePreviewUrl(existing.previewObjectUrl);
    }
    onChange({
      ...value,
      photos: value.photos.filter(
        (p) => p.slotLabel.toLowerCase() !== slotLabel.toLowerCase()
      )
    });
  };

  const handleSelectNo = () => {
    for (const item of value.photos) {
      revokePreviewUrl(item.previewObjectUrl);
    }
    onChange({
      ...value,
      wantsPhotoAnnexure: 'no',
      photos: [],
      confirmExactDeclaration: false,
      confirmGenuineCurrentSession: false,
      confirmAuditMetadataLog: false
    });
  };

  const handleAddCustomSlot = () => {
    const cleaned = customSlotName.trim();
    if (!cleaned) return;
    const exists = allSlots.some((s) => s.label.toLowerCase() === cleaned.toLowerCase());
    if (exists) {
      setSlotError(`"${cleaned}" photo slot already exists.`);
      return;
    }
    setSlotError(null);
    onChange({
      ...value,
      customSlots: [
        ...value.customSlots,
        { id: `cslot_${Date.now()}`, label: cleaned }
      ]
    });
    setCustomSlotName('');
  };

  const handleRemoveCustomSlot = (customId: string, label: string) => {
    const existing = findPhotoForSlot(label);
    if (existing?.previewObjectUrl) {
      revokePreviewUrl(existing.previewObjectUrl);
    }
    onChange({
      ...value,
      customSlots: value.customSlots.filter((c) => c.id !== customId),
      photos: value.photos.filter((p) => p.slotLabel.toLowerCase() !== label.toLowerCase())
    });
  };

  const maxSizeLabel = formatMaxSizeMb(maxPhotoBytes);

  return (
    <div className="space-y-3.5">
      {/* First: Explicit Yes / No Confirmation */}
      <div className="space-y-2">
        <span className="block text-xs sm:text-sm font-extrabold text-slate-900">
          Device Photo Annexure{' '}
          <span className="text-red-500 font-bold">*</span>
        </span>
        <p className="text-xs text-slate-600 leading-relaxed">
          Do you want to attach photos of your selected device
          {gadgetCategory ? ` (${gadgetCategory})` : ''} as an optional Annexure?
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className={optionCardClass(value.wantsPhotoAnnexure === 'yes', '', true)}>
            <input
              type="radio"
              name="usedElectronicsPhotoAnnexureChoice"
              checked={value.wantsPhotoAnnexure === 'yes'}
              onChange={() =>
                onChange({
                  ...value,
                  wantsPhotoAnnexure: 'yes'
                })
              }
              className="sr-only"
            />
            <CircleIndicator checked={value.wantsPhotoAnnexure === 'yes'} className="mt-0.5" />
            <span className="leading-snug">Yes, I want to add device photos (Optional slots)</span>
          </label>

          <label className={optionCardClass(value.wantsPhotoAnnexure === 'no', '', true)}>
            <input
              type="radio"
              name="usedElectronicsPhotoAnnexureChoice"
              checked={value.wantsPhotoAnnexure === 'no'}
              onChange={handleSelectNo}
              className="sr-only"
            />
            <CircleIndicator checked={value.wantsPhotoAnnexure === 'no'} className="mt-0.5" />
            <span className="leading-snug">No, skip device photos</span>
          </label>
        </div>
      </div>

      {/* Upload Section Opens Only When Yes Is Selected */}
      {value.wantsPhotoAnnexure === 'yes' && (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 animate-fadeIn">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                  {gadgetCategory ? `${gadgetCategory} Photos` : 'Device Photos'} (Every Photo Optional)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Upload only the photos you want — JPEG, PNG, or WebP only (Max {maxSizeLabel} per photo). Photos are transferred securely via signed upload and not stored on this website.
                </p>
              </div>
            </div>
            {value.photos.length > 0 && (
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                {value.photos.length} attached
              </span>
            )}
          </div>

          {slotError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {slotError}
            </div>
          )}

          {/* Adaptive Optional Photo Slots Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {allSlots.map((slot) => {
              const attached = findPhotoForSlot(slot.label);
              const isLoading = loadingSlotKey === slot.key;

              return (
                <div
                  key={slot.key}
                  className={`p-3 rounded-xl border transition-all flex flex-col gap-2.5 ${
                    attached
                      ? 'bg-emerald-50/50 border-emerald-300'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-xs font-bold text-slate-900 truncate">
                        {slot.label}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                        Optional
                      </span>
                    </div>
                    {slot.isCustom &&
                      'customId' in slot &&
                      typeof slot.customId === 'string' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomSlot(String(slot.customId), slot.label)}
                          aria-label={`Delete ${slot.label} slot`}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                  </div>

                  {attached && (
                    <div className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-emerald-200">
                      {attached.previewObjectUrl ? (
                        <img
                          src={attached.previewObjectUrl}
                          alt={slot.label}
                          className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <span className="w-11 h-11 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                          <FileCheck2 className="w-5 h-5" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold text-slate-800 truncate">
                          {attached.fileName}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {Math.max(1, Math.round(attached.sizeBytes / 1024))} KB
                          {attached.publicId ? ` · Ref: ${attached.publicId.slice(0, 14)}` : ''}
                        </p>
                        {attached.sha256 && (
                          <p className="text-[10px] text-slate-400 truncate">
                            SHA: {attached.sha256.slice(0, 10)}…
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-auto">
                    <InAppMediaUploadButton
                      title={`Upload ${slot.label}`}
                      strictImageTypes={true}
                      helperText={`Choose Camera, Photos, or Files — JPEG, PNG, WebP only (Max ${maxSizeLabel}).`}
                      disabled={isLoading}
                      onFileSelected={(file) =>
                        handleFileForSlot(slot.label, slot.isCustom, slot.key, file)
                      }
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        attached
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      } ${isLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                      {attached ? (
                        <ImageIcon className="w-3.5 h-3.5" />
                      ) : (
                        <UploadCloud className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isLoading ? 'Uploading...' : attached ? 'Replace Photo' : 'Add Photo'}
                      </span>
                    </InAppMediaUploadButton>
                    {attached && (
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(slot.label)}
                        className="px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-600 hover:text-rose-600 text-xs font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Custom Named Photo Slot */}
          <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
            <label className="block text-[11px] font-bold text-slate-700">
              Add Another Photo (Write its name)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customSlotName}
                onChange={(e) => setCustomSlotName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSlot();
                  }
                }}
                placeholder="e.g., Original Bill, Charger, Scratch Close-up, RAM Stick"
                className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={handleAddCustomSlot}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Hindi Annexure Confirmation Declaration & Security Checkboxes (shown when >= 1 photo attached) */}
          {value.photos.length > 0 && (
            <div className="pt-3 border-t border-slate-300/80 space-y-2.5 animate-fadeIn">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                  Annexure Photo Verification &amp; Audit Consent{' '}
                  <span className="text-red-500 font-bold">*</span>
                </span>
              </div>

              <label className={optionCardClass(value.confirmExactDeclaration, 'bg-amber-50/60', true)}>
                <input
                  type="checkbox"
                  checked={value.confirmExactDeclaration}
                  onChange={(e) =>
                    onChange({ ...value, confirmExactDeclaration: e.target.checked })
                  }
                  className="sr-only"
                />
                <CircleIndicator checked={value.confirmExactDeclaration} className="mt-0.5" />
                <span className="leading-relaxed font-semibold text-slate-900">
                  “{hindiDeclaration}”
                </span>
              </label>

              <label className={optionCardClass(value.confirmGenuineCurrentSession, '', true)}>
                <input
                  type="checkbox"
                  checked={value.confirmGenuineCurrentSession}
                  onChange={(e) =>
                    onChange({ ...value, confirmGenuineCurrentSession: e.target.checked })
                  }
                  className="sr-only"
                />
                <CircleIndicator checked={value.confirmGenuineCurrentSession} className="mt-0.5" />
                <span className="leading-relaxed">
                  {ANNEXURE_EXTRA_CHECKBOXES.genuineSession}
                </span>
              </label>

              <label className={optionCardClass(value.confirmAuditMetadataLog, '', true)}>
                <input
                  type="checkbox"
                  checked={value.confirmAuditMetadataLog}
                  onChange={(e) =>
                    onChange({ ...value, confirmAuditMetadataLog: e.target.checked })
                  }
                  className="sr-only"
                />
                <CircleIndicator checked={value.confirmAuditMetadataLog} className="mt-0.5" />
                <span className="leading-relaxed">
                  {ANNEXURE_EXTRA_CHECKBOXES.auditConsent}
                </span>
              </label>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
