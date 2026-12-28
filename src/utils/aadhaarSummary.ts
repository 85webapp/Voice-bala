import { AnnotatedField, fieldEntry } from '../services/encryptionService';
import { formatMaskedAadhaar, normalizeAadhaarLast4 } from '../components/SmartIdentityInputs';

export function cleanAadhaar4(raw: string | undefined | null): string {
  return normalizeAadhaarLast4(raw || '');
}

/**
 * Witness Aadhaar last-4 is strictly OPTIONAL.
 * Returns a validation error only when the user typed 1-3 digits (incomplete entry).
 */
export function validateOptionalWitnessAadhaar(
  raw: string | undefined | null,
  witnessLabel: string
): string | null {
  const digits = cleanAadhaar4(raw);
  if (digits.length > 0 && digits.length !== 4) {
    return `Please enter all last 4 digits of Aadhaar card for ${witnessLabel}, or leave it blank (optional).`;
  }
  return null;
}

function buildRoleAadhaarLabel(role: string, name?: string): string {
  const trimmedName = (name || '').trim();
  return trimmedName
    ? `${role} Aadhaar (Last 4 Digits) — ${trimmedName}`
    : `${role} Aadhaar (Last 4 Digits)`;
}

export interface BuildLabeledAadhaarFieldsInput {
  isSelfSign: boolean;
  withWitnessSign: boolean;
  isBilateral: boolean;
  firstPartyName?: string;
  firstPartyLast4?: string;
  midFormFirstPartyLast4?: string;
  secondPartyName?: string;
  secondPartyLast4?: string;
  witness1Name?: string;
  witness1Last4?: string;
  witness2Name?: string;
  witness2Last4?: string;
}

export interface LabeledAadhaarSummary {
  hasAnyAadhaar: boolean;
  fields: AnnotatedField[];
}

/**
 * Builds deduplicated, explicitly role-and-name-labeled Aadhaar Last-4 fields
 * for the encrypted checkout summary payload.
 *
 * - On `online_esign` / `online_plus_physical`: never adds checkout party or witness Aadhaar fields
 *   (only preserves `hasAnyAadhaar = true` if a mid-form document proof already collected Aadhaar).
 * - On `self_sign`:
 *   - Always includes First Party Aadhaar (Last 4 Digits) — <Name> (reusing mid-form value to avoid duplicates).
 *   - On bilateral documents, includes Second Party Aadhaar (Last 4 Digits) — <Name>.
 *   - When witnesses are included, adds optional Witness 1 / Witness 2 Aadhaar entries.
 */
export function buildLabeledAadhaarFields({
  isSelfSign,
  withWitnessSign,
  isBilateral,
  firstPartyName,
  firstPartyLast4,
  midFormFirstPartyLast4,
  secondPartyName,
  secondPartyLast4,
  witness1Name,
  witness1Last4,
  witness2Name,
  witness2Last4
}: BuildLabeledAadhaarFieldsInput): LabeledAadhaarSummary {
  const midFirst4 = cleanAadhaar4(midFormFirstPartyLast4);
  const first4 = cleanAadhaar4(firstPartyLast4) || midFirst4;
  const second4 = cleanAadhaar4(secondPartyLast4);
  const w1_4 = cleanAadhaar4(witness1Last4);
  const w2_4 = cleanAadhaar4(witness2Last4);

  if (!isSelfSign) {
    return {
      hasAnyAadhaar: midFirst4.length === 4,
      fields: []
    };
  }

  const fields: AnnotatedField[] = [];
  let hasAnyAadhaar = midFirst4.length === 4;

  // First Party (deduplicated: prefers explicit checkout value, otherwise reuses mid-form value)
  if (first4.length === 4) {
    hasAnyAadhaar = true;
    fields.push(
      fieldEntry(
        buildRoleAadhaarLabel('First Party', firstPartyName),
        formatMaskedAadhaar(first4),
        false
      )
    );
  }

  // Second Party (bilateral documents only)
  if (isBilateral && second4.length === 4) {
    hasAnyAadhaar = true;
    fields.push(
      fieldEntry(
        buildRoleAadhaarLabel('Second Party', secondPartyName),
        formatMaskedAadhaar(second4),
        false
      )
    );
  }

  // Optional Witness Aadhaar last-4 (only when Self-Sign + Witnesses enabled)
  if (withWitnessSign) {
    if (w1_4.length === 4) hasAnyAadhaar = true;
    fields.push(
      fieldEntry(
        buildRoleAadhaarLabel('Witness 1', witness1Name),
        w1_4.length === 4 ? formatMaskedAadhaar(w1_4) : '',
        true
      )
    );

    if (w2_4.length === 4) hasAnyAadhaar = true;
    fields.push(
      fieldEntry(
        buildRoleAadhaarLabel('Witness 2', witness2Name),
        w2_4.length === 4 ? formatMaskedAadhaar(w2_4) : '',
        true
      )
    );
  }

  return { hasAnyAadhaar, fields };
}
