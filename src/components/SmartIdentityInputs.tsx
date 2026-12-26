import React from 'react';

/**
 * Normalizes and enforces the official Indian PAN card format: AAAAA9999A
 * (5 uppercase letters -> 4 digits -> 1 uppercase letter).
 * Automatically strips invalid characters at each position and reorganizes pasted values.
 */
export function formatPanValue(raw: string): string {
  const clean = (raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const result: string[] = [];

  for (let i = 0; i < clean.length && result.length < 10; i++) {
    const ch = clean[i];
    const pos = result.length;
    if (pos < 5) {
      if (/[A-Z]/.test(ch)) result.push(ch);
    } else if (pos < 9) {
      if (/[0-9]/.test(ch)) result.push(ch);
    } else {
      if (/[A-Z]/.test(ch)) result.push(ch);
    }
  }

  return result.join('');
}

/**
 * Dynamically determines mobile keyboard mode for Indian PAN input:
 * - Positions 0..4 (first 5 letters): 'text'
 * - Positions 5..8 (middle 4 digits): 'numeric'
 * - Position 9 (last letter): 'text'
 */
export function getPanInputMode(value: string): 'text' | 'numeric' {
  const len = (value || '').length;
  return len >= 5 && len <= 8 ? 'numeric' : 'text';
}

export function isValidPanFormat(value: string): boolean {
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test((value || '').trim().toUpperCase());
}

export function normalizeAadhaarLast4(raw: string): string {
  return (raw || '').replace(/\D/g, '').slice(0, 4);
}

export function formatMaskedAadhaar(last4: string): string {
  const clean = normalizeAadhaarLast4(last4);
  return clean ? `XXXX XXXX - ${clean}` : '';
}

export interface SmartPanInputProps {
  value: string;
  onValueChange: (formatted: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
  ariaLabel?: string;
  showHint?: boolean;
  validationKey?: string;
}

/**
 * Reusable Indian PAN Card input with:
 * - Automatic keyboard mode switching (Letters -> Numbers -> Letter)
 * - Automatic uppercase & strict AAAAA9999A reorganization
 * - Compact inline format hint showing active input phase
 */
export const SmartPanInput: React.FC<SmartPanInputProps> = ({
  value,
  onValueChange,
  placeholder = 'ABCDE1234F',
  required = false,
  disabled = false,
  id,
  name,
  className = 'w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600',
  ariaLabel = 'PAN Card Number',
  validationKey
}) => {
  const cleanVal = formatPanValue(value);
  const inputMode = getPanInputMode(cleanVal);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = formatPanValue(e.target.value);
    onValueChange(next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const input = e.currentTarget;
    const hasSelection = (input.selectionStart ?? 0) !== (input.selectionEnd ?? 0);
    if (!hasSelection && cleanVal.length >= 10) {
      e.preventDefault();
      return;
    }
    const targetPos = input.selectionStart ?? cleanVal.length;
    if (!hasSelection) {
      if (targetPos < 5 || targetPos === 9) {
        if (!/[a-zA-Z]/.test(e.key)) {
          e.preventDefault();
        }
      } else if (targetPos >= 5 && targetPos <= 8) {
        if (!/[0-9]/.test(e.key)) {
          e.preventDefault();
        }
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text');
    const next = formatPanValue(pasted);
    onValueChange(next);
  };

  return (
    <div className="w-full" data-validation-key={validationKey}>
      <input
        id={id}
        name={name}
        type="text"
        inputMode={inputMode}
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        maxLength={10}
        required={required}
        disabled={disabled}
        value={cleanVal}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        placeholder={placeholder}
        aria-label={ariaLabel}
        data-pan-input="true"
        className={className}
      />
    </div>
  );
};

export interface MaskedAadhaarLast4InputProps {
  value: string;
  onValueChange: (last4: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  accentColor?: 'green' | 'blue';
  ariaLabel?: string;
  validationKey?: string;
}

/**
 * Reusable Masked Aadhaar Card input showing: XXXX  XXXX  -  [4 digits]
 * Always opens numeric keypad and accepts only the last 4 digits.
 */
export const MaskedAadhaarLast4Input: React.FC<MaskedAadhaarLast4InputProps> = ({
  value,
  onValueChange,
  placeholder = '1234',
  required = false,
  disabled = false,
  accentColor = 'green',
  ariaLabel = 'Last 4 digits of Aadhaar card',
  validationKey
}) => {
  const cleanVal = normalizeAadhaarLast4(value);
  const borderClass =
    accentColor === 'blue'
      ? 'border-blue-600 focus:ring-blue-600/30'
      : 'border-[#15803d] focus:ring-[#15803d]/40';

  return (
    <div
      className="flex items-center gap-2 sm:gap-2.5 flex-wrap"
      data-validation-key={validationKey}
    >
      <span
        aria-hidden="true"
        className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-300 text-sm sm:text-base font-black tracking-[0.22em] text-slate-500 select-none font-mono"
      >
        XXXX
      </span>
      <span
        aria-hidden="true"
        className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-300 text-sm sm:text-base font-black tracking-[0.22em] text-slate-500 select-none font-mono"
      >
        XXXX
      </span>
      <span aria-hidden="true" className="text-base font-black text-slate-500">
        -
      </span>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={4}
        required={required}
        disabled={disabled}
        value={cleanVal}
        onChange={(e) => onValueChange(normalizeAadhaarLast4(e.target.value))}
        placeholder={placeholder}
        aria-label={ariaLabel}
        data-masked-aadhaar="true"
        className={`w-28 sm:w-32 px-3 py-2 rounded-xl bg-white border-2 text-sm sm:text-base font-black tracking-[0.22em] text-slate-900 text-center font-mono focus:outline-none focus:ring-2 ${borderClass}`}
      />
    </div>
  );
};
