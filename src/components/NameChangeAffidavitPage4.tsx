import React from 'react';
import { TopicHeader } from './TopicHeader';
import { WhiteSelect } from './WhiteSelect';
import { AutoExpandTextarea } from './AutoExpandTextarea';
import { INDIAN_28_STATES, INDIAN_8_UTS } from './AddressFieldGroup';
import {
  CircleIndicator,
  optionCardClass,
  TOPIC_DIVIDER_CLASS,
  SUBQUESTION_DIVIDER_CLASS
} from './OptionControl';
import { useExampleDetails } from '../hooks/useExampleDetails';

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

export interface NameChangeDetails {
  newFirstName: string;
  newMiddleName: string;
  newLastName: string;
  reasonForChange: '' | (typeof NAME_CHANGE_REASON_OPTIONS)[number];
  reasonOtherDetail: string;
  existingIdTypeAndNumber: string;
  whereNameWillBeUpdated: string;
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
  existingIdTypeAndNumber: '',
  whereNameWillBeUpdated: '',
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

export function validateNameChangePage4(details: NameChangeDetails): string | null {
  if (!details.newFirstName.trim()) {
    return 'Please enter First Name under New Name Being Adopted.';
  }
  if (!details.reasonForChange) {
    return 'Please select a Reason for Name Change.';
  }
  if (!details.existingIdTypeAndNumber.trim()) {
    return 'Please enter ID / Document Type and Number under Existing ID and Record Details.';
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
  onVerificationStateManualEdit?: () => void;
  onVerificationCityManualEdit?: () => void;
}

export const NameChangeAffidavitPage4: React.FC<NameChangeAffidavitPage4Props> = ({
  value,
  onChange,
  onVerificationStateManualEdit,
  onVerificationCityManualEdit
}) => {
  const { getPlaceholder } = useExampleDetails();

  const update = <K extends keyof NameChangeDetails>(
    key: K,
    val: NameChangeDetails[K]
  ) => {
    onChange({ ...value, [key]: val });
  };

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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              ID / Document Type and Number <span className="text-red-500 font-bold">*</span>
            </label>
            <input
              type="text"
              value={value.existingIdTypeAndNumber}
              onChange={(e) => update('existingIdTypeAndNumber', e.target.value)}
              placeholder={getPlaceholder('e.g. Passport No. Z1234567 / Voter ID / Birth Certificate')}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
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
      </div>

      {/* 4. Purpose of Affidavit */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-2.5`}>
        <TopicHeader
          number={4}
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

      {/* 5. Newspaper or Official Notice (Placed ABOVE the 4 mandatory checkboxes) */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-2.5`}>
        <TopicHeader
          number={5}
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
          <div className={`${SUBQUESTION_DIVIDER_CLASS} pt-3 animate-fadeIn`}>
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

      {/* 6. 4 Direct-Text Declaration Checkboxes */}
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

      {/* 7. Verification Place (Placed BELOW the 4 checkboxes) */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-3`}>
        <TopicHeader
          number={6}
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
