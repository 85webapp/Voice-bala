import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { CircleIndicator, optionCardClass } from './OptionControl';
import {
  ConsentContextMetadata,
  ConsentProofPayload,
  buildConsentProof,
  fetchConsentNoticeConfig,
  getDefaultNoticeVersion
} from '../services/encryptionService';

import {
  DEFAULT_FINAL_LEGAL_DECLARATIONS,
  FINAL_LEGAL_DECLARATION_CHECKBOXES,
  IMPORTANT_LEGAL_NOTICE_INTRO,
  IMPORTANT_LEGAL_NOTICE_POINTS,
  IMPORTANT_LEGAL_NOTICE_TITLE
} from '../data/legalConsentTexts';

export { DEFAULT_FINAL_LEGAL_DECLARATIONS, FINAL_LEGAL_DECLARATION_CHECKBOXES };

interface FinalLegalDeclarationSectionProps {
  declarations?: boolean[];
  onChange?: (next: boolean[]) => void;
  noticeVersion?: string;
  context?: ConsentContextMetadata;
  errorMessage?: string | null;
  showSubmitButton?: boolean;
  onSubmitPayload?: (payload: ConsentProofPayload) => void | Promise<void>;
}

export const FinalLegalDeclarationSection: React.FC<FinalLegalDeclarationSectionProps> = ({
  declarations: controlledDeclarations,
  onChange: controlledOnChange,
  noticeVersion: propNoticeVersion,
  context,
  errorMessage: externalError,
  showSubmitButton = false,
  onSubmitPayload
}) => {
  const [internalDeclarations, setInternalDeclarations] = useState<boolean[]>(() => [
    ...DEFAULT_FINAL_LEGAL_DECLARATIONS
  ]);
  const [resolvedNoticeVersion, setResolvedNoticeVersion] = useState<string>(
    propNoticeVersion || getDefaultNoticeVersion()
  );
  const [isStandaloneSubmitting, setIsStandaloneSubmitting] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    if (propNoticeVersion) {
      setResolvedNoticeVersion(propNoticeVersion);
      return;
    }
    fetchConsentNoticeConfig().then((cfg) => {
      if (mounted && cfg?.noticeVersion) {
        setResolvedNoticeVersion(cfg.noticeVersion);
      }
    });
    return () => {
      mounted = false;
    };
  }, [propNoticeVersion]);

  const activeDeclarations = controlledDeclarations ?? internalDeclarations;
  const setActiveDeclarations = controlledOnChange ?? setInternalDeclarations;
  const allChecked = FINAL_LEGAL_DECLARATION_CHECKBOXES.every((_, idx) =>
    Boolean(activeDeclarations[idx])
  );

  const handleToggleOne = (idx: number, checked: boolean) => {
    setInternalError(null);
    const next = FINAL_LEGAL_DECLARATION_CHECKBOXES.map((_, i) =>
      i === idx ? checked : Boolean(activeDeclarations[i])
    );
    setActiveDeclarations(next);
  };

  const handleStandaloneSubmit = async () => {
    if (!allChecked || isStandaloneSubmitting) return;
    setInternalError(null);
    setIsStandaloneSubmitting(true);
    try {
      const cfg = await fetchConsentNoticeConfig();
      const consentProof = buildConsentProof(
        activeDeclarations,
        cfg.noticeVersion || resolvedNoticeVersion,
        context,
        {
          serverTimestampUTC: cfg.serverTimestampUTC,
          serverTimestampIST: cfg.serverTimestampIST,
          ipAddress: cfg.ipAddress
        }
      );
      if (onSubmitPayload) {
        await onSubmitPayload(consentProof);
      }
    } catch {
      setInternalError('Submission failed. Please try again.');
    } finally {
      setIsStandaloneSubmitting(false);
    }
  };

  const displayError = externalError || internalError;

  const checkbox1 = FINAL_LEGAL_DECLARATION_CHECKBOXES[0];
  const standaloneCheckboxes = FINAL_LEGAL_DECLARATION_CHECKBOXES.slice(1);

  return (
    <section
      aria-labelledby="final-legal-declaration-heading"
      className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-2.5"
    >
      {/* Header Title + Dynamic NOTICE_VERSION Badge */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="w-4 h-4 text-[#15803d] shrink-0" />
          <h3
            id="final-legal-declaration-heading"
            className="text-xs sm:text-sm font-bold text-slate-900"
          >
            Final Legal Declaration &amp; Platform Disclaimer{' '}
            <span className="text-red-500">*</span>
          </h3>
        </div>
        <span className="text-[10px] font-mono font-semibold text-slate-500 shrink-0">
          {resolvedNoticeVersion}
        </span>
      </div>

      {/* Section 1: Fixed-Height Scrollable Box (160px) + Checkbox #1 (Required) */}
      <div className="space-y-2">
        <div
          tabIndex={0}
          aria-label="Important Legal Notice and User Indemnity"
          style={{ height: '160px' }}
          className="overflow-y-auto overscroll-contain border border-slate-300 bg-slate-50 rounded-lg p-3 text-[11px] leading-relaxed text-slate-700 space-y-1.5 focus:outline-none focus:ring-2 focus:ring-[#15803d]"
        >
          <p className="font-bold text-slate-900 uppercase tracking-wide">
            {IMPORTANT_LEGAL_NOTICE_TITLE}
          </p>
          <p>{IMPORTANT_LEGAL_NOTICE_INTRO}</p>
          {IMPORTANT_LEGAL_NOTICE_POINTS.map((point) => (
            <p key={point.heading}>
              <strong>{point.heading}</strong> {point.body}
            </p>
          ))}
        </div>

        {/* Checkbox #1 immediately below the scrollable box */}
        <label className={optionCardClass(Boolean(activeDeclarations[0]), 'py-2 px-3 text-[11px] sm:text-xs', true, 'green')}>
          <input
            type="checkbox"
            name={checkbox1.key}
            required
            checked={Boolean(activeDeclarations[0])}
            onChange={(e) => handleToggleOne(0, e.target.checked)}
            className="sr-only"
          />
          <CircleIndicator checked={Boolean(activeDeclarations[0])} accent="green" className="mt-0.5" />
          <span className="leading-snug text-slate-800">{checkbox1.body}</span>
        </label>
      </div>

      {/* Section 2: 4 Standalone Required Checkboxes (#2 to #5) */}
      <div className="space-y-1.5">
        {standaloneCheckboxes.map((item, idx) => {
          const checkIdx = idx + 1;
          const isChecked = Boolean(activeDeclarations[checkIdx]);
          return (
            <label
              key={item.id}
              className={optionCardClass(isChecked, 'py-2 px-3 text-[11px] sm:text-xs', true, 'green')}
            >
              <input
                type="checkbox"
                name={item.key}
                required
                checked={isChecked}
                onChange={(e) => handleToggleOne(checkIdx, e.target.checked)}
                className="sr-only"
              />
              <CircleIndicator checked={isChecked} accent="green" className="mt-0.5" />
              <span className="leading-snug text-slate-800">
                {item.title && <strong className="text-slate-900">{item.title} </strong>}
                {item.body}
              </span>
            </label>
          );
        })}
      </div>

      {/* Inline Error Banner when validation or submission fails */}
      {displayError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{displayError}</span>
        </div>
      )}

      {/* Optional Standalone Action Button */}
      {showSubmitButton && (
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            disabled={!allChecked || isStandaloneSubmitting}
            onClick={handleStandaloneSubmit}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] active:bg-[#14532d] text-white font-bold text-xs sm:text-sm shadow-md disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer transition-all"
          >
            {isStandaloneSubmitting ? (
              <span>Submitting...</span>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>I Agree &amp; Submit</span>
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
};
