import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  FileText,
  Building2,
  User,
  ShieldCheck,
  Truck,
  Download,
  Plus,
  Trash2,
  Clock,
  Sparkles,
  HelpCircle,
  ChevronRight,
  Layers
} from 'lucide-react';
import { LegalDocument, OrderItem } from '../types';
import { STATE_CATEGORIES, getSafeStampDuty, isUnilateralDocument } from '../data/stampDutyMatrix';
import { getDocumentConfig, CustomKeyValueTerm } from '../data/documentFormConfigs';
import { INITIAL_FRONT_DOCUMENTS } from '../data/documentsData';
import { getDocumentIdRule } from '../data/documentIdRequirements';
import { DateOfBirthPicker, parseDobOrAgeYears } from './DateOfBirthPicker';
import { useExampleDetails } from '../hooks/useExampleDetails';
import { AddressData, AddressFieldGroup } from './AddressFieldGroup';
import { WitnessDetailsCard } from './WitnessDetailsCard';
import { CircleIndicator, optionCardClass, TOPIC_DIVIDER_CLASS } from './OptionControl';
import {
  CheckoutPlanId,
  calculateDocumentPricing,
  getPlanDisplayLabel,
  getPlanOrderDeliveryType
} from '../data/pricingConfig';
import {
  CHECKOUT_PAGE_SPLIT_CLASS,
  CheckoutPlansSection,
  CheckoutBillBreakdown
} from './CheckoutPlansSection';
import { UpJurisdictionExecutionSection } from './UpJurisdictionExecutionSection';
import { LuckyDiscountPercent } from './TryYourLuckModal';
import {
  encryptFormDataAndSign,
  submitOrderInBackground,
  getInstantCandidateOrderId,
  getCachedConsentNoticeConfig,
  prefetchWizardNetworking,
  buildSubmissionOverview,
  fieldEntry,
  checkboxEntry,
  buildAddressAnnotatedFields,
  fetchConsentNoticeVersion,
  getDefaultNoticeVersion,
  buildConsentProof
} from '../services/encryptionService';
import {
  cleanAadhaar4,
  validateOptionalWitnessAadhaar,
  buildLabeledAadhaarFields
} from '../utils/aadhaarSummary';
import { showToast } from '../services/toastService';
import { AnimatedConfirmationBadge } from './AnimatedConfirmationBadge';
import { OrderSubmissionCelebrationOverlay } from './OrderSubmissionCelebrationOverlay';
import {
  FinalLegalDeclarationSection,
  DEFAULT_FINAL_LEGAL_DECLARATIONS
} from './FinalLegalDeclarationSection';
import { playServiceVoice, stopServiceVoice } from '../services/googleVoiceGuidance';
import { VoiceGuidanceButton } from './VoiceGuidanceButton';
import { FormRequestTabBar, HorizontalSwipeContainer, WizardModeTab } from './FormRequestTabBar';
import { QuickCallbackRequestPanel } from './QuickCallbackRequestPanel';
import { useBackDepth, useBackStep } from '../utils/backNavigation';
import {
  CreatorSponsorshipPage4,
  CreatorSponsorshipDetails,
  DEFAULT_CREATOR_SPONSORSHIP_DETAILS,
  validateCreatorSponsorshipPage4
} from './CreatorSponsorshipPage4';
import { WhiteSelect } from './WhiteSelect';
import {
  CompanyEntityFields,
  CompanyEntityDetails,
  DEFAULT_COMPANY_ENTITY_DETAILS,
  validateCompanyEntityFields,
  getCompanyRegFieldMeta,
  getCompanyFieldLabels,
  isGstinRequiredForSubType,
  isAuthDateRequired,
  ENTITY_AUTH_CONFIRM_LABEL
} from './CompanyEntityFields';
import {
  ContentRightsPage4,
  ContentRightsDetails,
  DEFAULT_CONTENT_RIGHTS_DETAILS,
  validateContentRightsPage4
} from './ContentRightsPage4';
import {
  AgreementValiditySection,
  AgreementValidityValue,
  DEFAULT_AGREEMENT_VALIDITY,
  formatAgreementValidity,
  isAgreementValidityValid
} from './AgreementValiditySection';
import {
  CopyrightTransferPage4,
  CopyrightTransferDetails,
  DEFAULT_COPYRIGHT_TRANSFER_DETAILS,
  validateCopyrightTransferPage4
} from './CopyrightTransferPage4';
import {
  FreelancerServicePage4,
  FreelancerOwnRulesSection,
  FreelancerServiceDetails,
  DEFAULT_FREELANCER_SERVICE_DETAILS,
  validateFreelancerServicePage4,
  getEffectiveOwnRules
} from './FreelancerServicePage4';
import {
  NdaPage4,
  NdaOwnRulesSection,
  NdaDetails,
  DEFAULT_NDA_DETAILS,
  validateNdaPage4,
  getEffectiveNdaOwnRules,
  formatNdaSecretDuration
} from './NdaPage4';
import {
  VideoAudioReleasePage4,
  VideoAudioOwnRulesSection,
  VideoAudioReleaseDetails,
  DEFAULT_VIDEO_AUDIO_DETAILS,
  validateVideoAudioReleasePage4,
  getEffectiveVideoAudioOwnRules,
  formatVideoAudioDuration
} from './VideoAudioReleasePage4';
import {
  ProprietorshipDeedPage4,
  ProprietorshipSoleOwnershipSection,
  ProprietorshipDeedDetails,
  DEFAULT_PROPRIETORSHIP_DEED_DETAILS,
  validateProprietorshipDeedPage4,
  formatProprietorshipCancelNotice,
  formatProprietorshipFinancialSummary,
  PROPRIETORSHIP_TRUTH_CONFIRM_LABEL,
  PROPRIETORSHIP_RESPONSIBILITY_LABEL,
  PROPRIETORSHIP_SOLE_OWNERSHIP_LABEL
} from './ProprietorshipDeedPage4';
import {
  FounderAgreementPage4,
  FounderAgreementDetails,
  DEFAULT_FOUNDER_AGREEMENT_DETAILS,
  validateFounderAgreementPage4,
  formatFounderSplitSummary,
  formatFounderWorkCategory,
  formatFounderSellingTerritory,
  formatFounderMoneyTreatment,
  formatFounderExitRuleSummary,
  getFounderBusinessTypeMetadata,
  FOUNDER_CONFIDENTIALITY_KEEP_PRIVATE_LABEL,
  FOUNDER_CONFIDENTIALITY_NO_MISUSE_LABEL
} from './FounderAgreementPage4';
import {
  EquipmentLeasePage4,
  EquipmentLeaseOwnRulesSection,
  EquipmentLeaseDetails,
  DEFAULT_EQUIPMENT_LEASE_DETAILS,
  validateEquipmentLeasePage4,
  getEffectiveEquipmentLeaseOwnRules
} from './EquipmentLeasePage4';
import { AutoExpandTextarea } from './AutoExpandTextarea';
import { SignatoryAuthoritySection, getSignatoryAuthorityCopy } from './SignatoryAuthoritySection';
import { OptionalWord, TopicHeader } from './TopicHeader';
import {
  NameChangeAffidavitPage4,
  NameChangeDetails,
  DEFAULT_NAME_CHANGE_DETAILS,
  validateNameChangePage4,
  formatAdoptedFullName,
  formatWrongFullName,
  formatDocumentEntryValue,
  formatDocumentsToCorrectSummary,
  CUSTOM_DOCUMENT_OPTION,
  NAME_CHANGE_DECLARATION_POINTS
} from './NameChangeAffidavitPage4';
import { FieldAudioSpeakerButton } from './FieldAudioSpeakerButton';
import {
  NameChangeMinorGuardianPage,
  MinorGuardianDetails,
  DEFAULT_MINOR_GUARDIAN_DETAILS,
  validateMinorGuardianPage,
  MINOR_GUARDIAN_DECLARE_TEXT
} from './NameChangeMinorGuardianPage';
import {
  AddressProofAffidavitPage4,
  AddressProofDetails,
  DEFAULT_ADDRESS_PROOF_DETAILS,
  validateAddressProofPage4,
  ADDRESS_PROOF_DECLARATION_POINTS
} from './AddressProofAffidavitPage4';
import {
  DobCorrectionAffidavitPage4,
  DobCorrectionDetails,
  DEFAULT_DOB_CORRECTION_DETAILS,
  validateDobCorrectionPage4,
  DOB_CORRECTION_DECLARATION_POINTS
} from './DobCorrectionAffidavitPage4';
import {
  LossOfDocumentAffidavitPage4,
  LossOfDocumentDetails,
  DEFAULT_LOSS_OF_DOCUMENT_DETAILS,
  validateLossOfDocumentPage4,
  LOSS_POLICE_REPORT_OPTIONS,
  LOSS_DECLARATION_POINTS,
  getResolvedLostDocName,
  getFormattedLostDocNumber
} from './LossOfDocumentAffidavitPage4';
import { SmartPanInput, formatPanValue } from './SmartIdentityInputs';
import { clearValidationHighlights } from '../utils/validationHighlight';
import {
  AntiRaggingRolePage,
  AntiRaggingRoleDetails,
  DEFAULT_ANTI_RAGGING_ROLE_DETAILS,
  validateAntiRaggingRolePage,
  ANTI_RAGGING_MINOR_DECLARE_TEXT
} from './AntiRaggingRolePage';
import {
  AntiRaggingAffidavitPage4,
  AntiRaggingAffidavitDetails,
  DEFAULT_ANTI_RAGGING_DETAILS,
  validateAntiRaggingPage4,
  ANTI_RAGGING_STAY_OPTIONS,
  ANTI_RAGGING_PAST_CONDUCT_OPTIONS,
  ANTI_RAGGING_DECLARATION_POINTS
} from './AntiRaggingAffidavitPage4';
import {
  GapYearAffidavitPage4,
  GapYearAffidavitDetails,
  DEFAULT_GAP_YEAR_DETAILS,
  validateGapYearPage4,
  GAP_YEAR_REASON_OPTIONS,
  GAP_YEAR_PAST_CASE_OPTIONS,
  GAP_YEAR_DECLARATION_POINTS
} from './GapYearAffidavitPage4';
import {
  IncomeAffidavitPage4,
  IncomeAffidavitDetails,
  DEFAULT_INCOME_AFFIDAVIT_DETAILS,
  validateIncomeAffidavitPage4,
  formatIncomePeriodSummary,
  formatIncomeBasisSummary,
  INCOME_TAX_STATUS_OPTIONS,
  INCOME_FAMILY_MODE_OPTIONS,
  INCOME_DISPUTE_OPTIONS,
  INCOME_DECLARATION_POINTS
} from './IncomeAffidavitPage4';
import {
  UnemploymentAffidavitPage4,
  UnemploymentAffidavitDetails,
  DEFAULT_UNEMPLOYMENT_DETAILS,
  validateUnemploymentPage4,
  UNEMPLOYMENT_WORK_STATUS_OPTIONS,
  UNEMPLOYMENT_REASON_OPTIONS,
  UNEMPLOYMENT_SIDE_INCOME_OPTIONS,
  UNEMPLOYMENT_BOND_DISPUTE_OPTIONS,
  UNEMPLOYMENT_DECLARATION_POINTS
} from './UnemploymentAffidavitPage4';
import {
  FirstChildAffidavitPage4,
  FirstChildAffidavitDetails,
  DEFAULT_FIRST_CHILD_DETAILS,
  validateFirstChildPage4,
  FIRST_CHILD_BABY_BORN_OPTIONS,
  FIRST_CHILD_EARLIER_CHECK_OPTIONS,
  FIRST_CHILD_DECLARATION_POINTS
} from './FirstChildAffidavitPage4';
import {
  SingleGirlChildAffidavitPage4,
  SingleGirlChildAffidavitDetails,
  DEFAULT_SINGLE_GIRL_CHILD_DETAILS,
  validateSingleGirlChildPage4,
  SINGLE_GIRL_CHILD_STATUS_OPTIONS,
  SINGLE_GIRL_FAMILY_CHECK_OPTIONS,
  SINGLE_GIRL_CHILD_DECLARATION_POINTS
} from './SingleGirlChildAffidavitPage4';
import {
  ParentDeponentRelation,
  OtherParentsDetails,
  syncOtherParentsDefaultsForRelation,
  getEffectiveSingleParentRelations
} from './OtherParentsDetailsSection';
import {
  DeclarationLetterPage4,
  DeclarationLetterDetails,
  DEFAULT_DECLARATION_LETTER_DETAILS,
  validateDeclarationLetterPage4,
  formatDeclarationPeriodSummary,
  formatDeclarationTypeLabel,
  DECLARATION_AUTHORITY_CHECKBOX_TEXT,
  DECLARATION_LETTER_CHECKBOXES
} from './DeclarationLetterPage4';
import {
  OldVehicleDeclarationPage4,
  OldVehicleDeclarationDetails,
  DEFAULT_OLD_VEHICLE_DECLARATION_DETAILS,
  validateOldVehicleDeclarationPage4,
  validateOldVehicleDeclarationDeclarations,
  OLD_VEHICLE_DECLARATION_CHECKBOXES
} from './OldVehicleDeclarationPage4';
import {
  UsedElectronicsSalesPage4,
  UsedElectronicsSalesDetails,
  createDefaultUsedElectronicsSalesDetails,
  validateUsedElectronicsPage4,
  validateUsedElectronicsDeclarations,
  isPhoneOrTabletCategory,
  needsTransactionReference,
  getEffectiveGadgetName,
  getEffectiveBrandName,
  getEffectiveDeviceColor,
  computeRemainingBalanceAmount,
  formatUsedElectronicsWarrantyText,
  USED_ELECTRONICS_RESPONSIBILITY_FIXED_LABEL,
  USED_ELECTRONICS_DECLARATION_CHECKBOXES
} from './UsedElectronicsSalesPage4';

interface DocumentWizardViewProps {
  document: LegalDocument;
  onBack: () => void;
  onOrderCreated: (order: OrderItem) => void;
  onNavigateToDashboard: () => void;
}

export const DocumentWizardView: React.FC<DocumentWizardViewProps> = ({
  document: initialDoc,
  onBack,
  onOrderCreated,
  onNavigateToDashboard
}) => {
  const { showExampleDetails, getPlaceholder } = useExampleDetails();
  const [activeTab, setActiveTab] = useState<WizardModeTab>('form');
  // Current document selection (can be swapped via Page 1 dropdown)
  const [selectedDocTitle, setSelectedDocTitle] = useState(initialDoc.title);

  useEffect(() => {
    return () => {
      stopServiceVoice();
    };
  }, []);

  // Configuration for currently selected document
  const docConfig = useMemo(() => {
    return getDocumentConfig(selectedDocTitle);
  }, [selectedDocTitle]);

  const isUnilateral = useMemo(() => {
    return isUnilateralDocument(selectedDocTitle) || docConfig.isUnilateral;
  }, [selectedDocTitle, docConfig]);

  const isCreatorSponsorshipForm = useMemo(() => {
    return (
      selectedDocTitle === 'Brand Sponsorship & Promotion Agreement' ||
      selectedDocTitle === 'Influencer Collaboration Agreement'
    );
  }, [selectedDocTitle]);

  const isContentRightsForm = useMemo(() => {
    return selectedDocTitle === 'Content Rights Agreement';
  }, [selectedDocTitle]);

  const isCopyrightTransferForm = useMemo(() => {
    return selectedDocTitle === 'Copyright Transfer Agreement';
  }, [selectedDocTitle]);

  const isFreelancerForm = useMemo(() => {
    return selectedDocTitle === 'Freelancer & Client Service Contract';
  }, [selectedDocTitle]);

  const isNdaForm = useMemo(() => {
    return selectedDocTitle === 'Non-Disclosure Agreement (NDA)';
  }, [selectedDocTitle]);

  const isVideoAudioForm = useMemo(() => {
    return selectedDocTitle === 'Video/Audio Release Form';
  }, [selectedDocTitle]);

  const isProprietorshipForm = useMemo(() => {
    return selectedDocTitle === 'Proprietorship Declaration Deed';
  }, [selectedDocTitle]);

  const isFounderForm = useMemo(() => {
    return selectedDocTitle === 'Founder and Co-Founder Agreement';
  }, [selectedDocTitle]);

  const isEquipmentLeaseForm = useMemo(() => {
    return selectedDocTitle === 'Equipment & Machinery Lease Agreement';
  }, [selectedDocTitle]);

  const isNameChangeForm = useMemo(() => {
    return selectedDocTitle === 'Name Change Affidavit';
  }, [selectedDocTitle]);

  const isAddressProofForm = useMemo(() => {
    return selectedDocTitle === 'Address Proof Correction Affidavit';
  }, [selectedDocTitle]);

  const isDobCorrectionForm = useMemo(() => {
    return selectedDocTitle === 'Date of Birth Correction Affidavit';
  }, [selectedDocTitle]);

  const isLossOfDocumentForm = useMemo(() => {
    return selectedDocTitle === 'Loss of Document Affidavit';
  }, [selectedDocTitle]);

  const isAntiRaggingForm = useMemo(() => {
    return selectedDocTitle === 'Anti-Ragging Affidavit';
  }, [selectedDocTitle]);

  const isGapYearForm = useMemo(() => {
    return selectedDocTitle === 'Gap Year Affidavit';
  }, [selectedDocTitle]);

  const isIncomeForm = useMemo(() => {
    return selectedDocTitle === 'Income Affidavit';
  }, [selectedDocTitle]);

  const isUnemploymentForm = useMemo(() => {
    return selectedDocTitle === 'Unemployment Affidavit';
  }, [selectedDocTitle]);

  const isFirstChildForm = useMemo(() => {
    return selectedDocTitle === 'First Child Affidavit';
  }, [selectedDocTitle]);

  const isSingleGirlChildForm = useMemo(() => {
    return selectedDocTitle === 'Single Girl Child Affidavit';
  }, [selectedDocTitle]);

  const isDeclarationLetterForm = useMemo(() => {
    return selectedDocTitle === 'Declaration Letter';
  }, [selectedDocTitle]);

  const isOldVehicleDeclarationForm = useMemo(() => {
    const lower = selectedDocTitle.toLowerCase();
    return (
      selectedDocTitle === 'Old Vehicle Sales and Purchase Declaration' ||
      selectedDocTitle === 'Old Bike Sales and Purchase Declaration' ||
      (lower.includes('old bike') && lower.includes('declaration')) ||
      (lower.includes('old vehicle') && lower.includes('declaration'))
    );
  }, [selectedDocTitle]);

  const isUsedElectronicsForm = useMemo(() => {
    const lower = selectedDocTitle.toLowerCase();
    return (
      selectedDocTitle === 'Used Electronics/Gadget Sales and Purchase Agreement' ||
      selectedDocTitle === 'Used Phone, Laptop and Gadgets Sales Agreement' ||
      (lower.includes('used electronic') && lower.includes('sales')) ||
      (lower.includes('used phone') && lower.includes('gadgets'))
    );
  }, [selectedDocTitle]);

  const isAgreementOrNoc = useMemo(() => {
    const lower = selectedDocTitle.toLowerCase();
    return !lower.includes('affidavit') && !lower.includes('declaration');
  }, [selectedDocTitle]);

  const isRentOrLeaseDoc = useMemo(() => {
    if (isEquipmentLeaseForm) return false;
    const t = selectedDocTitle.toLowerCase();
    return (
      /\brent\b/.test(t) ||
      /\b(sub-?lease|lease)\b/.test(t) ||
      /\btenan/.test(t)
    );
  }, [selectedDocTitle, isEquipmentLeaseForm]);

  const isAffidavitDoc = useMemo(() => {
    return selectedDocTitle.toLowerCase().includes('affidavit');
  }, [selectedDocTitle]);

  // Page index (1 to 5). If isUnilateral (and not under-18 Name Change minor), step 3 is skipped
  const [currentPage, setCurrentPage] = useState<number>(1);

  // --- PAGE 1: Document & State Selection ---
  const [selectedState, setSelectedState] = useState<string>('Uttar Pradesh');
  const [paidBy, setPaidBy] = useState<'First Party' | 'Second Party' | '50-50%'>('First Party');
  const [founderDetails, setFounderDetails] = useState<FounderAgreementDetails>(
    DEFAULT_FOUNDER_AGREEMENT_DETAILS
  );
  const [copyrightTransferDetails, setCopyrightTransferDetails] = useState<CopyrightTransferDetails>(
    DEFAULT_COPYRIGHT_TRANSFER_DETAILS
  );
  // Auto-calculated stamp value from matrix (₹10 for Affidavits & Declaration Letter; ₹100 for Agreements, NOCs & Deeds)
  const autoStampValue = useMemo(() => {
    return getSafeStampDuty(selectedDocTitle, selectedState);
  }, [selectedDocTitle, selectedState]);
  const [overrideStampValue, setOverrideStampValue] = useState<number | null>(null);
  const [customStampInput, setCustomStampInput] = useState<string>('');
  const activeStampValue = overrideStampValue ?? autoStampValue;

  // Whenever state or doc title changes, reset override
  useEffect(() => {
    setOverrideStampValue(null);
    setCustomStampInput('');
  }, [selectedDocTitle, selectedState]);

  // Master Statutory ID Requirements (PAN, Aadhaar & Witnesses) for current document
  const docIdRule = useMemo(() => {
    return getDocumentIdRule(selectedDocTitle);
  }, [selectedDocTitle]);

  const STANDARD_DESIGNATIONS = [
    'Authorized Signatory',
    'Managing Director',
    'Director',
    'Proprietor',
    'Partner',
    'POA Holder',
    'Other'
  ];

  // --- PAGE 2: First Party Details ---
  const [firstPartyEntityType, setFirstPartyEntityType] = useState<'Individual' | 'Company'>('Individual');
  const [firstPartyCompanyDetails, setFirstPartyCompanyDetails] = useState<CompanyEntityDetails>(
    DEFAULT_COMPANY_ENTITY_DETAILS
  );
  const [firstPartyName, setFirstPartyName] = useState('');
  const [firstPartySignatory, setFirstPartySignatory] = useState('');
  const [firstPartyDesignation, setFirstPartyDesignation] = useState('Authorized Signatory');
  const [firstPartyCustomDesignation, setFirstPartyCustomDesignation] = useState('');
  const [firstPartyFatherName, setFirstPartyFatherName] = useState('');
  const [firstPartyAgeOrIncDate, setFirstPartyAgeOrIncDate] = useState('');
  const [firstPartyAddress, setFirstPartyAddress] = useState('');
  const [firstPartyAddressDetails, setFirstPartyAddressDetails] = useState<AddressData | null>(null);
  const [firstPartyEmail, setFirstPartyEmail] = useState('');
  const [firstPartyMobile, setFirstPartyMobile] = useState('');
  const [firstPartyPan, setFirstPartyPan] = useState('');
  const [firstPartyEntityAuthConfirmed, setFirstPartyEntityAuthConfirmed] = useState(false);
  const [showFirstPartyEntityAuthError, setShowFirstPartyEntityAuthError] = useState(false);

  // --- PAGE 3: Second Party Details (Bilateral only) ---
  const [secondPartyEntityType, setSecondPartyEntityType] = useState<'Individual' | 'Company'>('Individual');
  const [secondPartyCompanyDetails, setSecondPartyCompanyDetails] = useState<CompanyEntityDetails>(
    DEFAULT_COMPANY_ENTITY_DETAILS
  );
  const [secondPartyName, setSecondPartyName] = useState('');
  const [secondPartySignatory, setSecondPartySignatory] = useState('');
  const [secondPartyDesignation, setSecondPartyDesignation] = useState('Authorized Signatory');
  const [secondPartyCustomDesignation, setSecondPartyCustomDesignation] = useState('');
  const [secondPartyFatherName, setSecondPartyFatherName] = useState('');
  const [secondPartyAgeOrIncDate, setSecondPartyAgeOrIncDate] = useState('');
  const [secondPartyAddress, setSecondPartyAddress] = useState('');
  const [secondPartyAddressDetails, setSecondPartyAddressDetails] = useState<AddressData | null>(null);
  const [secondPartyEmail, setSecondPartyEmail] = useState('');
  const [secondPartyMobile, setSecondPartyMobile] = useState('');
  const [secondPartyPan, setSecondPartyPan] = useState('');
  const [secondPartyEntityAuthConfirmed, setSecondPartyEntityAuthConfirmed] = useState(false);
  const [showSecondPartyEntityAuthError, setShowSecondPartyEntityAuthError] = useState(false);

  // Conditional Age Check (supports both DD/MM/YYYY and "<N> Years" age format)
  const firstPartyAge = useMemo(() => {
    return parseDobOrAgeYears(firstPartyAgeOrIncDate);
  }, [firstPartyAgeOrIncDate]);

  // Force Individual entity type whenever Name Change, Address Proof, DOB Correction, Loss of Document, Anti-Ragging, Gap Year, Income, Unemployment, First Child, or Single Girl Child Affidavit is selected
  useEffect(() => {
    if (
      (isNameChangeForm || isAddressProofForm || isDobCorrectionForm || isLossOfDocumentForm || isAntiRaggingForm || isGapYearForm || isIncomeForm || isUnemploymentForm || isFirstChildForm || isSingleGirlChildForm) &&
      firstPartyEntityType !== 'Individual'
    ) {
      setFirstPartyEntityType('Individual');
    }
  }, [isNameChangeForm, isAddressProofForm, isDobCorrectionForm, isLossOfDocumentForm, isAntiRaggingForm, isGapYearForm, isIncomeForm, isUnemploymentForm, isFirstChildForm, isSingleGirlChildForm, firstPartyEntityType]);

  const isMinorGuardianFlow = useMemo(() => {
    return (
      (isNameChangeForm || isAddressProofForm || isDobCorrectionForm) &&
      firstPartyEntityType === 'Individual' &&
      firstPartyAge !== null &&
      firstPartyAge < 18
    );
  }, [isNameChangeForm, isAddressProofForm, isDobCorrectionForm, firstPartyEntityType, firstPartyAge]);

  const isAntiRaggingMinorStudent = useMemo(() => {
    return isAntiRaggingForm && firstPartyAge !== null && firstPartyAge < 18;
  }, [isAntiRaggingForm, firstPartyAge]);

  const effectiveFirstPartyPan = useMemo(() => {
    if (isMinorGuardianFlow) {
      return 'not_applicable';
    }
    if (docIdRule.panMandatoryMinAge !== undefined && firstPartyAge !== null) {
      return firstPartyAge >= docIdRule.panMandatoryMinAge ? 'mandatory' : 'optional';
    }
    return docIdRule.pan;
  }, [docIdRule, firstPartyAge, isMinorGuardianFlow]);

  const effectiveSecondPartyPan = docIdRule.secondPartyPan ?? docIdRule.pan;

  // Strict 10-char PAN input sanitization
  const handlePanInput = (raw: string, setter: (val: string) => void) => {
    setter(formatPanValue(raw));
  };

  // --- PAGE 4: Core Document Specific Details ---
  const [scopeOfWork, setScopeOfWork] = useState('');
  const [considerationAmount, setConsiderationAmount] = useState('');
  const [durationMonths, setDurationMonths] = useState('');
  const [exclusivityTerritory, setExclusivityTerritory] = useState('');
  const [noticePeriod, setNoticePeriod] = useState('');
  const [creatorDetails, setCreatorDetails] = useState<CreatorSponsorshipDetails>(
    DEFAULT_CREATOR_SPONSORSHIP_DETAILS
  );
  const [contentRightsDetails, setContentRightsDetails] = useState<ContentRightsDetails>(
    DEFAULT_CONTENT_RIGHTS_DETAILS
  );
  const [freelancerDetails, setFreelancerDetails] = useState<FreelancerServiceDetails>(
    DEFAULT_FREELANCER_SERVICE_DETAILS
  );
  const [ndaDetails, setNdaDetails] = useState<NdaDetails>(
    DEFAULT_NDA_DETAILS
  );
  const [videoAudioDetails, setVideoAudioDetails] = useState<VideoAudioReleaseDetails>(
    DEFAULT_VIDEO_AUDIO_DETAILS
  );
  const [proprietorshipDetails, setProprietorshipDetails] = useState<ProprietorshipDeedDetails>(
    DEFAULT_PROPRIETORSHIP_DEED_DETAILS
  );
  const [equipmentLeaseDetails, setEquipmentLeaseDetails] = useState<EquipmentLeaseDetails>(
    DEFAULT_EQUIPMENT_LEASE_DETAILS
  );
  const [nameChangeDetails, setNameChangeDetails] = useState<NameChangeDetails>(
    DEFAULT_NAME_CHANGE_DETAILS
  );
  const [selfSignAadhaarLast4, setSelfSignAadhaarLast4] = useState('');
  const [selfSignSecondPartyAadhaarLast4, setSelfSignSecondPartyAadhaarLast4] = useState('');
  const [addressProofDetails, setAddressProofDetails] = useState<AddressProofDetails>(
    DEFAULT_ADDRESS_PROOF_DETAILS
  );
  const [dobCorrectionDetails, setDobCorrectionDetails] = useState<DobCorrectionDetails>(
    DEFAULT_DOB_CORRECTION_DETAILS
  );
  const [lossOfDocumentDetails, setLossOfDocumentDetails] = useState<LossOfDocumentDetails>(
    DEFAULT_LOSS_OF_DOCUMENT_DETAILS
  );
  const [antiRaggingRoleDetails, setAntiRaggingRoleDetails] = useState<AntiRaggingRoleDetails>(
    DEFAULT_ANTI_RAGGING_ROLE_DETAILS
  );
  const [antiRaggingDetails, setAntiRaggingDetails] = useState<AntiRaggingAffidavitDetails>(
    DEFAULT_ANTI_RAGGING_DETAILS
  );
  const [gapYearDetails, setGapYearDetails] = useState<GapYearAffidavitDetails>(
    DEFAULT_GAP_YEAR_DETAILS
  );
  const [incomeDetails, setIncomeDetails] = useState<IncomeAffidavitDetails>(
    DEFAULT_INCOME_AFFIDAVIT_DETAILS
  );
  const [unemploymentDetails, setUnemploymentDetails] = useState<UnemploymentAffidavitDetails>(
    DEFAULT_UNEMPLOYMENT_DETAILS
  );
  const [firstChildRelation, setFirstChildRelation] = useState<ParentDeponentRelation>('');
  const [firstChildOtherRelation, setFirstChildOtherRelation] = useState('');
  const [firstChildDetails, setFirstChildDetails] = useState<FirstChildAffidavitDetails>(
    DEFAULT_FIRST_CHILD_DETAILS
  );
  const [singleGirlChildRelation, setSingleGirlChildRelation] = useState<ParentDeponentRelation>('');
  const [singleGirlChildOtherRelation, setSingleGirlChildOtherRelation] = useState('');
  const [singleGirlChildDetails, setSingleGirlChildDetails] = useState<SingleGirlChildAffidavitDetails>(
    DEFAULT_SINGLE_GIRL_CHILD_DETAILS
  );
  const [minorGuardianDetails, setMinorGuardianDetails] = useState<MinorGuardianDetails>(
    DEFAULT_MINOR_GUARDIAN_DETAILS
  );
  const [declarationLetterDetails, setDeclarationLetterDetails] = useState<DeclarationLetterDetails>(
    DEFAULT_DECLARATION_LETTER_DETAILS
  );
  const [oldVehicleDeclarationDetails, setOldVehicleDeclarationDetails] =
    useState<OldVehicleDeclarationDetails>(DEFAULT_OLD_VEHICLE_DECLARATION_DETAILS);
  const [usedElectronicsDetails, setUsedElectronicsDetails] =
    useState<UsedElectronicsSalesDetails>(createDefaultUsedElectronicsSalesDetails);
  const [verificationStateTouched, setVerificationStateTouched] = useState(false);
  const [verificationCityTouched, setVerificationCityTouched] = useState(false);

  const hasAutoPlayedPresentNameRef = useRef(false);

  // Reset manual Verification Place touched flags and one-time audio flag when switching document type
  useEffect(() => {
    setVerificationStateTouched(false);
    setVerificationCityTouched(false);
    hasAutoPlayedPresentNameRef.current = false;
  }, [selectedDocTitle]);

  // Auto-sync Verification Place State & City from Permanent Registered Address until manually edited
  useEffect(() => {
    const defaultState = firstPartyAddressDetails?.state || selectedState || 'Uttar Pradesh';
    const defaultCity = firstPartyAddressDetails?.city || '';
    setNameChangeDetails((prev) => {
      const nextState = verificationStateTouched ? prev.verificationState : defaultState;
      const nextCity = verificationCityTouched ? prev.verificationCity : defaultCity;
      if (nextState === prev.verificationState && nextCity === prev.verificationCity) {
        return prev;
      }
      return {
        ...prev,
        verificationState: nextState,
        verificationCity: nextCity
      };
    });
    setAddressProofDetails((prev) => {
      const nextState = verificationStateTouched ? prev.verificationState : defaultState;
      const nextCity = verificationCityTouched ? prev.verificationCity : defaultCity;
      if (nextState === prev.verificationState && nextCity === prev.verificationCity) {
        return prev;
      }
      return {
        ...prev,
        verificationState: nextState,
        verificationCity: nextCity
      };
    });
    setDobCorrectionDetails((prev) => {
      const nextState = verificationStateTouched ? prev.verificationState : defaultState;
      const nextCity = verificationCityTouched ? prev.verificationCity : defaultCity;
      if (nextState === prev.verificationState && nextCity === prev.verificationCity) {
        return prev;
      }
      return {
        ...prev,
        verificationState: nextState,
        verificationCity: nextCity
      };
    });
    setLossOfDocumentDetails((prev) => {
      const nextState = verificationStateTouched ? prev.verificationState : defaultState;
      const nextCity = verificationCityTouched ? prev.verificationCity : defaultCity;
      if (nextState === prev.verificationState && nextCity === prev.verificationCity) {
        return prev;
      }
      return {
        ...prev,
        verificationState: nextState,
        verificationCity: nextCity
      };
    });
    setAntiRaggingDetails((prev) => {
      const nextState = verificationStateTouched ? prev.verificationState : defaultState;
      const nextCity = verificationCityTouched ? prev.verificationCity : defaultCity;
      if (nextState === prev.verificationState && nextCity === prev.verificationCity) {
        return prev;
      }
      return {
        ...prev,
        verificationState: nextState,
        verificationCity: nextCity
      };
    });
    setGapYearDetails((prev) => {
      const nextState = verificationStateTouched ? prev.verificationState : defaultState;
      const nextCity = verificationCityTouched ? prev.verificationCity : defaultCity;
      if (nextState === prev.verificationState && nextCity === prev.verificationCity) {
        return prev;
      }
      return {
        ...prev,
        verificationState: nextState,
        verificationCity: nextCity
      };
    });
    setIncomeDetails((prev) => {
      const nextState = verificationStateTouched ? prev.verificationState : defaultState;
      const nextCity = verificationCityTouched ? prev.verificationCity : defaultCity;
      if (nextState === prev.verificationState && nextCity === prev.verificationCity) {
        return prev;
      }
      return {
        ...prev,
        verificationState: nextState,
        verificationCity: nextCity
      };
    });
    setUnemploymentDetails((prev) => {
      const nextState = verificationStateTouched ? prev.verificationState : defaultState;
      const nextCity = verificationCityTouched ? prev.verificationCity : defaultCity;
      if (nextState === prev.verificationState && nextCity === prev.verificationCity) {
        return prev;
      }
      return {
        ...prev,
        verificationState: nextState,
        verificationCity: nextCity
      };
    });
    setFirstChildDetails((prev) => {
      const nextState = verificationStateTouched ? prev.verificationState : defaultState;
      const nextCity = verificationCityTouched ? prev.verificationCity : defaultCity;
      if (nextState === prev.verificationState && nextCity === prev.verificationCity) {
        return prev;
      }
      return {
        ...prev,
        verificationState: nextState,
        verificationCity: nextCity
      };
    });
    setSingleGirlChildDetails((prev) => {
      const nextState = verificationStateTouched ? prev.verificationState : defaultState;
      const nextCity = verificationCityTouched ? prev.verificationCity : defaultCity;
      if (nextState === prev.verificationState && nextCity === prev.verificationCity) {
        return prev;
      }
      return {
        ...prev,
        verificationState: nextState,
        verificationCity: nextCity
      };
    });
    setDeclarationLetterDetails((prev) => {
      const nextState = verificationStateTouched ? prev.signingState : defaultState;
      const nextCity = verificationCityTouched ? prev.signingCity : defaultCity;
      if (nextState === prev.signingState && nextCity === prev.signingCity) {
        return prev;
      }
      return {
        ...prev,
        signingState: nextState,
        signingCity: nextCity
      };
    });
    setOldVehicleDeclarationDetails((prev) => {
      const nextCity = verificationCityTouched ? prev.cityWhereSigned : defaultCity;
      if (nextCity === prev.cityWhereSigned) {
        return prev;
      }
      return {
        ...prev,
        cityWhereSigned: nextCity
      };
    });
    setUsedElectronicsDetails((prev) => {
      const nextCity = verificationCityTouched ? prev.handoverCity : defaultCity;
      if (nextCity === prev.handoverCity) {
        return prev;
      }
      return {
        ...prev,
        handoverCity: nextCity
      };
    });
  }, [firstPartyAddressDetails, selectedState, verificationStateTouched, verificationCityTouched]);

  // Auto-sync Other Parents default relations when Page 2 parent relation changes
  useEffect(() => {
    if (!firstChildRelation) return;
    setFirstChildDetails((prev) => ({
      ...prev,
      otherParents: syncOtherParentsDefaultsForRelation(prev.otherParents, firstChildRelation)
    }));
  }, [firstChildRelation]);

  useEffect(() => {
    if (!singleGirlChildRelation) return;
    setSingleGirlChildDetails((prev) => ({
      ...prev,
      otherParents: syncOtherParentsDefaultsForRelation(prev.otherParents, singleGirlChildRelation)
    }));
  }, [singleGirlChildRelation]);

  const [agreementValidity, setAgreementValidity] = useState<AgreementValidityValue>(
    DEFAULT_AGREEMENT_VALIDITY
  );
  const [signatoryAuthorized, setSignatoryAuthorized] = useState(false);
  const [showSignatoryError, setShowSignatoryError] = useState(false);
  const [showSoleOwnershipError, setShowSoleOwnershipError] = useState(false);

  // Key-Value Pair Custom Terms (Empty array by default)
  const [customTerms, setCustomTerms] = useState<CustomKeyValueTerm[]>([]);

  const addCustomTerm = () => {
    setCustomTerms((prev) => [
      ...prev,
      {
        id: `term-${Date.now()}`,
        title: '',
        description: ''
      }
    ]);
  };

  const updateCustomTerm = (id: string, field: 'title' | 'description', val: string) => {
    setCustomTerms((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [field]: val } : t))
    );
  };

  const removeCustomTerm = (id: string) => {
    setCustomTerms((prev) => prev.filter((t) => t.id !== id));
  };

  // --- PAGE 5: Witness & Delivery Preferences + Pricing ---
  // Witness 1
  const [w1Name, setW1Name] = useState('');
  const [w1FatherName, setW1FatherName] = useState('');
  const [w1Profession, setW1Profession] = useState('');
  const [w1Email, setW1Email] = useState('');
  const [w1Above18, setW1Above18] = useState(false);
  const [w1Address, setW1Address] = useState('');
  const [w1Mobile, setW1Mobile] = useState('');
  const [w1AadhaarLast4, setW1AadhaarLast4] = useState('');

  // Witness 2
  const [w2Name, setW2Name] = useState('');
  const [w2FatherName, setW2FatherName] = useState('');
  const [w2Profession, setW2Profession] = useState('');
  const [w2Email, setW2Email] = useState('');
  const [w2Above18, setW2Above18] = useState(false);
  const [w2Address, setW2Address] = useState('');
  const [w2Mobile, setW2Mobile] = useState('');
  const [w2AadhaarLast4, setW2AadhaarLast4] = useState('');

  // Plan selection & optional witness state
  const [selectedPlan, setSelectedPlan] = useState<CheckoutPlanId>('online_esign');
  const [withWitnessSign, setWithWitnessSign] = useState<boolean>(false);
  const [luckyDiscountPercent, setLuckyDiscountPercent] = useState<LuckyDiscountPercent | null>(null);
  const [upCourtJurisdiction, setUpCourtJurisdiction] = useState('');
  const [upExecutionPlace, setUpExecutionPlace] = useState('');
  // Proprietorship Declaration Deed Page 5 Witness Yes/No (defaults to 'No')
  const [proprietorshipHasWitness, setProprietorshipHasWitness] = useState<'No' | 'Yes'>('No');
  // Physical courier address
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingPincode, setShippingPincode] = useState('');
  const [shippingRecipientName, setShippingRecipientName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');

  useEffect(() => {
    setWithWitnessSign(false);
    setProprietorshipHasWitness('No');
  }, [selectedDocTitle]);

  // 5 Required Legal Declaration & Disclaimer Checkboxes
  const [declarations, setDeclarations] = useState<boolean[]>([
    ...DEFAULT_FINAL_LEGAL_DECLARATIONS
  ]);
  const [consentNoticeVersion, setConsentNoticeVersion] = useState<string>(() =>
    getDefaultNoticeVersion()
  );
  const [consentError, setConsentError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    prefetchWizardNetworking();
    fetchConsentNoticeVersion().then((ver) => {
      if (mounted && ver) setConsentNoticeVersion(ver);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<OrderItem | null>(null);
  const [submissionSecurityDetails, setSubmissionSecurityDetails] = useState<{
    encryptedPayload: string;
    signature: string;
    websiteBUrl: string;
  } | null>(null);

  // --- PRICING CALCULATION ---
  const pricing = useMemo(
    () =>
      calculateDocumentPricing({
        docTitleOrId: selectedDocTitle,
        planId: selectedPlan,
        stampOverride: activeStampValue,
        withWitnessSign,
        luckyDiscountPercent
      }),
    [selectedDocTitle, selectedPlan, activeStampValue, withWitnessSign, luckyDiscountPercent]
  );

  const upJurisdictionStartingTopic = useMemo(() => {
    if (isContentRightsForm) return 17;
    if (isCopyrightTransferForm) return 19;
    if (isCreatorSponsorshipForm) return 18;
    if (isFreelancerForm) return 14;
    if (isNdaForm) return 15;
    if (isVideoAudioForm) return 12;
    if (isFounderForm) return 15;
    if (isEquipmentLeaseForm) return 16;
    if (isUsedElectronicsForm) {
      return (
        20 +
        (isPhoneOrTabletCategory(usedElectronicsDetails.gadgetCategory) ? 1 : 0) +
        (needsTransactionReference(usedElectronicsDetails.paymentMethod) ? 1 : 0)
      );
    }
    return isRentOrLeaseDoc ? 7 : 8;
  }, [
    isContentRightsForm,
    isCopyrightTransferForm,
    isCreatorSponsorshipForm,
    isFreelancerForm,
    isNdaForm,
    isVideoAudioForm,
    isFounderForm,
    isEquipmentLeaseForm,
    isUsedElectronicsForm,
    usedElectronicsDetails.gadgetCategory,
    usedElectronicsDetails.paymentMethod,
    isRentOrLeaseDoc
  ]);

  const shouldCollectWitnesses =
    (pricing.rule.witnessOptionEnabled && withWitnessSign) ||
    (isProprietorshipForm && proprietorshipHasWitness === 'Yes');

  const resolvedFirstPartyAadhaarName =
    (firstPartyEntityType === 'Company'
      ? firstPartySignatory || firstPartyName
      : firstPartyName || firstPartySignatory) || '';
  const resolvedSecondPartyAadhaarName =
    (secondPartyEntityType === 'Company'
      ? secondPartySignatory || secondPartyName
      : secondPartyName || secondPartySignatory) || '';

  const midFormFirstPartyAadhaarLast4 = useMemo(() => {
    if (isNameChangeForm) {
      if (nameChangeDetails.proofDocumentType === 'Aadhaar Card') {
        const direct = cleanAadhaar4(nameChangeDetails.existingIdTypeAndNumber);
        if (direct.length === 4) return direct;
      }
      if (nameChangeDetails.documentsToCorrect.includes('Aadhaar Card')) {
        const corr = cleanAadhaar4(
          nameChangeDetails.documentCorrectionDetails?.['Aadhaar Card']?.number || ''
        );
        if (corr.length === 4) return corr;
      }
    }
    if (isLossOfDocumentForm) {
      const matched = lossOfDocumentDetails.documents.find(
        (d) => d.documentType === 'Aadhaar Card' && cleanAadhaar4(d.documentNumber).length === 4
      );
      if (matched) return cleanAadhaar4(matched.documentNumber);
    }
    return '';
  }, [isNameChangeForm, isLossOfDocumentForm, nameChangeDetails, lossOfDocumentDetails]);

  useEffect(() => {
    if (midFormFirstPartyAadhaarLast4.length === 4 && cleanAadhaar4(selfSignAadhaarLast4).length === 0) {
      setSelfSignAadhaarLast4(midFormFirstPartyAadhaarLast4);
    }
  }, [midFormFirstPartyAadhaarLast4, selfSignAadhaarLast4]);

  // Handle Page navigation with validation
  const validatePage = (pageNumber: number): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (pageNumber === 1) {
      if (!selectedDocTitle.trim() || !selectedState.trim()) {
        showToast('Please confirm document type and state.', 'warning');
        return false;
      }
      return true;
    }

    if (pageNumber === 2) {
      if (firstPartyEntityType === 'Company') {
        const companyErr = validateCompanyEntityFields({
          partyLabel: 'First Party',
          entityName: firstPartyName,
          signatoryName: firstPartySignatory,
          designation: firstPartyDesignation,
          customDesignation: firstPartyCustomDesignation,
          registeredAddress: firstPartyAddress,
          email: firstPartyEmail,
          mobile: firstPartyMobile,
          companyPan: firstPartyPan,
          companyDetails: firstPartyCompanyDetails,
          entityAuthConfirmed: firstPartyEntityAuthConfirmed
        });
        if (!firstPartyEntityAuthConfirmed) {
          setShowFirstPartyEntityAuthError(true);
        }
        if (companyErr) {
          showToast(companyErr, 'warning');
          return false;
        }
        return true;
      }

      if (isFirstChildForm) {
        if (!firstChildRelation) {
          showToast('Please select Relation to First Child (Fathers, Mothers, or Others).', 'warning');
          return false;
        }
        if (firstChildRelation === 'Others' && !firstChildOtherRelation.trim()) {
          showToast('Please enter your Relation with Child.', 'warning');
          return false;
        }
      }

      if (isSingleGirlChildForm) {
        if (!singleGirlChildRelation) {
          showToast('Please select Relation to Girl Child (Fathers, Mothers, or Others).', 'warning');
          return false;
        }
        if (singleGirlChildRelation === 'Others' && !singleGirlChildOtherRelation.trim()) {
          showToast('Please enter your Relation with Girl Child.', 'warning');
          return false;
        }
      }

      if (!firstPartyName.trim()) {
        showToast('Please enter Full Legal Name for First Party.', 'warning');
        return false;
      }
      if ((docIdRule.panMandatoryMinAge !== undefined || isAntiRaggingForm) && firstPartyAge === null) {
        showToast(
          isAntiRaggingForm
            ? 'Please enter a valid Date of Birth (DD/MM/YYYY) or Age in Years for the student.'
            : 'Please enter a valid Date of Birth (DD/MM/YYYY) to verify age eligibility.',
          'warning'
        );
        return false;
      }
      if (!firstPartyAddress.trim()) {
        showToast('Please enter Address for First Party.', 'warning');
        return false;
      }
      if (!emailRegex.test(firstPartyEmail.trim())) {
        showToast('Please enter a valid Email Address for First Party.', 'warning');
        return false;
      }
      const cleanMobile1 = firstPartyMobile.replace(/\D/g, '');
      if (cleanMobile1.length !== 10) {
        showToast('Please enter a valid 10-digit Mobile Number for First Party.', 'warning');
        return false;
      }
      if (effectiveFirstPartyPan === 'mandatory') {
        if (!firstPartyPan.trim() || firstPartyPan.trim().length !== 10) {
          const reasonMsg = docIdRule.panMandatoryMinAge !== undefined
            ? `PAN Card is Mandatory for ${selectedDocTitle} when Age is ${docIdRule.panMandatoryMinAge}+ years.`
            : `PAN Card is Mandatory for ${selectedDocTitle}.`;
          showToast(`${reasonMsg} Please enter a valid 10-character PAN.`, 'warning');
          return false;
        }
      } else if (
        effectiveFirstPartyPan !== 'not_applicable' &&
        firstPartyPan.trim().length > 0 &&
        firstPartyPan.trim().length !== 10
      ) {
        showToast('If entering First Party PAN Number, please enter a valid 10-character PAN.', 'warning');
        return false;
      }
      return true;
    }

    if (pageNumber === 3) {
      if (isAntiRaggingForm) {
        const roleErr = validateAntiRaggingRolePage(antiRaggingRoleDetails, isAntiRaggingMinorStudent);
        if (roleErr) {
          showToast(roleErr, 'warning');
          return false;
        }
        return true;
      }
      if (isMinorGuardianFlow) {
        const guardianErr = validateMinorGuardianPage(minorGuardianDetails);
        if (guardianErr) {
          showToast(guardianErr, 'warning');
          return false;
        }
        return true;
      }
      if (!isUnilateral) {
        if (secondPartyEntityType === 'Company') {
          const companyErr = validateCompanyEntityFields({
            partyLabel: 'Second Party',
            entityName: secondPartyName,
            signatoryName: secondPartySignatory,
            designation: secondPartyDesignation,
            customDesignation: secondPartyCustomDesignation,
            registeredAddress: secondPartyAddress,
            email: secondPartyEmail,
            mobile: secondPartyMobile,
            companyPan: secondPartyPan,
            companyDetails: secondPartyCompanyDetails,
            entityAuthConfirmed: secondPartyEntityAuthConfirmed
          });
          if (!secondPartyEntityAuthConfirmed) {
            setShowSecondPartyEntityAuthError(true);
          }
          if (companyErr) {
            showToast(companyErr, 'warning');
            return false;
          }
          return true;
        }

        if (!secondPartyName.trim()) {
          showToast('Please enter Full Legal Name for Second Party.', 'warning');
          return false;
        }
        if (!secondPartyAddress.trim()) {
          showToast('Please enter Address for Second Party.', 'warning');
          return false;
        }
        if (!emailRegex.test(secondPartyEmail.trim())) {
          showToast('Please enter a valid Email Address for Second Party.', 'warning');
          return false;
        }
        const cleanMobile2 = secondPartyMobile.replace(/\D/g, '');
        if (cleanMobile2.length !== 10) {
          showToast('Please enter a valid 10-digit Mobile Number for Second Party.', 'warning');
          return false;
        }
        if (effectiveSecondPartyPan === 'mandatory') {
          if (!secondPartyPan.trim() || secondPartyPan.trim().length !== 10) {
            showToast(`Second Party 10-character PAN Card is Mandatory for ${selectedDocTitle}.`, 'warning');
            return false;
          }
        } else if (secondPartyPan.trim().length > 0 && secondPartyPan.trim().length !== 10) {
          showToast('If entering Second Party PAN Number, please enter a valid 10-character PAN.', 'warning');
          return false;
        }
      }
      return true;
    }

    if (pageNumber === 4) {
      if (isContentRightsForm) {
        const err = validateContentRightsPage4(contentRightsDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isCopyrightTransferForm) {
        const err = validateCopyrightTransferPage4(copyrightTransferDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isCreatorSponsorshipForm) {
        const err = validateCreatorSponsorshipPage4(creatorDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
        if (!isAgreementValidityValid(agreementValidity)) {
          showToast('Please select Agreement Validity.', 'warning');
          return false;
        }
      } else if (isFreelancerForm) {
        const err = validateFreelancerServicePage4(freelancerDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isNdaForm) {
        const err = validateNdaPage4(ndaDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isVideoAudioForm) {
        const err = validateVideoAudioReleasePage4(videoAudioDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isProprietorshipForm) {
        const err = validateProprietorshipDeedPage4(proprietorshipDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isFounderForm) {
        const err = validateFounderAgreementPage4(founderDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isEquipmentLeaseForm) {
        const err = validateEquipmentLeasePage4(equipmentLeaseDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isNameChangeForm) {
        const err = validateNameChangePage4(nameChangeDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isAddressProofForm) {
        const err = validateAddressProofPage4(addressProofDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isDobCorrectionForm) {
        const err = validateDobCorrectionPage4(dobCorrectionDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isLossOfDocumentForm) {
        const err = validateLossOfDocumentPage4(lossOfDocumentDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isAntiRaggingForm) {
        const err = validateAntiRaggingPage4(antiRaggingDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isGapYearForm) {
        const err = validateGapYearPage4(gapYearDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isIncomeForm) {
        const err = validateIncomeAffidavitPage4(incomeDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isUnemploymentForm) {
        const err = validateUnemploymentPage4(unemploymentDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isFirstChildForm) {
        const err = validateFirstChildPage4(firstChildDetails, firstChildRelation);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isSingleGirlChildForm) {
        const err = validateSingleGirlChildPage4(singleGirlChildDetails, singleGirlChildRelation);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isDeclarationLetterForm) {
        const err = validateDeclarationLetterPage4(declarationLetterDetails);
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isOldVehicleDeclarationForm) {
        const err = validateOldVehicleDeclarationPage4(oldVehicleDeclarationDetails, {
          skipDeclarations: true
        });
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else if (isUsedElectronicsForm) {
        const err = validateUsedElectronicsPage4(usedElectronicsDetails, {
          skipDeclarations: true
        });
        if (err) {
          showToast(err, 'warning');
          return false;
        }
      } else {
        if (!scopeOfWork.trim()) {
          showToast('Please fill in Deliverables & Scope of Work.', 'warning');
          return false;
        }
        if (!considerationAmount.trim()) {
          showToast('Please enter Financial Consideration / Fee.', 'warning');
          return false;
        }
        if (!isRentOrLeaseDoc && !durationMonths.trim()) {
          showToast('Please enter Validity / Duration.', 'warning');
          return false;
        }
        if (isRentOrLeaseDoc && !durationMonths.trim()) {
          showToast('Please select Validity / Duration.', 'warning');
          return false;
        }
        if (!exclusivityTerritory.trim()) {
          showToast('Please enter Territory / Platforms.', 'warning');
          return false;
        }
        if (!noticePeriod.trim()) {
          showToast('Please enter Termination / Notice Period.', 'warning');
          return false;
        }
        if (!isRentOrLeaseDoc && !isAgreementValidityValid(agreementValidity)) {
          showToast('Please select Agreement Validity.', 'warning');
          return false;
        }
      }

      if (!isNameChangeForm && !isAddressProofForm && !isDobCorrectionForm && !isLossOfDocumentForm && !isAntiRaggingForm && !isGapYearForm && !isIncomeForm && !isUnemploymentForm && !isFirstChildForm && !isSingleGirlChildForm && !isDeclarationLetterForm && !signatoryAuthorized) {
        setShowSignatoryError(true);
        const copy = getSignatoryAuthorityCopy(firstPartyEntityType === 'Company');
        showToast(
          `Please tick "${copy.checkboxLabel}" under ${copy.title}.`,
          'warning'
        );
        return false;
      }

      if (isOldVehicleDeclarationForm) {
        const declErr = validateOldVehicleDeclarationDeclarations(oldVehicleDeclarationDetails);
        if (declErr) {
          showToast(declErr, 'warning');
          return false;
        }
      }

      if (isUsedElectronicsForm) {
        const declErr = validateUsedElectronicsDeclarations(usedElectronicsDetails);
        if (declErr) {
          showToast(declErr, 'warning');
          return false;
        }
      }

      if (isProprietorshipForm && !proprietorshipDetails.soleOwnershipDeclared) {
        setShowSoleOwnershipError(true);
        showToast(
          'Please tick the Sole Ownership / No Partners declaration before continuing.',
          'warning'
        );
        return false;
      }

      if (isAgreementOrNoc) {
        if (!upCourtJurisdiction.trim()) {
          showToast('Please select or enter Court Jurisdiction City / District (Uttar Pradesh).', 'warning');
          return false;
        }
        if (!upExecutionPlace.trim()) {
          showToast('Please select or enter Place of Execution City / District (Uttar Pradesh).', 'warning');
          return false;
        }
      }

      return true;
    }

    return true;
  };

  const handleNext = () => {
    clearValidationHighlights();
    if (!validatePage(currentPage)) return;

    if (currentPage === 2 && isUnilateral && !isMinorGuardianFlow && !isAntiRaggingForm) {
      // Skip Page 3 completely for unilateral declarations (unless minor applicant requires Guardian Page or Anti-Ragging Role Page)!
      setCurrentPage(4);
    } else {
      setCurrentPage((prev) => Math.min(5, prev + 1));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrev = () => {
    if (currentPage === 4 && isUnilateral && !isMinorGuardianFlow && !isAntiRaggingForm) {
      // Skip backwards over Page 3
      setCurrentPage(2);
    } else {
      setCurrentPage((prev) => Math.max(1, prev - 1));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const skipPage3ForBack = isUnilateral && !isMinorGuardianFlow && !isAntiRaggingForm;
  const wizardBackDepth =
    submittedOrder || activeTab === 'request'
      ? 0
      : currentPage <= 1
        ? 0
        : currentPage === 2
          ? 1
          : currentPage === 3
            ? 2
            : currentPage === 4
              ? skipPage3ForBack
                ? 2
                : 3
              : skipPage3ForBack
                ? 3
                : 4;
  useBackDepth(wizardBackDepth, handlePrev);
  useBackStep(!submittedOrder && activeTab === 'request', () => setActiveTab('form'));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    clearValidationHighlights();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (shouldCollectWitnesses) {
      if (!w1Name.trim() || !w1FatherName.trim() || !w1Address.trim()) {
        showToast('Witness 1 Name, Father/Husband Name, and Address are mandatory.', 'warning');
        return;
      }
      if (!emailRegex.test(w1Email.trim())) {
        showToast('Please enter a valid Email Address for Witness 1.', 'warning');
        return;
      }
      if (w1Mobile.replace(/\D/g, '').length !== 10) {
        showToast('Please enter a valid 10-digit Mobile Number for Witness 1.', 'warning');
        return;
      }
      if (!w1Above18) {
        showToast('Please confirm that Witness 1 is above 18+.', 'warning');
        return;
      }

      if (!w2Name.trim() || !w2FatherName.trim() || !w2Address.trim()) {
        showToast('Witness 2 Name, Father/Husband Name, and Address are mandatory.', 'warning');
        return;
      }
      if (!emailRegex.test(w2Email.trim())) {
        showToast('Please enter a valid Email Address for Witness 2.', 'warning');
        return;
      }
      if (w2Mobile.replace(/\D/g, '').length !== 10) {
        showToast('Please enter a valid 10-digit Mobile Number for Witness 2.', 'warning');
        return;
      }
      if (!w2Above18) {
        showToast('Please confirm that Witness 2 is above 18+.', 'warning');
        return;
      }
      if (selectedPlan === 'self_sign') {
        const w1AadhaarErr = validateOptionalWitnessAadhaar(
          w1AadhaarLast4,
          w1Name.trim() ? `Witness 1 (${w1Name.trim()})` : 'Witness 1'
        );
        if (w1AadhaarErr) {
          showToast(w1AadhaarErr, 'warning');
          return;
        }
        const w2AadhaarErr = validateOptionalWitnessAadhaar(
          w2AadhaarLast4,
          w2Name.trim() ? `Witness 2 (${w2Name.trim()})` : 'Witness 2'
        );
        if (w2AadhaarErr) {
          showToast(w2AadhaarErr, 'warning');
          return;
        }
      }
    }

    if (selectedPlan === 'self_sign') {
      const effectiveFirst4 = cleanAadhaar4(selfSignAadhaarLast4) || midFormFirstPartyAadhaarLast4;
      if (effectiveFirst4.length !== 4) {
        showToast(
          `Please enter the last 4 digits of First Party${resolvedFirstPartyAadhaarName ? ` (${resolvedFirstPartyAadhaarName})` : ''} Aadhaar card for Draft + Stamp Only (Self-Sign).`,
          'warning'
        );
        return;
      }
      if (!isUnilateral && cleanAadhaar4(selfSignSecondPartyAadhaarLast4).length !== 4) {
        showToast(
          `Please enter the last 4 digits of Second Party${resolvedSecondPartyAadhaarName ? ` (${resolvedSecondPartyAadhaarName})` : ''} Aadhaar card for Draft + Stamp Only (Self-Sign).`,
          'warning'
        );
        return;
      }
    }

    if (selectedPlan === 'online_plus_physical') {
      if (!shippingRecipientName.trim() || !shippingAddress.trim() || shippingPincode.replace(/\D/g, '').length !== 6) {
        showToast('Please enter Recipient Name, Shipping Address, and 6-digit Pincode.', 'warning');
        return;
      }
      if (shippingPhone.replace(/\D/g, '').length !== 10) {
        showToast('Please enter a valid 10-digit Physical Delivery Phone Number.', 'warning');
        return;
      }
    }

    // Verify all 5 Legal Declaration & Platform Disclaimer checkboxes
    if (declarations.some((val) => !val)) {
      const msg = 'Please tick all 5 required checkboxes under Final Legal Declaration & Platform Disclaimer before submitting.';
      setConsentError(msg);
      showToast(msg, 'warning');
      return;
    }

    setConsentError(null);
    stopServiceVoice();
    setIsSubmitting(true);

    try {
      const now = new Date();
      const todayISO = now.toISOString().split('T')[0];
      const cachedConfig = getCachedConsentNoticeConfig();
      const newOrderId = getInstantCandidateOrderId();
      const consentProof = buildConsentProof(
        declarations,
        cachedConfig.noticeVersion || consentNoticeVersion,
        {
          documentId: newOrderId,
          draftReferenceId: newOrderId,
          documentType: selectedDocTitle
        },
        {
          serverTimestampUTC: cachedConfig.serverTimestampUTC,
          serverTimestampIST: cachedConfig.serverTimestampIST,
          ipAddress: cachedConfig.ipAddress
        }
      );

      const resolvedDocMeta = INITIAL_FRONT_DOCUMENTS.find((d) => d.title === selectedDocTitle);
      const resolvedMainCategory = resolvedDocMeta?.category || initialDoc.category || 'Legal Document';
      const lowerTitle = selectedDocTitle.toLowerCase();
      const inferredRequestType = lowerTitle.includes('affidavit') || resolvedMainCategory.toLowerCase().includes('affidavit')
        ? 'Affidavit Request'
        : lowerTitle.includes('noc')
        ? 'NOC Request'
        : lowerTitle.includes('will') || lowerTitle.includes('power of attorney')
        ? 'Legal Deed / Authorization Request'
        : 'Agreement Request';

      const submissionOverview = buildSubmissionOverview({
        showStatus: 'Form',
        orderId: newOrderId,
        requestType: inferredRequestType,
        mainCategory: resolvedMainCategory,
        subCategory: selectedDocTitle,
        availableCategories: Array.from(new Set(INITIAL_FRONT_DOCUMENTS.map((d) => d.category))),
        availableSubCategories: INITIAL_FRONT_DOCUMENTS.map((d) => d.title),
        documentTitle: selectedDocTitle,
        date: now
      });

      const buildCompanyPartyFields = (params: {
        prefix: string;
        companyDetails: CompanyEntityDetails;
        entityName: string;
        signatoryName: string;
        designation: string;
        customDesignation: string;
        incorporationDate: string;
        registeredAddress: string;
        addressDetails: AddressData | null;
        email: string;
        mobile: string;
        companyPan: string;
        entityAuthConfirmed: boolean;
      }) => {
        const {
          prefix,
          companyDetails,
          entityName,
          signatoryName,
          designation,
          customDesignation,
          incorporationDate,
          registeredAddress,
          addressDetails,
          email,
          mobile,
          companyPan,
          entityAuthConfirmed
        } = params;
        const isSoleProp = companyDetails.subType === 'Sole Proprietorship Firm';
        const labels = getCompanyFieldLabels(companyDetails.subType);
        const regMeta = getCompanyRegFieldMeta(companyDetails.subType);
        const gstinRequired = isGstinRequiredForSubType(companyDetails.subType);
        const authDateMandatory = isAuthDateRequired(companyDetails.subType);

        return [
          fieldEntry(`${prefix} Entity Type`, 'Company / Firm', false),
          fieldEntry(`${prefix} Company / Firm Type`, companyDetails.subType, false),
          ...(isSoleProp
            ? [
                fieldEntry(`${prefix} ${labels.signatoryLabel}`, signatoryName, false),
                fieldEntry(`${prefix} ${labels.entityNameLabel}`, entityName, false),
                fieldEntry(`${prefix} ${labels.panLabel}`, companyPan, false),
                fieldEntry(`${prefix} GSTIN Number`, companyDetails.gstin, true),
                fieldEntry(`${prefix} ${regMeta.label}`, companyDetails.regNumber, true),
                fieldEntry(`${prefix} ${labels.incDateLabel}`, incorporationDate, true),
                fieldEntry(`${prefix} Email Address`, email, false),
                fieldEntry(`${prefix} Mobile Number`, mobile, false),
                ...buildAddressAnnotatedFields(
                  `${prefix} ${labels.addressLabel}`,
                  registeredAddress,
                  addressDetails,
                  false
                )
              ]
            : [
                fieldEntry(`${prefix} ${labels.entityNameLabel}`, entityName, false),
                fieldEntry(`${prefix} ${regMeta.label}`, companyDetails.regNumber, !regMeta.required),
                fieldEntry(`${prefix} Company / Firm GSTIN Number`, companyDetails.gstin, !gstinRequired),
                fieldEntry(`${prefix} ${labels.panLabel}`, companyPan, false),
                fieldEntry(`${prefix} ${labels.incDateLabel}`, incorporationDate, true),
                fieldEntry(`${prefix} Official Company / Entity Email`, email, false),
                ...buildAddressAnnotatedFields(
                  `${prefix} ${labels.addressLabel}`,
                  registeredAddress,
                  addressDetails,
                  false
                ),
                fieldEntry(`${prefix} ${labels.signatoryLabel}`, signatoryName, false),
                fieldEntry(
                  `${prefix} Signatory Designation`,
                  designation === 'Other' ? customDesignation || 'Other' : designation,
                  false
                ),
                fieldEntry(`${prefix} Authorized Mobile Number`, mobile, false),
                fieldEntry(
                  `${prefix} Board Resolution / Auth Letter Date`,
                  companyDetails.authLetterDate,
                  !authDateMandatory
                ),
                fieldEntry(`${prefix} Authorization Ref No.`, companyDetails.authLetterRef, true)
              ]),
          checkboxEntry(
            `${prefix} Authorization Confirmation`,
            entityAuthConfirmed,
            false,
            `Agreed & Confirmed: ${ENTITY_AUTH_CONFIRM_LABEL}`
          )
        ];
      };

      const buildSignatoryCheckbox = () => {
        const copy = getSignatoryAuthorityCopy(firstPartyEntityType === 'Company');
        return checkboxEntry(
          `${copy.title} — ${copy.question}`,
          signatoryAuthorized,
          false,
          `Agreed & Confirmed: ${copy.checkboxLabel}`
        );
      };

      const formattedCustomTerms = customTerms
        .filter((t) => t.title.trim() || t.description.trim())
        .map((t, i) => `${i + 1}. ${t.title.trim() || 'Untitled'}: ${t.description.trim()}`)
        .join(' | ');

      const showEntityToggleOnPage2 =
        !isAddressProofForm &&
        !isNameChangeForm &&
        !isDobCorrectionForm &&
        !isLossOfDocumentForm &&
        !isAntiRaggingForm &&
        !isGapYearForm &&
        !isIncomeForm &&
        !isUnemploymentForm &&
        !isFirstChildForm &&
        !isSingleGirlChildForm;

      const hasPage3 = isAntiRaggingForm || isMinorGuardianFlow || !isUnilateral;

      const sections = [
        {
          pageNumber: 1,
          sectionTitle: 'Page 1: Document Type, Jurisdiction & Stamp Selection',
          fields: [
            ...(isUsedElectronicsForm
              ? [
                  fieldEntry('State / Union Territory Selection', selectedState, false),
                  fieldEntry('Type of Document', selectedDocTitle, false)
                ]
              : [
                  fieldEntry('Type of Document', selectedDocTitle, false),
                  fieldEntry('State / Union Territory Selection', selectedState, false)
                ]),
            fieldEntry('Stamp Paper Value', `₹${activeStampValue}`, false),
            fieldEntry(
              'Stamp Duty Paid By',
              paidBy === 'First Party'
                ? `First Party (${docConfig.firstPartyRole})`
                : paidBy === 'Second Party'
                ? `Second Party (${docConfig.secondPartyRole})`
                : '50-50% Shared Equally',
              false
            )
          ]
        },
        {
          pageNumber: 2,
          sectionTitle: `Page 2: 1st Party Details (${docConfig.firstPartyRole})`,
          fields:
            firstPartyEntityType === 'Company'
              ? buildCompanyPartyFields({
                  prefix: 'First Party',
                  companyDetails: firstPartyCompanyDetails,
                  entityName: firstPartyName,
                  signatoryName: firstPartySignatory,
                  designation: firstPartyDesignation,
                  customDesignation: firstPartyCustomDesignation,
                  incorporationDate: firstPartyAgeOrIncDate,
                  registeredAddress: firstPartyAddress,
                  addressDetails: firstPartyAddressDetails,
                  email: firstPartyEmail,
                  mobile: firstPartyMobile,
                  companyPan: firstPartyPan,
                  entityAuthConfirmed: firstPartyEntityAuthConfirmed
                })
              : [
                  ...(isFirstChildForm
                    ? [
                        fieldEntry('First Party Relation to First Child', firstChildRelation, false),
                        ...(firstChildRelation === 'Others'
                          ? [
                              fieldEntry(
                                'First Party Relation with Child',
                                firstChildOtherRelation,
                                false
                              )
                            ]
                          : [])
                      ]
                    : isSingleGirlChildForm
                    ? [
                        fieldEntry(
                          'First Party Relation to Girl Child',
                          singleGirlChildRelation,
                          false
                        ),
                        ...(singleGirlChildRelation === 'Others'
                          ? [
                              fieldEntry(
                                'First Party Relation with Girl Child',
                                singleGirlChildOtherRelation,
                                false
                              )
                            ]
                          : [])
                      ]
                    : showEntityToggleOnPage2
                    ? [fieldEntry('First Party Entity Type', firstPartyEntityType, false)]
                    : []),
                  fieldEntry(
                    isNameChangeForm
                      ? 'First Party Full Legal Name (Present Name)'
                      : 'First Party Full Legal Name',
                    firstPartyName,
                    false
                  ),
                  fieldEntry("First Party Father's / Husband's Name", firstPartyFatherName, false),
                  fieldEntry('First Party Age / Date of Birth', firstPartyAgeOrIncDate, false),
                  ...buildAddressAnnotatedFields(
                    'First Party',
                    firstPartyAddress,
                    firstPartyAddressDetails,
                    false
                  ),
                  fieldEntry('First Party Email Address', firstPartyEmail, false),
                  fieldEntry('First Party Mobile Number', firstPartyMobile, false),
                  ...(isMinorGuardianFlow
                    ? []
                    : [
                        fieldEntry(
                          'First Party PAN Card Number',
                          firstPartyPan,
                          effectiveFirstPartyPan !== 'mandatory'
                        )
                      ])
                ]
        },
        ...(hasPage3
          ? [
              {
                pageNumber: 3,
                sectionTitle: isAntiRaggingForm
                  ? 'Page 3: Affidavit Role & Parent / Guardian Details'
                  : isMinorGuardianFlow
                  ? 'Page 3: Parent / Lawful Guardian Details (Minor Applicant)'
                  : `Page 3: 2nd Party Details (${docConfig.secondPartyRole})`,
                fields: isAntiRaggingForm
                  ? (() => {
                      const roleFields = [
                        fieldEntry(
                          'Who is making this affidavit?',
                          antiRaggingRoleDetails.makerRole,
                          false
                        )
                      ];
                      if (antiRaggingRoleDetails.makerRole === 'As a parent or guardian') {
                        const pg = antiRaggingRoleDetails.parentGuardian;
                        const prefix =
                          pg.relation === 'Fathers'
                            ? "Father's"
                            : pg.relation === 'Mothers'
                            ? "Mother's"
                            : "Guardian's";
                        roleFields.push(
                          fieldEntry('Select Parents / Relationship', pg.relation, false),
                          ...(pg.relation === 'Guardian'
                            ? [fieldEntry('Relationship with Student', pg.customRelation, false)]
                            : []),
                          fieldEntry(`${prefix} Name`, pg.name, false),
                          fieldEntry(`${prefix} Date of Birth / Age`, pg.dobOrAge, false),
                          fieldEntry(`${prefix} Phone Number`, pg.phone, false),
                          fieldEntry(`${prefix} Email Address`, pg.email, false),
                          checkboxEntry(
                            'Same residential address of use',
                            pg.sameAddressAsStudent,
                            true,
                            'Confirmed: Same residential address as Student (auto-copied)'
                          ),
                          ...buildAddressAnnotatedFields(
                            `${prefix} Residential`,
                            pg.address,
                            pg.sameAddressAsStudent ? firstPartyAddressDetails : null,
                            false
                          ),
                          ...(isAntiRaggingMinorStudent
                            ? [
                                checkboxEntry(
                                  'Lawful Guardian Execution Declaration',
                                  antiRaggingRoleDetails.minorGuardianDeclared,
                                  false,
                                  `Agreed & Confirmed: ${ANTI_RAGGING_MINOR_DECLARE_TEXT}`
                                )
                              ]
                            : [])
                        );
                      }
                      return roleFields;
                    })()
                  : isMinorGuardianFlow
                  ? (() => {
                      const parentRole = minorGuardianDetails.selectedParent;
                      const activeParent =
                        parentRole === 'Mothers'
                          ? minorGuardianDetails.mother
                          : minorGuardianDetails.father;
                      const prefix = parentRole === 'Mothers' ? "Mother's" : "Father's";
                      return [
                        fieldEntry('Select Parents', parentRole, false),
                        fieldEntry(`${prefix} Name`, activeParent.name, false),
                        fieldEntry(`${prefix} Date of Birth`, activeParent.dob, false),
                        fieldEntry(`${prefix} Phone Number`, activeParent.phone, false),
                        fieldEntry(`${prefix} Email Address`, activeParent.email, false),
                        checkboxEntry(
                          'Same residential address of use',
                          activeParent.sameAddressAsMinor,
                          true,
                          'Confirmed: Same residential address as Minor (auto-copied)'
                        ),
                        ...buildAddressAnnotatedFields(
                          `${prefix} Residential`,
                          activeParent.address,
                          activeParent.sameAddressAsMinor ? firstPartyAddressDetails : null,
                          false
                        ),
                        fieldEntry(`${prefix} PAN Card Number`, activeParent.pan, false),
                        checkboxEntry(
                          'Lawful Guardian Execution Declaration',
                          minorGuardianDetails.guardianDeclared,
                          false,
                          `Agreed & Confirmed: ${MINOR_GUARDIAN_DECLARE_TEXT}`
                        )
                      ];
                    })()
                  : secondPartyEntityType === 'Company'
                  ? buildCompanyPartyFields({
                      prefix: 'Second Party',
                      companyDetails: secondPartyCompanyDetails,
                      entityName: secondPartyName,
                      signatoryName: secondPartySignatory,
                      designation: secondPartyDesignation,
                      customDesignation: secondPartyCustomDesignation,
                      incorporationDate: secondPartyAgeOrIncDate,
                      registeredAddress: secondPartyAddress,
                      addressDetails: secondPartyAddressDetails,
                      email: secondPartyEmail,
                      mobile: secondPartyMobile,
                      companyPan: secondPartyPan,
                      entityAuthConfirmed: secondPartyEntityAuthConfirmed
                    })
                  : [
                      fieldEntry('Second Party Entity Type', secondPartyEntityType, false),
                      fieldEntry('Second Party Full Legal Name', secondPartyName, false),
                      fieldEntry("Second Party Father's / Husband's Name", secondPartyFatherName, false),
                      fieldEntry('Second Party Age / Date of Birth', secondPartyAgeOrIncDate, false),
                      ...buildAddressAnnotatedFields(
                        'Second Party',
                        secondPartyAddress,
                        secondPartyAddressDetails,
                        false
                      ),
                      fieldEntry('Second Party Email Address', secondPartyEmail, false),
                      fieldEntry('Second Party Mobile Number', secondPartyMobile, false),
                      fieldEntry(
                        'Second Party PAN Card Number',
                        secondPartyPan,
                        effectiveSecondPartyPan !== 'mandatory'
                      )
                    ]
              }
            ]
          : []),
        {
          pageNumber: 4,
          sectionTitle: 'Page 4: Core Legal Scope & Custom Terms',
          fields: [
            ...(isContentRightsForm
            ? [
                fieldEntry(
                  'Nature of Content',
                  contentRightsDetails.natureOfContent === 'Others'
                    ? `Others: ${contentRightsDetails.natureOfContentCustom}`
                    : contentRightsDetails.natureOfContent,
                  false
                ),
                fieldEntry('Content Title', contentRightsDetails.contentTitle, true),
                fieldEntry('Content Description', contentRightsDetails.contentDescription, true),
                fieldEntry(
                  'Type of Rights Granted',
                  contentRightsDetails.rightsGrantedType === 'full_ownership'
                    ? 'Full ownership forever (Buyer becomes the owner)'
                    : contentRightsDetails.rightsGrantedType === 'exclusive_timed'
                    ? `Only buyer can use it for ${contentRightsDetails.exclusiveNumber} ${contentRightsDetails.exclusiveUnit} time (Exclusive)`
                    : 'Buyer and other people can also use it (Non-Exclusive)',
                  false
                ),
                fieldEntry('Right to Modify', contentRightsDetails.rightToModify, false),
                fieldEntry(
                  'Total Payment / Fee Amount (₹)',
                  contentRightsDetails.paymentAmount ? `₹${contentRightsDetails.paymentAmount}` : '',
                  true
                ),
                fieldEntry('How will the payment be made?', contentRightsDetails.paymentMadeHow, false),
                fieldEntry(
                  'When should the payment be cleared?',
                  contentRightsDetails.paymentClearedWhen === 'immediate'
                    ? 'Immediately on delivery'
                    : contentRightsDetails.paymentClearedWhen === 'within'
                    ? `Within ${contentRightsDetails.paymentClearedNumber} ${contentRightsDetails.paymentClearedUnit} of delivery`
                    : `Custom: ${contentRightsDetails.paymentClearedCustom}`,
                  false
                ),
                fieldEntry('Taxes / GST', contentRightsDetails.taxesIncluded, false),
                fieldEntry('Late Fees Applicable', contentRightsDetails.hasLateFee, false),
                ...(contentRightsDetails.hasLateFee === 'Yes'
                  ? [
                      fieldEntry(
                        'Grace Days Before Late Fees Start',
                        `${contentRightsDetails.lateFeeGraceNumber} ${contentRightsDetails.lateFeeGraceUnit}`,
                        false
                      ),
                      fieldEntry(
                        'Late Fee Charge',
                        contentRightsDetails.lateFeeType === 'Fixed'
                          ? `Fixed: ₹${contentRightsDetails.lateFeeFixedAmount}`
                          : `Percentage: ${contentRightsDetails.lateFeePercentValue}% ${contentRightsDetails.lateFeePercentPeriod}`,
                        false
                      )
                    ]
                  : []),
                fieldEntry('Originality and Third Party Claim', contentRightsDetails.originalityClaim, false),
                fieldEntry('Content Format and File Proof (Content Link)', contentRightsDetails.contentLink, true),
                fieldEntry('Usage / Platform Limit', contentRightsDetails.usagePlatforms.join(', '), false),
                fieldEntry(
                  'Time Period / Validity',
                  contentRightsDetails.usageTimePeriod === 'Custom'
                    ? `Custom: ${contentRightsDetails.usageTimePeriodCustom}`
                    : contentRightsDetails.usageTimePeriod,
                  false
                ),
                fieldEntry('Reuse / Release Restriction', contentRightsDetails.reuseRestriction, false),
                fieldEntry('Take Down / Removal if Dispute Happens', contentRightsDetails.takeDownOnDispute, false),
                fieldEntry('Creator Name Credit', contentRightsDetails.creatorNameCredit, false),
                fieldEntry('Confidentiality / Project Privacy', contentRightsDetails.confidentiality, false),
                fieldEntry('Agreement Validity', formatAgreementValidity(contentRightsDetails.agreementValidity), false),
                fieldEntry(
                  'Termination / Cancellation Notice',
                  contentRightsDetails.terminationNoticeType === 'immediate'
                    ? 'Immediate'
                    : contentRightsDetails.terminationNoticeType === '7_days'
                    ? '7 days notice'
                    : `${contentRightsDetails.terminationNoticeNumber} ${contentRightsDetails.terminationNoticeUnit} notice`,
                  false
                ),
                buildSignatoryCheckbox(),
                fieldEntry('Custom Terms Added', formattedCustomTerms, true)
              ]
            : isCopyrightTransferForm
            ? [
                fieldEntry(
                  'Content Type',
                  copyrightTransferDetails.contentType === 'Other'
                    ? `Other: ${copyrightTransferDetails.contentTypeCustom}`
                    : copyrightTransferDetails.contentType,
                  false
                ),
                fieldEntry('Work Title', copyrightTransferDetails.workTitle, true),
                fieldEntry('Project Name', copyrightTransferDetails.projectName, true),
                fieldEntry('Description (Short Summary)', copyrightTransferDetails.workDescription, true),
                fieldEntry('Content Link', copyrightTransferDetails.contentLink, true),
                fieldEntry(
                  'Transfer Scope and Type',
                  copyrightTransferDetails.transferScope === 'complete_forever'
                    ? 'Complete transfer forever (Full rights move to the buyer)'
                    : copyrightTransferDetails.transferScope === 'specific_period'
                    ? `Transfer for a specific time period: ${copyrightTransferDetails.transferPeriodNumber} ${copyrightTransferDetails.transferPeriodUnit}`
                    : `Transfer only for specific uses or platform: ${copyrightTransferDetails.transferSpecificUses}`,
                  false
                ),
                fieldEntry(
                  'Past Use / Prior Publication',
                  copyrightTransferDetails.pastUseStatus === 'new_unpublished'
                    ? 'No, it is completely new and unpublished'
                    : `Yes, it was published earlier (${copyrightTransferDetails.pastUseDetails})`,
                  false
                ),
                fieldEntry('When Does Transfer Take Effect?', copyrightTransferDetails.transferEffectTiming, false),
                fieldEntry('Raw / Source File', copyrightTransferDetails.rawSourceFile, false),
                fieldEntry('Editing, Changes and Re-transfer', copyrightTransferDetails.editingAndRetransfer, false),
                fieldEntry('Name Mention', copyrightTransferDetails.nameMention, false),
                fieldEntry(
                  'Total Payment / Fee Amount (₹)',
                  copyrightTransferDetails.paymentAmount ? `₹${copyrightTransferDetails.paymentAmount}` : '',
                  true
                ),
                fieldEntry('How will the payment be made?', copyrightTransferDetails.paymentMadeHow, false),
                fieldEntry(
                  'When should the payment be cleared?',
                  copyrightTransferDetails.paymentClearedWhen === 'immediate'
                    ? 'Immediately on delivery'
                    : copyrightTransferDetails.paymentClearedWhen === 'within'
                    ? `Within ${copyrightTransferDetails.paymentClearedNumber} ${copyrightTransferDetails.paymentClearedUnit} of delivery`
                    : `Custom: ${copyrightTransferDetails.paymentClearedCustom}`,
                  false
                ),
                fieldEntry('Taxes / GST', copyrightTransferDetails.taxesIncluded, false),
                fieldEntry('Late Fees Applicable', copyrightTransferDetails.hasLateFee, false),
                ...(copyrightTransferDetails.hasLateFee === 'Yes'
                  ? [
                      fieldEntry(
                        'Grace Days Before Late Fees Start',
                        `${copyrightTransferDetails.lateFeeGraceNumber} ${copyrightTransferDetails.lateFeeGraceUnit}`,
                        false
                      ),
                      fieldEntry(
                        'Late Fee Charge',
                        copyrightTransferDetails.lateFeeType === 'Fixed'
                          ? `Fixed: ₹${copyrightTransferDetails.lateFeeFixedAmount}`
                          : `Percentage: ${copyrightTransferDetails.lateFeePercentValue}% ${copyrightTransferDetails.lateFeePercentPeriod}`,
                        false
                      )
                    ]
                  : []),
                fieldEntry('Originality and Third Party Claim', copyrightTransferDetails.originalityClaim, false),
                fieldEntry('AI Generated Content Disclosure', copyrightTransferDetails.aiDisclosure, false),
                fieldEntry('Existing Commitments / Conflict', copyrightTransferDetails.existingCommitments, false),
                fieldEntry(
                  'Delivery Proof / Acceptance',
                  copyrightTransferDetails.deliveryAcceptance === 'on_delivery'
                    ? 'As soon as files are delivered'
                    : copyrightTransferDetails.deliveryAcceptance === 'within_days'
                    ? `Within ${copyrightTransferDetails.deliveryAcceptanceDays} days unless objected`
                    : 'Only after written confirmation from the buyer',
                  false
                ),
                fieldEntry('Refund / Cancellation if Work is Not Done', copyrightTransferDetails.refundCancellation, false),
                fieldEntry('Moral / Respectful Use Condition', copyrightTransferDetails.moralRespectfulUse, false),
                fieldEntry('Confidentiality / Project Privacy', copyrightTransferDetails.confidentiality, false),
                fieldEntry('Agreement Validity', formatAgreementValidity(copyrightTransferDetails.agreementValidity), false),
                buildSignatoryCheckbox(),
                fieldEntry('Custom Terms Added', formattedCustomTerms, true)
              ]
            : isCreatorSponsorshipForm
            ? [
                fieldEntry(
                  'What work need to be done',
                  creatorDetails.workType === 'Custom / Other'
                    ? `Custom / Other: ${creatorDetails.workTypeCustom}`
                    : creatorDetails.workType,
                  false
                ),
                fieldEntry('Describe your work or video', creatorDetails.workDescription, true),
                fieldEntry(
                  'How much is the total payment?',
                  creatorDetails.totalPayment ? `₹${creatorDetails.totalPayment}` : '',
                  false
                ),
                checkboxEntry(
                  'Add extra GST?',
                  creatorDetails.addExtraGst,
                  true,
                  creatorDetails.addExtraGst
                    ? `Agreed & Confirmed: Add extra GST (${creatorDetails.gstRate})`
                    : ''
                ),
                fieldEntry(
                  'Payment receive',
                  creatorDetails.paymentReceive === 'Custom'
                    ? `Custom: ${creatorDetails.paymentReceiveCustom}`
                    : creatorDetails.paymentReceive,
                  false
                ),
                fieldEntry(
                  'Validity of live video',
                  creatorDetails.liveVideoValidity === 'Custom'
                    ? `Custom: ${creatorDetails.liveVideoCustomNumber} ${creatorDetails.liveVideoCustomUnit}`
                    : creatorDetails.liveVideoValidity,
                  false
                ),
                fieldEntry(
                  'Platform',
                  creatorDetails.platforms
                    .map((p) =>
                      p === 'Custom / Other' && creatorDetails.platformCustom.trim()
                        ? `Custom / Other: ${creatorDetails.platformCustom.trim()}`
                        : p
                    )
                    .join(', '),
                  false
                ),
                fieldEntry(
                  'Territory',
                  creatorDetails.territory === 'Specific State / City Only'
                    ? `Specific State / City Only: ${creatorDetails.territorySpecific}`
                    : creatorDetails.territory,
                  false
                ),
                fieldEntry('Cancelling the Agreement', creatorDetails.cancellingAgreement, false),
                fieldEntry('Content Approval', creatorDetails.contentApproval, false),
                fieldEntry(
                  'Exclusivity / Competitor',
                  creatorDetails.exclusivityOption === 'yes'
                    ? 'Yes, creator can work with anyone anytime'
                    : `No, creator cannot promote competing brand during ${creatorDetails.exclusivityNumber} ${creatorDetails.exclusivityUnit} and after the campaign`,
                  false
                ),
                fieldEntry('Usage Rights / Paid Ads', creatorDetails.usageRightsPaidAds, false),
                fieldEntry(
                  'Video Modification',
                  creatorDetails.videoModificationOption === 'unlimited'
                    ? 'Unlimited'
                    : `Maximum ${creatorDetails.videoModificationCount} edits`,
                  false
                ),
                fieldEntry('Breach of Contract and Penalties', creatorDetails.breachPenalty, false),
                fieldEntry(
                  'Legal Problems or Copyright Problem — Who is Responsible?',
                  creatorDetails.legalCopyrightResponsibility,
                  false
                ),
                fieldEntry('Late Payment Fees', creatorDetails.latePayment.hasLateFee, false),
                ...(creatorDetails.latePayment.hasLateFee === 'Yes'
                  ? [
                      fieldEntry(
                        'Grace Period',
                        `${creatorDetails.latePayment.lateFeeGraceNumber} ${creatorDetails.latePayment.lateFeeGraceUnit}`,
                        false
                      ),
                      fieldEntry(
                        'Late Fee Charge',
                        creatorDetails.latePayment.lateFeeType === 'Fixed'
                          ? `Fixed: ₹${creatorDetails.latePayment.lateFeeFixedAmount}`
                          : `Percentage: ${creatorDetails.latePayment.lateFeePercentValue}% ${creatorDetails.latePayment.lateFeePercentPeriod}`,
                        false
                      )
                    ]
                  : []),
                fieldEntry('Agreement Validity', formatAgreementValidity(agreementValidity), false),
                buildSignatoryCheckbox(),
                fieldEntry('Custom Terms Added', formattedCustomTerms, true)
              ]
            : isFreelancerForm
            ? [
                fieldEntry(
                  'Work Type',
                  freelancerDetails.workKind === 'Other Work'
                    ? `Other Work: ${freelancerDetails.workKindCustom}`
                    : freelancerDetails.workKind,
                  false
                ),
                fieldEntry('What Work Will You Do', freelancerDetails.workTaskText, false),
                fieldEntry('Description', freelancerDetails.workDescription, true),
                fieldEntry('Finish & Delivery Time', `${freelancerDetails.finishNumber} ${freelancerDetails.finishUnit}`, false),
                fieldEntry('Extra Changes', freelancerDetails.extraChanges, false),
                fieldEntry(
                  'Total Agreed Fee (₹)',
                  freelancerDetails.paymentAmount ? `₹${freelancerDetails.paymentAmount}` : '',
                  true
                ),
                fieldEntry('Payment Method', freelancerDetails.paymentHow, false),
                fieldEntry(
                  'When Payment Comes',
                  freelancerDetails.paymentWhenType === 'before_start'
                    ? 'Before starting / at the start.'
                    : freelancerDetails.paymentWhenType === 'on_delivery'
                    ? 'When work is delivered.'
                    : `Within ${freelancerDetails.paymentWhenNumber} ${freelancerDetails.paymentWhenUnit} of getting the bill.`,
                  false
                ),
                fieldEntry('Taxes / GST', freelancerDetails.taxesOption, false),
                fieldEntry('Late Payment Fees', freelancerDetails.hasLateFee, false),
                ...(freelancerDetails.hasLateFee === 'Yes'
                  ? [
                      fieldEntry(
                        'Grace Period',
                        `${freelancerDetails.lateFeeGraceNumber} ${freelancerDetails.lateFeeGraceUnit}`,
                        false
                      ),
                      fieldEntry(
                        'Late Fee Charge',
                        freelancerDetails.lateFeeType === 'Fixed'
                          ? `Fixed: ₹${freelancerDetails.lateFeeFixedAmount}`
                          : `Percentage: ${freelancerDetails.lateFeePercentValue}% ${freelancerDetails.lateFeePercentPeriod}`,
                        false
                      )
                    ]
                  : []),
                fieldEntry('Who Owns the Work', freelancerDetails.workOwnership, false),
                fieldEntry(
                  'Canceling Notice Period',
                  freelancerDetails.cancelNoticeType === 'stop_immediately'
                    ? 'Stop right away.'
                    : freelancerDetails.cancelNoticeType === 'cannot_stop'
                    ? 'Cannot stop early.'
                    : `${freelancerDetails.cancelNoticeNumber} ${freelancerDetails.cancelNoticeUnit} notice.`,
                  false
                ),
                fieldEntry('Early Stop Money Rule', freelancerDetails.cancelMoneyRule, false),
                fieldEntry('Keep Things Private', freelancerDetails.keepPrivate, false),
                fieldEntry('Tools and Materials', freelancerDetails.toolsAndMaterials, false),
                fieldEntry('Extra Cost or Expenses', freelancerDetails.extraCostExpenses, false),
                fieldEntry('Work Completion Confirmation', freelancerDetails.workDoneConfirmation, false),
                fieldEntry('Agreement Validity', formatAgreementValidity(freelancerDetails.agreementValidity), false),
                buildSignatoryCheckbox(),
                fieldEntry('Has Own Rules?', freelancerDetails.hasOwnRules, false),
                ...(freelancerDetails.hasOwnRules === 'Yes'
                  ? [
                      fieldEntry(
                        'Your Own Rules List',
                        getEffectiveOwnRules(freelancerDetails)
                          .map((r, i) => `${i + 1}. ${r}`)
                          .join(' | '),
                        false
                      )
                    ]
                  : [])
              ]
            : isNdaForm
            ? [
                fieldEntry('Who Shares Secret Information?', ndaDetails.whoSharesSecret, false),
                fieldEntry(
                  'What is Secret (Categories)',
                  ndaDetails.secretCategories.join(', ') +
                    (ndaDetails.secretCategories.includes('Other Secret Information') && ndaDetails.secretOtherDetail
                      ? ` (${ndaDetails.secretOtherDetail})`
                      : ''),
                  false
                ),
                fieldEntry('Secret Topic', ndaDetails.secretTopicTitle, false),
                fieldEntry('Secret Project Description', ndaDetails.secretProjectDescription, false),
                fieldEntry(
                  'Why Secret Information is Shared',
                  ndaDetails.sharePurposeType === 'Other reason'
                    ? `Other reason: ${ndaDetails.sharePurposeOther}`
                    : ndaDetails.sharePurposeType,
                  false
                ),
                fieldEntry('Purpose Details', ndaDetails.sharePurposeDetails, false),
                fieldEntry('How Secret Information Must Be Handled', ndaDetails.handlingRules.join(' | '), false),
                fieldEntry('Extra Care Rules', ndaDetails.handlingExtraRules, true),
                fieldEntry('Share with Team or Staff', ndaDetails.shareWithTeam, false),
                fieldEntry('What is Not Secret?', ndaDetails.notSecretExclusions.join(' | '), false),
                fieldEntry('How long to hide secret information', formatNdaSecretDuration(ndaDetails), false),
                fieldEntry(
                  'Return or delete secret files',
                  ndaDetails.returnOrDeleteFiles === 'Custom'
                    ? `Custom: ${ndaDetails.returnOrDeleteCustom}`
                    : ndaDetails.returnOrDeleteFiles,
                  false
                ),
                fieldEntry(
                  'If NDA breaks',
                  ndaDetails.breachConsequence === 'Pay a fixed penalty amount'
                    ? `${ndaDetails.breachConsequence} (Fixed Penalty: ₹${ndaDetails.breachFixedPenaltyAmount})`
                    : ndaDetails.breachConsequence,
                  false
                ),
                fieldEntry('Official notice and proof', ndaDetails.officialNoticeMethod, false),
                ...(ndaDetails.officialNoticeMethod === 'Specific email or address for notice'
                  ? [fieldEntry('Specific Notice Address', ndaDetails.specificNoticeAddress, false)]
                  : []),
                fieldEntry('Only written terms and changes', ndaDetails.writtenTermsRules.join(' | '), false),
                fieldEntry('Agreement Validity', formatAgreementValidity(ndaDetails.agreementValidity), false),
                buildSignatoryCheckbox(),
                fieldEntry('Has Own Rules?', ndaDetails.hasOwnRules, false),
                ...(ndaDetails.hasOwnRules === 'Yes'
                  ? [
                      fieldEntry(
                        'Your Extra Rules List',
                        getEffectiveNdaOwnRules(ndaDetails)
                          .map((r, i) => `${i + 1}. ${r}`)
                          .join(' | '),
                        false
                      )
                    ]
                  : [])
              ]
            : isVideoAudioForm
            ? [
                fieldEntry('What video or audio is included?', videoAudioDetails.mediaTypes.join(', '), false),
                fieldEntry('Recording Details (Date, Place, Topic/Title)', videoAudioDetails.mediaDetails, false),
                fieldEntry(
                  'How it can be used?',
                  videoAudioDetails.usageTypes.join(', ') +
                    (videoAudioDetails.usageTypes.includes('Other uses') && videoAudioDetails.usageCustom
                      ? ` (${videoAudioDetails.usageCustom})`
                      : ''),
                  false
                ),
                fieldEntry(
                  'Where it can be used',
                  videoAudioDetails.territoryType === 'Specific country or region'
                    ? `Specific country or region: ${videoAudioDetails.territoryCustom}`
                    : videoAudioDetails.territoryType,
                  false
                ),
                fieldEntry('How long it can be used', formatVideoAudioDuration(videoAudioDetails), false),
                fieldEntry(
                  'Payment or free release',
                  videoAudioDetails.releasePaymentType === 'paid'
                    ? 'Paid release'
                    : 'Free release (no payment)',
                  false
                ),
                ...(videoAudioDetails.releasePaymentType === 'paid'
                  ? [
                      fieldEntry(
                        'Agreed Payment Amount (₹)',
                        videoAudioDetails.paymentAmount ? `₹${videoAudioDetails.paymentAmount}` : '',
                        false
                      ),
                      fieldEntry('When payment will be made', videoAudioDetails.paymentWhen, false),
                      fieldEntry('How payment will be counted as paid', videoAudioDetails.paymentCountedHow, false)
                    ]
                  : []),
                fieldEntry('Editing and changes', videoAudioDetails.editingAllowed, false),
                fieldEntry(
                  'Showing your name or identity',
                  videoAudioDetails.identityDisplay === 'Other'
                    ? `Other: ${videoAudioDetails.identityCustom}`
                    : videoAudioDetails.identityDisplay,
                  false
                ),
                fieldEntry('No claim or objection confirmation', videoAudioDetails.rightsConfirmChecks.join(' | '), false),
                fieldEntry('Official notice method', videoAudioDetails.officialNoticeMethod, false),
                fieldEntry('Written rules confirmation', videoAudioDetails.writtenRulesChecks.join(' | '), false),
                fieldEntry('Agreement Validity', formatAgreementValidity(videoAudioDetails.agreementValidity), false),
                buildSignatoryCheckbox(),
                fieldEntry('Has Own Rules?', videoAudioDetails.hasOwnRules, false),
                ...(videoAudioDetails.hasOwnRules === 'Yes'
                  ? [
                      fieldEntry(
                        'Your Extra Rules List',
                        getEffectiveVideoAudioOwnRules(videoAudioDetails)
                          .map((r, i) => `${i + 1}. ${r}`)
                          .join(' | '),
                        false
                      )
                    ]
                  : [])
              ]
            : isProprietorshipForm
            ? [
                fieldEntry('Deliverables & Scope of Work', proprietorshipDetails.declarationFacts, false),
                fieldEntry('Business / Proprietorship Name', proprietorshipDetails.businessName, true),
                fieldEntry(
                  'Financial Condition & Fees',
                  formatProprietorshipFinancialSummary(proprietorshipDetails),
                  false
                ),
                fieldEntry(
                  'Territory',
                  proprietorshipDetails.territory === 'Specific State / City'
                    ? `Specific State / City: ${proprietorshipDetails.territorySpecific}`
                    : proprietorshipDetails.territory,
                  false
                ),
                fieldEntry(
                  'Applicable Platform',
                  proprietorshipDetails.applicablePlatform === 'Specific website, app, or online'
                    ? `Specific website, app, or online: ${proprietorshipDetails.platformWebsiteOrApp}`
                    : proprietorshipDetails.applicablePlatform === 'Other platform or medium'
                    ? `Other platform or medium: ${proprietorshipDetails.platformOtherDetail}`
                    : proprietorshipDetails.applicablePlatform,
                  false
                ),
                fieldEntry('Cancel and Notice Period', formatProprietorshipCancelNotice(proprietorshipDetails), false),
                fieldEntry('Official Notice Method', proprietorshipDetails.officialNoticeMethod, false),
                fieldEntry('Only Written Rules & Changes', proprietorshipDetails.writtenRulesChecks.join(' | '), false),
                checkboxEntry(
                  'Declaration Truth Confirmation',
                  proprietorshipDetails.truthConfirmed,
                  false,
                  `Agreed & Confirmed: ${PROPRIETORSHIP_TRUTH_CONFIRM_LABEL}`
                ),
                checkboxEntry(
                  'Declaration Responsibility Confirmation',
                  proprietorshipDetails.responsibilityAccepted,
                  false,
                  `Agreed & Confirmed: ${PROPRIETORSHIP_RESPONSIBILITY_LABEL}`
                ),
                checkboxEntry(
                  'Extra Note',
                  proprietorshipDetails.hasExtraNote,
                  true,
                  'Confirmed: Extra Note included below'
                ),
                ...(proprietorshipDetails.hasExtraNote
                  ? [fieldEntry('Extra Note Details', proprietorshipDetails.extraNoteText, false)]
                  : []),
                fieldEntry(
                  'Declaration Validity',
                  formatAgreementValidity(proprietorshipDetails.declarationValidity),
                  false
                ),
                buildSignatoryCheckbox(),
                checkboxEntry(
                  'Sole Ownership / No Partners Declaration',
                  proprietorshipDetails.soleOwnershipDeclared,
                  false,
                  `Agreed & Confirmed: ${PROPRIETORSHIP_SOLE_OWNERSHIP_LABEL}`
                )
              ]
            : isFounderForm
            ? (() => {
                const founderBusinessMeta = getFounderBusinessTypeMetadata(founderDetails.businessType);
                return [
                  fieldEntry('Business Type', founderDetails.businessType, false),
                  fieldEntry('Business Structure', founderBusinessMeta.business_structure, false),
                  fieldEntry('Agreement Nature', founderBusinessMeta.agreement_nature, false),
                  fieldEntry('Name & Registered Status', founderDetails.nameRegisteredStatus, false),
                  ...(founderDetails.nameRegisteredStatus !==
                  'Not finalized yet — will decide the name later'
                    ? [fieldEntry('Business / Project Name', founderDetails.businessProjectName, false)]
                    : []),
                  fieldEntry('Business / Project Details', founderDetails.businessProjectDetails, false),
                  fieldEntry('Work / Product / Category', formatFounderWorkCategory(founderDetails), false),
                  fieldEntry('Where to Sell / Provide Service', formatFounderSellingTerritory(founderDetails), false),
                  fieldEntry('Ownership & Share Split', formatFounderSplitSummary(founderDetails), false),
                  fieldEntry('Founder Role', founderDetails.founderRoleDetails, false),
                  fieldEntry('Co-Founder Role', founderDetails.coFounderRoleDetails, false),
                  fieldEntry('Money, Investment & Expenses Mode', founderDetails.moneyContributionMode, false),
                  ...(founderDetails.moneyContributionMode === 'Both put in agreed money or share'
                    ? [
                        fieldEntry('Founder Money / Share (₹)', founderDetails.founderMoneyAmount, false),
                        fieldEntry('Co-Founder Money / Share (₹)', founderDetails.coFounderMoneyAmount, false),
                        fieldEntry('How Money Will Be Counted', founderDetails.moneyCountedMethods.join(', '), false),
                        fieldEntry('Added Money Treated As', formatFounderMoneyTreatment(founderDetails), false)
                      ]
                    : founderDetails.moneyContributionMode === 'One puts money, other puts work / time'
                    ? [
                        fieldEntry('Who Puts Money', founderDetails.whoPutsMoney, false),
                        fieldEntry('Amount (₹) & Work / Time Details', founderDetails.oneMoneyOtherWorkDetails, false),
                        fieldEntry('Added Money Treated As', formatFounderMoneyTreatment(founderDetails), false)
                      ]
                    : [fieldEntry('Expense Share / Investment Condition', founderDetails.expenseShareCondition, false)]),
                  fieldEntry('Leaving or Exit Rule', formatFounderExitRuleSummary(founderDetails), false),
                  fieldEntry('Removing a Founder for No Work or Breach', founderDetails.founderRemovalRule, false),
                  fieldEntry('Time Commitment & Competing Work', founderDetails.timeCommitmentRule, false),
                  fieldEntry(
                    'Big Decisions & Spending Approval',
                    founderDetails.bigDecisionRulesSelected.join(' | '),
                    false
                  ),
                  fieldEntry('Amount / Decision Limit', founderDetails.spendingLimitDecisionDetails, true),
                  checkboxEntry(
                    'Confidentiality — Keep Business Information Private',
                    founderDetails.confidentialityKeepPrivate,
                    false,
                    `Agreed & Confirmed: ${FOUNDER_CONFIDENTIALITY_KEEP_PRIVATE_LABEL}`
                  ),
                  checkboxEntry(
                    'Confidentiality — No Sharing or Misuse of Business Secrets',
                    founderDetails.confidentialityNoMisuse,
                    false,
                    `Agreed & Confirmed: ${FOUNDER_CONFIDENTIALITY_NO_MISUSE_LABEL}`
                  ),
                  ...(founderDetails.hasConfidentialityExtra
                    ? [fieldEntry('Confidentiality Extra Details', founderDetails.confidentialityExtraDetails, true)]
                    : []),
                  fieldEntry('Handling Dispute', founderDetails.disputeResolutionMethod, false),
                  fieldEntry('Only Written Rules & Amendments', founderDetails.writtenRulesChecks.join(' | '), false),
                  fieldEntry('Official Notice Method', founderDetails.officialNoticeMethod, false),
                  fieldEntry('Agreement Validity', formatAgreementValidity(founderDetails.agreementValidity), false),
                  buildSignatoryCheckbox(),
                  fieldEntry('Custom Terms Added', formattedCustomTerms, true)
                ];
              })()
            : isEquipmentLeaseForm
            ? [
                fieldEntry('Lease Period (Max 11 Months)', equipmentLeaseDetails.leasePeriod, false),
                fieldEntry('Equipment / Machinery Type', equipmentLeaseDetails.equipmentType, false),
                fieldEntry('Main Work / Function', equipmentLeaseDetails.mainWorkFunction, false),
                fieldEntry(
                  'Vehicle / Registration / Serial / Model Number',
                  equipmentLeaseDetails.serialModelNumber,
                  false
                ),
                fieldEntry(
                  'Other Identification Marks / Accessories',
                  equipmentLeaseDetails.otherMarksAccessories,
                  true
                ),
                fieldEntry('Number of Units / Quantity', equipmentLeaseDetails.quantityUnits, false),
                fieldEntry(
                  'Condition at Handover',
                  equipmentLeaseDetails.conditionAtHandover === 'Used / Running Condition'
                    ? `Used / Running Condition — ${equipmentLeaseDetails.conditionUsedExplain}`
                    : equipmentLeaseDetails.conditionAtHandover === 'Needs Repair / As Is'
                    ? `Needs Repair / As Is — ${equipmentLeaseDetails.conditionRepairExplain}`
                    : equipmentLeaseDetails.conditionAtHandover,
                  false
                ),
                fieldEntry('Purpose of Lease / Allowed Work', equipmentLeaseDetails.allowedWorkPurpose, false),
                fieldEntry('Which work is not allowed?', equipmentLeaseDetails.disallowedWork, false),
                fieldEntry('Lease Start Date', equipmentLeaseDetails.leaseStartDate, false),
                fieldEntry('Location / Site Area', equipmentLeaseDetails.locationSiteArea, false),
                ...(equipmentLeaseDetails.rentMode === 'fixed_periodic'
                  ? [
                      fieldEntry('Lease Rent Mode', 'Fixed Amount per Day / Week / Month / Year', false),
                      fieldEntry('Rent Amount (₹)', `₹${equipmentLeaseDetails.fixedRentAmount}`, false),
                      fieldEntry('Payment Cycle', equipmentLeaseDetails.fixedRentPeriod, false),
                      fieldEntry(
                        'How will payment be counted?',
                        equipmentLeaseDetails.rentPaymentCountedHow.join(' | '),
                        false
                      )
                    ]
                  : equipmentLeaseDetails.rentMode === 'lumpsum'
                  ? [
                      fieldEntry('Lease Rent Mode', 'Lumpsum / Project Based', false),
                      fieldEntry('Total Amount (₹)', `₹${equipmentLeaseDetails.lumpsumAmount}`, false),
                      fieldEntry('Payment Date', equipmentLeaseDetails.lumpsumPaymentDate, false),
                      fieldEntry(
                        'How will payment be counted?',
                        equipmentLeaseDetails.rentPaymentCountedHow.join(' | '),
                        false
                      )
                    ]
                  : [
                      fieldEntry('Lease Rent Mode', 'Free / No Rent', false),
                      fieldEntry('Condition for Rent-Free Use', equipmentLeaseDetails.freeRentCondition, true)
                    ]),
                fieldEntry(
                  'Security Deposit or Advance',
                  equipmentLeaseDetails.securityDepositType === 'none'
                    ? 'No Security Deposit or Advance'
                    : 'Yes, Amount Taken',
                  false
                ),
                ...(equipmentLeaseDetails.securityDepositType === 'yes_taken'
                  ? [
                      fieldEntry(
                        'Security Deposit Amount (₹)',
                        `₹${equipmentLeaseDetails.securityDepositAmount}`,
                        false
                      ),
                      fieldEntry(
                        'Deposit Return Rule',
                        equipmentLeaseDetails.depositRefundPolicy === 'Custom return condition'
                          ? `Custom return condition: ${equipmentLeaseDetails.depositRefundCustom}`
                          : equipmentLeaseDetails.depositRefundPolicy,
                        false
                      )
                    ]
                  : []),
                fieldEntry(
                  'Maintenance, Repair and Running Cost',
                  equipmentLeaseDetails.maintenanceResponsibility === 'Custom Arrangement'
                    ? `Custom (${equipmentLeaseDetails.maintenanceCustomParty}): ${equipmentLeaseDetails.maintenanceCustomDetail}`
                    : equipmentLeaseDetails.maintenanceResponsibility ===
                        'Owner handles major maintenance/repairs and User handles daily use/running cost' &&
                      equipmentLeaseDetails.maintenanceSpecialCondition.trim()
                    ? `${equipmentLeaseDetails.maintenanceResponsibility} | Special Condition: ${equipmentLeaseDetails.maintenanceSpecialCondition.trim()}`
                    : equipmentLeaseDetails.maintenanceResponsibility,
                  false
                ),
                fieldEntry(
                  'Damage, Loss or Theft Responsibility',
                  equipmentLeaseDetails.damageResponsibilities.join(' | ') +
                    (equipmentLeaseDetails.hasDamageExtraDetails &&
                    equipmentLeaseDetails.damageExtraDetails.trim()
                      ? ` | Extra details: ${equipmentLeaseDetails.damageExtraDetails.trim()}`
                      : ''),
                  false
                ),
                fieldEntry(
                  'No Sub-Leasing or Transfer to Others',
                  equipmentLeaseDetails.subLeaseRule === 'Allowed only with written consent of Owner'
                    ? `Allowed only with written consent of Owner (${equipmentLeaseDetails.subLeasePermissionCondition})`
                    : equipmentLeaseDetails.subLeaseRule,
                  false
                ),
                fieldEntry(
                  'Cancellation Notice Period',
                  `${equipmentLeaseDetails.cancelNoticeNumber} ${equipmentLeaseDetails.cancelNoticeUnit}`,
                  false
                ),
                fieldEntry(
                  'Return Condition',
                  equipmentLeaseDetails.returnConditions.join(' | ') +
                    (equipmentLeaseDetails.returnConditionNote.trim()
                      ? ` | Note: ${equipmentLeaseDetails.returnConditionNote.trim()}`
                      : ''),
                  false
                ),
                fieldEntry(
                  'Handling a Dispute',
                  equipmentLeaseDetails.disputeMethod ===
                    'As per courts / rules of the state or city where the agreement is made' &&
                    equipmentLeaseDetails.disputeCityState.trim()
                    ? `${equipmentLeaseDetails.disputeMethod} (${equipmentLeaseDetails.disputeCityState.trim()})`
                    : equipmentLeaseDetails.disputeMethod,
                  false
                ),
                fieldEntry('Only Written Rules', equipmentLeaseDetails.writtenRulesChecks.join(' | '), false),
                fieldEntry('Official Notice Methods', equipmentLeaseDetails.noticeMethods.join(' | '), false),
                fieldEntry(
                  'Agreement Validity',
                  formatAgreementValidity(equipmentLeaseDetails.agreementValidity),
                  false
                ),
                buildSignatoryCheckbox(),
                fieldEntry('Has Own Rules?', equipmentLeaseDetails.hasOwnRules, false),
                ...(equipmentLeaseDetails.hasOwnRules === 'Yes'
                  ? [
                      fieldEntry(
                        'Your Extra Rules List',
                        getEffectiveEquipmentLeaseOwnRules(equipmentLeaseDetails)
                          .map((r, i) => `${i + 1}. ${r}`)
                          .join(' | '),
                        false
                      )
                    ]
                  : [])
              ]
            : isDeclarationLetterForm
            ? [
                fieldEntry('Type of Declaration', formatDeclarationTypeLabel(declarationLetterDetails), false),
                fieldEntry('Full Declaration Detail', declarationLetterDetails.declarationFullDetail, false),
                fieldEntry('Start Date or Time Period', formatDeclarationPeriodSummary(declarationLetterDetails), false),
                fieldEntry(
                  'Application / Bill / Account / Reference Number',
                  declarationLetterDetails.referenceNumber,
                  true
                ),
                fieldEntry(
                  'Addressed To (Office / Bank / Department / Company / Person)',
                  declarationLetterDetails.addressedTo,
                  false
                ),
                fieldEntry('Exact Reason / Purpose', declarationLetterDetails.purposeReason, false),
                fieldEntry('Supporting Proof or Record', declarationLetterDetails.supportingProof, true),
                fieldEntry('Signing Capacity', declarationLetterDetails.signingCapacity, false),
                fieldEntry(
                  'Notice, Dispute, or Case Check',
                  declarationLetterDetails.disputeCheckChoice ===
                    'Yes, there is a notice, issue, or case'
                    ? `${declarationLetterDetails.disputeCheckChoice} (${declarationLetterDetails.disputeDetails})`
                    : declarationLetterDetails.disputeCheckChoice,
                  false
                ),
                fieldEntry('Signing State / UT', declarationLetterDetails.signingState, false),
                fieldEntry('Signing City / Place', declarationLetterDetails.signingCity, false),
                checkboxEntry(
                  'Declaration Truth & Signing Authority Confirmation',
                  declarationLetterDetails.confirmDeclarationAuthority,
                  false,
                  `Agreed & Confirmed: ${DECLARATION_AUTHORITY_CHECKBOX_TEXT}`
                ),
                checkboxEntry(
                  'Declaration Point — Free Will & Authority',
                  declarationLetterDetails.confirmFreeWill,
                  false,
                  `Agreed & Confirmed: ${DECLARATION_LETTER_CHECKBOXES.freeWill}`
                ),
                checkboxEntry(
                  'Declaration Point — True Facts & No Concealment',
                  declarationLetterDetails.confirmTrueFacts,
                  false,
                  `Agreed & Confirmed: ${DECLARATION_LETTER_CHECKBOXES.trueFacts}`
                ),
                checkboxEntry(
                  'Declaration Point — Duty to Update & Legal Liability',
                  declarationLetterDetails.confirmUpdateAndLiability,
                  false,
                  `Agreed & Confirmed: ${DECLARATION_LETTER_CHECKBOXES.updateAndLiability}`
                ),
                checkboxEntry(
                  'Declaration Point — Final Confirmation & Signature',
                  declarationLetterDetails.confirmFinalAgree,
                  false,
                  `Agreed & Confirmed: ${DECLARATION_LETTER_CHECKBOXES.finalAgree}`
                )
              ]
            : isOldVehicleDeclarationForm
            ? [
                fieldEntry('Role of Seller and Buyer', oldVehicleDeclarationDetails.partyRole, false),
                fieldEntry('Vehicle Number / RC No.', oldVehicleDeclarationDetails.vehicleNumber, false),
                fieldEntry('Chassis Number', oldVehicleDeclarationDetails.chassisNumber, false),
                fieldEntry('Engine Number', oldVehicleDeclarationDetails.engineNumber, false),
                fieldEntry('Brand, Model, Year & Color', oldVehicleDeclarationDetails.brandModelYearColor, false),
                fieldEntry(
                  'Agreed Price & Payment Status',
                  oldVehicleDeclarationDetails.agreedPriceAndPaymentStatus,
                  false
                ),
                fieldEntry(
                  'Handover Date, Time & Place',
                  oldVehicleDeclarationDetails.handoverDateTimePlace,
                  false
                ),
                fieldEntry(
                  'Liability & Handover Terms',
                  oldVehicleDeclarationDetails.liabilityAndHandoverTerms,
                  false
                ),
                fieldEntry(
                  'RTO, Papers, Insurance & Loan Details',
                  oldVehicleDeclarationDetails.rtoPapersInsuranceLoanDetails,
                  false
                ),
                fieldEntry(
                  'Vehicle Condition, Dues, and Case Check',
                  oldVehicleDeclarationDetails.conditionChoice ===
                    'Yes, there is a loan, tax due, fault, or case detail'
                    ? `${oldVehicleDeclarationDetails.conditionChoice} (${oldVehicleDeclarationDetails.conditionIssueDetails})`
                    : oldVehicleDeclarationDetails.conditionChoice,
                  false
                ),
                fieldEntry('City Where Signed', oldVehicleDeclarationDetails.cityWhereSigned, false),
                fieldEntry('City / Court Place for Disputes', oldVehicleDeclarationDetails.disputeCourtPlace, false),
                buildSignatoryCheckbox(),
                checkboxEntry(
                  'Vehicle Declaration — Pre & Post Handover Liability',
                  oldVehicleDeclarationDetails.confirmHandoverLiability,
                  false,
                  `Agreed & Confirmed: ${OLD_VEHICLE_DECLARATION_CHECKBOXES.handoverLiability}`
                ),
                checkboxEntry(
                  'Vehicle Declaration — RTO Transfer & Full Disclosure',
                  oldVehicleDeclarationDetails.confirmRtoAndNoHiding,
                  false,
                  `Agreed & Confirmed: ${OLD_VEHICLE_DECLARATION_CHECKBOXES.rtoAndNoHiding}`
                ),
                checkboxEntry(
                  'Vehicle Declaration — Breach & False Detail Liability',
                  oldVehicleDeclarationDetails.confirmBreachLiability,
                  false,
                  `Agreed & Confirmed: ${OLD_VEHICLE_DECLARATION_CHECKBOXES.breachLiability}`
                ),
                checkboxEntry(
                  'Vehicle Declaration — Final Confirmation & Signature',
                  oldVehicleDeclarationDetails.confirmFinalAgree,
                  false,
                  `Agreed & Confirmed: ${OLD_VEHICLE_DECLARATION_CHECKBOXES.finalAgree}`
                )
              ]
            : isUsedElectronicsForm
            ? (() => {
                const remBalance = computeRemainingBalanceAmount(usedElectronicsDetails);
                const isPartial =
                  usedElectronicsDetails.paymentStatus ===
                  'Partial advance paid, balance pending';
                const isPhoneOrTab = isPhoneOrTabletCategory(usedElectronicsDetails.gadgetCategory);
                return [
                  fieldEntry('Gadget Category', getEffectiveGadgetName(usedElectronicsDetails), false),
                  fieldEntry('Brand Name', getEffectiveBrandName(usedElectronicsDetails), false),
                  fieldEntry('Model Name & Variant', usedElectronicsDetails.modelNameAndVariant, false),
                  fieldEntry(
                    'Verified Functional Checkpoints',
                    usedElectronicsDetails.deviceCheckpoints.join(', '),
                    true
                  ),
                  fieldEntry('Serial Number', usedElectronicsDetails.serialNumber, isPhoneOrTab),
                  fieldEntry('IMEI Number', usedElectronicsDetails.imeiNumber, !isPhoneOrTab),
                  ...(isPhoneOrTab
                    ? [fieldEntry('Secondary IMEI (IMEI 2)', usedElectronicsDetails.secondaryImei, true)]
                    : []),
                  fieldEntry('Device Color', getEffectiveDeviceColor(usedElectronicsDetails), false),
                  fieldEntry(
                    'Physical & Working Condition',
                    usedElectronicsDetails.conditionDefectDetails.trim()
                      ? `${usedElectronicsDetails.physicalCondition} (${usedElectronicsDetails.conditionDefectDetails.trim()})`
                      : usedElectronicsDetails.physicalCondition,
                    false
                  ),
                  fieldEntry('Accessories Included', usedElectronicsDetails.accessoriesIncluded.join(', '), false),
                  fieldEntry('Device Ownership Origin', usedElectronicsDetails.ownershipOrigin, false),
                  fieldEntry('Original Purchase Invoice Status', usedElectronicsDetails.invoiceStatus, false),
                  fieldEntry('Active Loan / EMI / Finance Status', usedElectronicsDetails.loanEmiStatus, false),
                  fieldEntry('Account & Lock Removal Status', usedElectronicsDetails.accountLockStatus, false),
                  fieldEntry('Total Sale Amount (INR)', `₹${usedElectronicsDetails.totalSaleAmount}`, false),
                  fieldEntry('Payment Status', usedElectronicsDetails.paymentStatus, false),
                  ...(isPartial
                    ? [
                        fieldEntry('Advance Amount Paid (INR)', `₹${usedElectronicsDetails.advanceAmountPaid}`, false),
                        fieldEntry(
                          'Remaining Balance Due (INR)',
                          remBalance !== null ? `₹${remBalance}` : 'Pending',
                          false
                        ),
                        fieldEntry(
                          'Due Date of Remaining Balance',
                          usedElectronicsDetails.remainingBalanceDueDate,
                          false
                        )
                      ]
                    : []),
                  fieldEntry('Payment Method', usedElectronicsDetails.paymentMethod, false),
                  ...(needsTransactionReference(usedElectronicsDetails.paymentMethod)
                    ? [fieldEntry('Transaction ID / UTR Number', usedElectronicsDetails.transactionOrUtrId, true)]
                    : []),
                  fieldEntry('Handover & Agreement Date', usedElectronicsDetails.handoverDate, false),
                  fieldEntry('Handover City / Location', usedElectronicsDetails.handoverCity, false),
                  fieldEntry(
                    'Warranty & Return Policy',
                    formatUsedElectronicsWarrantyText(usedElectronicsDetails),
                    false
                  ),
                  checkboxEntry(
                    'Responsibility After Handover — Who holds legal responsibility once physical handover is completed?',
                    usedElectronicsDetails.responsibilityAfterHandoverConfirmed,
                    false,
                    `Agreed & Confirmed: ${USED_ELECTRONICS_RESPONSIBILITY_FIXED_LABEL}`
                  ),
                  buildSignatoryCheckbox(),
                  checkboxEntry(
                    "Electronics Declaration — Seller's Ownership & Non-Stolen Warranty",
                    usedElectronicsDetails.confirmOwnershipNonStolen,
                    false,
                    `Agreed & Confirmed: ${USED_ELECTRONICS_DECLARATION_CHECKBOXES.ownershipNonStolen}`
                  ),
                  checkboxEntry(
                    "Electronics Declaration — Buyer's Inspection & Satisfaction",
                    usedElectronicsDetails.confirmBuyerInspection,
                    false,
                    `Agreed & Confirmed: ${USED_ELECTRONICS_DECLARATION_CHECKBOXES.buyerInspection}`
                  ),
                  checkboxEntry(
                    'Electronics Declaration — Data & Privacy Clearance',
                    usedElectronicsDetails.confirmDataPrivacyClearance,
                    false,
                    `Agreed & Confirmed: ${USED_ELECTRONICS_DECLARATION_CHECKBOXES.dataPrivacyClearance}`
                  ),
                  checkboxEntry(
                    'Electronics Declaration — Platform Neutrality Clause',
                    usedElectronicsDetails.confirmPlatformNeutrality,
                    false,
                    `Agreed & Confirmed: ${USED_ELECTRONICS_DECLARATION_CHECKBOXES.platformNeutrality}`
                  )
                ];
              })()
            : isNameChangeForm
            ? [
                fieldEntry('New First Name', nameChangeDetails.newFirstName, false),
                fieldEntry('New Middle Name', nameChangeDetails.newMiddleName, true),
                fieldEntry('New Surname / Last Name', nameChangeDetails.newLastName, true),
                fieldEntry('Adopted Full Name', formatAdoptedFullName(nameChangeDetails), false),
                fieldEntry(
                  'Reason for Name Change',
                  nameChangeDetails.reasonForChange === 'Other Reason' &&
                    nameChangeDetails.reasonOtherDetail.trim()
                    ? `Other Reason: ${nameChangeDetails.reasonOtherDetail.trim()}`
                    : nameChangeDetails.reasonForChange,
                  false
                ),
                fieldEntry(
                  'Proof Document Name',
                  nameChangeDetails.proofDocumentType === CUSTOM_DOCUMENT_OPTION
                    ? nameChangeDetails.proofDocumentName
                    : nameChangeDetails.proofDocumentType || nameChangeDetails.proofDocumentName,
                  false
                ),
                fieldEntry(
                  'ID / Document Type and Number',
                  formatDocumentEntryValue(
                    nameChangeDetails.proofDocumentType === CUSTOM_DOCUMENT_OPTION
                      ? nameChangeDetails.proofDocumentName
                      : nameChangeDetails.proofDocumentType || nameChangeDetails.proofDocumentName,
                    {
                      number: nameChangeDetails.existingIdTypeAndNumber,
                      expiry: nameChangeDetails.existingCardExpiry
                    }
                  ) || nameChangeDetails.existingIdTypeAndNumber,
                  false
                ),
                fieldEntry(
                  'Supporting Document Details (Point-by-Point)',
                  nameChangeDetails.proofDetails,
                  false
                ),
                fieldEntry('Where Name Will Be Updated', nameChangeDetails.whereNameWillBeUpdated, true),
                fieldEntry('Wrong / Defective First Name', nameChangeDetails.wrongFirstName, false),
                fieldEntry('Wrong / Defective Middle Name', nameChangeDetails.wrongMiddleName, true),
                fieldEntry('Wrong / Defective Last Name', nameChangeDetails.wrongLastName, true),
                fieldEntry('Wrong / Defective Full Name', formatWrongFullName(nameChangeDetails), false),
                fieldEntry(
                  'Document(s) to Correct',
                  formatDocumentsToCorrectSummary(nameChangeDetails),
                  true
                ),
                fieldEntry(
                  'Purpose of Affidavit',
                  nameChangeDetails.purposeOfAffidavit ===
                    'Specific Purpose / Gazette / Publication / Other' &&
                    nameChangeDetails.purposeSpecificDetail.trim()
                    ? `${nameChangeDetails.purposeOfAffidavit}: ${nameChangeDetails.purposeSpecificDetail.trim()}`
                    : nameChangeDetails.purposeOfAffidavit,
                  false
                ),
                fieldEntry('Newspaper or Official Notice', nameChangeDetails.newspaperNoticeChoice, false),
                ...(nameChangeDetails.newspaperNoticeChoice ===
                'Yes, I will publish it in a newspaper or official notice if required.'
                  ? [fieldEntry('Newspaper / Notice Detail', nameChangeDetails.newspaperNoticeDetail, true)]
                  : []),
                checkboxEntry(
                  'Name Change Declaration — Good Faith & No Fraud',
                  nameChangeDetails.confirmGoodFaithNoFraud,
                  false,
                  `Agreed & Confirmed: ${NAME_CHANGE_DECLARATION_POINTS.goodFaith}`
                ),
                checkboxEntry(
                  'Name Change Declaration — Same Person Identity',
                  nameChangeDetails.confirmSamePerson,
                  false,
                  `Agreed & Confirmed: ${NAME_CHANGE_DECLARATION_POINTS.samePerson}`
                ),
                checkboxEntry(
                  'Name Change Declaration — Renounce Former Name',
                  nameChangeDetails.confirmRenounceFormerName,
                  false,
                  `Agreed & Confirmed: ${NAME_CHANGE_DECLARATION_POINTS.renounceFormer}`
                ),
                checkboxEntry(
                  'Name Change Declaration — True Information & Agreement',
                  nameChangeDetails.confirmTrueAndAgreeTerms,
                  false,
                  `Agreed & Confirmed: ${NAME_CHANGE_DECLARATION_POINTS.trueAndAgree}`
                ),
                fieldEntry('Verification Place (State / UT)', nameChangeDetails.verificationState, false),
                fieldEntry('Verification Place (City / Place)', nameChangeDetails.verificationCity, false)
              ]
            : isAddressProofForm
            ? [
                fieldEntry('ID or Document Name (Wrong Address)', addressProofDetails.wrongDocName, false),
                fieldEntry('ID or Document Number (Wrong Address)', addressProofDetails.wrongDocNumber, false),
                fieldEntry(
                  'Where Will You Submit This? (Office / Bank / Dept)',
                  addressProofDetails.submitOfficeBankName,
                  true
                ),
                fieldEntry(
                  'Wrong or Old Address Input Mode',
                  addressProofDetails.wrongAddressMode === 'direct_type'
                    ? 'Direct Type Address'
                    : 'Step by Step Address',
                  false
                ),
                ...(addressProofDetails.wrongAddressMode === 'direct_type'
                  ? [fieldEntry('Wrong or Old Full Address', addressProofDetails.wrongAddressDirectText, false)]
                  : buildAddressAnnotatedFields(
                      'Wrong or Old',
                      addressProofDetails.wrongAddressStepText,
                      addressProofDetails.wrongAddressStepDetails,
                      false
                    )),
                fieldEntry(
                  'Correct Address Input Mode',
                  addressProofDetails.correctAddressMode === 'direct_type'
                    ? 'Direct Type Address'
                    : 'Step by Step Address',
                  false
                ),
                ...(addressProofDetails.correctAddressMode === 'direct_type'
                  ? [fieldEntry('Correct Full Address', addressProofDetails.correctAddressDirectText, false)]
                  : buildAddressAnnotatedFields(
                      'Correct',
                      addressProofDetails.correctAddressStepText,
                      addressProofDetails.correctAddressStepDetails,
                      false
                    )),
                checkboxEntry(
                  'Proof of Correct Address — ID Card (Aadhaar / Voter ID / Passport / Driving Licence)',
                  addressProofDetails.hasIdCardProof,
                  true,
                  'Confirmed: ID Card proof selected (details provided below)'
                ),
                ...(addressProofDetails.hasIdCardProof
                  ? [
                      fieldEntry('ID Card Document Name / Details', addressProofDetails.idCardProofDetails, false),
                      fieldEntry('ID Card Document / Identification Number', addressProofDetails.idCardProofNumber, false)
                    ]
                  : []),
                checkboxEntry(
                  'Proof of Correct Address — Bills or Agreements (Electricity / Water / Gas / Rent Agreement / Property Paper)',
                  addressProofDetails.hasBillOrAgreementProof,
                  true,
                  'Confirmed: Bills or Agreements proof selected (details provided below)'
                ),
                ...(addressProofDetails.hasBillOrAgreementProof
                  ? [
                      fieldEntry('Bills or Agreements Proof Details', addressProofDetails.billOrAgreementDetails, true),
                      fieldEntry(
                        'Bills or Agreements Document / Account / Consumer Number',
                        addressProofDetails.billOrAgreementNumber,
                        false
                      )
                    ]
                  : []),
                checkboxEntry(
                  'Proof of Correct Address — Other Address Proof',
                  addressProofDetails.hasOtherAddressProof,
                  true,
                  'Confirmed: Other Address Proof selected (details provided below)'
                ),
                ...(addressProofDetails.hasOtherAddressProof
                  ? [
                      fieldEntry('Other Proof Name & Details', addressProofDetails.otherAddressProofDetails, false),
                      fieldEntry(
                        'Other Proof Document / Identification Number',
                        addressProofDetails.otherAddressProofNumber,
                        false
                      )
                    ]
                  : []),
                fieldEntry(
                  'Reason for Address Change',
                  addressProofDetails.reasonForChange === 'Other Reason' &&
                    addressProofDetails.reasonOtherDetail.trim()
                    ? `Other Reason: ${addressProofDetails.reasonOtherDetail.trim()}`
                    : addressProofDetails.reasonForChange,
                  false
                ),
                checkboxEntry(
                  'Address Proof Declaration — Honest Use & No Fraud',
                  addressProofDetails.confirmHonestUse,
                  false,
                  `Agreed & Confirmed: ${ADDRESS_PROOF_DECLARATION_POINTS.honestUse}`
                ),
                checkboxEntry(
                  'Address Proof Declaration — Same Person Identity',
                  addressProofDetails.confirmSamePerson,
                  false,
                  `Agreed & Confirmed: ${ADDRESS_PROOF_DECLARATION_POINTS.samePerson}`
                ),
                checkboxEntry(
                  'Address Proof Declaration — True Details & Agreement',
                  addressProofDetails.confirmTrueAndAgree,
                  false,
                  `Agreed & Confirmed: ${ADDRESS_PROOF_DECLARATION_POINTS.trueAndAgree}`
                ),
                fieldEntry('Verification Place (State / UT)', addressProofDetails.verificationState, false),
                fieldEntry('Verification Place (City / Place)', addressProofDetails.verificationCity, false)
              ]
            : isDobCorrectionForm
            ? [
                fieldEntry('ID or Document Name (Wrong DOB)', dobCorrectionDetails.wrongDocName, false),
                fieldEntry('ID or Document Number (Wrong DOB)', dobCorrectionDetails.wrongDocNumber, false),
                fieldEntry(
                  'Where Will You Submit This? (Office / School / Sport / Bank / Dept)',
                  dobCorrectionDetails.submitOfficeOrDeptName,
                  true
                ),
                fieldEntry('Wrong Date of Birth', dobCorrectionDetails.wrongDob, false),
                fieldEntry('Correct Date of Birth', dobCorrectionDetails.correctDob, false),
                checkboxEntry(
                  'Proof of Real Date of Birth — Birth certificate or municipal record',
                  dobCorrectionDetails.hasBirthCertificateProof,
                  true,
                  'Confirmed: Birth certificate or municipal record proof selected (details provided below)'
                ),
                ...(dobCorrectionDetails.hasBirthCertificateProof
                  ? [
                      fieldEntry(
                        'Birth certificate / registration details',
                        dobCorrectionDetails.birthCertificateDetails,
                        false
                      ),
                      fieldEntry(
                        'Birth certificate specific number',
                        dobCorrectionDetails.birthCertificateNumber,
                        true
                      )
                    ]
                  : []),
                checkboxEntry(
                  'Proof of Real Date of Birth — School certificate / marksheet / passport / or government ID',
                  dobCorrectionDetails.hasSchoolOrGovtIdProof,
                  true,
                  'Confirmed: School certificate / marksheet / passport / government ID proof selected (details provided below)'
                ),
                ...(dobCorrectionDetails.hasSchoolOrGovtIdProof
                  ? [
                      fieldEntry('School / Govt ID document name', dobCorrectionDetails.schoolOrGovtDocName, false),
                      fieldEntry('School / Govt ID document number', dobCorrectionDetails.schoolOrGovtDocNumber, false)
                    ]
                  : []),
                checkboxEntry(
                  'Proof of Real Date of Birth — Other proof',
                  dobCorrectionDetails.hasOtherProof,
                  true,
                  'Confirmed: Other proof selected (details provided below)'
                ),
                ...(dobCorrectionDetails.hasOtherProof
                  ? [
                      fieldEntry('Other proof name', dobCorrectionDetails.otherProofName, false),
                      fieldEntry('Other proof detail', dobCorrectionDetails.otherProofDetail, false)
                    ]
                  : []),
                fieldEntry(
                  'Reason for wrong Date of Birth',
                  dobCorrectionDetails.reasonForWrongDob === 'Other reason' &&
                    dobCorrectionDetails.reasonOtherDetail.trim()
                    ? `Other reason: ${dobCorrectionDetails.reasonOtherDetail.trim()}`
                    : dobCorrectionDetails.reasonForWrongDob,
                  false
                ),
                fieldEntry(
                  'Purpose of Date of Birth change',
                  dobCorrectionDetails.purposes
                    .map((p) =>
                      p === 'Other reason' && dobCorrectionDetails.purposeOtherDetail.trim()
                        ? `Other reason: ${dobCorrectionDetails.purposeOtherDetail.trim()}`
                        : p
                    )
                    .join(' | '),
                  false
                ),
                fieldEntry('Important Note / Details (Authority Request)', dobCorrectionDetails.importantAuthorityNote, true),
                checkboxEntry(
                  'DOB Declaration — Same Person & No Unfair Benefit',
                  dobCorrectionDetails.confirmSamePersonAndNoCheat,
                  false,
                  `Agreed & Confirmed: ${DOB_CORRECTION_DECLARATION_POINTS.samePersonAndNoCheat}`
                ),
                checkboxEntry(
                  'DOB Declaration — No Hidden Record or Dispute',
                  dobCorrectionDetails.confirmNoHiddenDispute,
                  false,
                  `Agreed & Confirmed: ${DOB_CORRECTION_DECLARATION_POINTS.noHiddenDispute}`
                ),
                checkboxEntry(
                  'DOB Declaration — Permanently Give Up Wrong DOB',
                  dobCorrectionDetails.confirmGiveUpWrongDob,
                  false,
                  `Agreed & Confirmed: ${DOB_CORRECTION_DECLARATION_POINTS.giveUpWrongDob}`
                ),
                checkboxEntry(
                  'DOB Declaration — True Details & Agreement',
                  dobCorrectionDetails.confirmTrueAndAgree,
                  false,
                  `Agreed & Confirmed: ${DOB_CORRECTION_DECLARATION_POINTS.trueAndAgree}`
                ),
                fieldEntry('Verification City (State / UT)', dobCorrectionDetails.verificationState, false),
                fieldEntry('Verification City (City / Place)', dobCorrectionDetails.verificationCity, false)
              ]
            : isLossOfDocumentForm
            ? [
                fieldEntry(
                  'Number of Lost Documents',
                  String(lossOfDocumentDetails.documentCount || lossOfDocumentDetails.documents.length || 1),
                  false
                ),
                ...(lossOfDocumentDetails.documents.length > 1
                  ? lossOfDocumentDetails.documents.flatMap((doc, i) => [
                      fieldEntry(`1.${i + 1} Lost Document Name`, getResolvedLostDocName(doc), false),
                      fieldEntry(`1.${i + 1} Lost Document Number`, getFormattedLostDocNumber(doc), false),
                      fieldEntry(`1.${i + 1} Lost Document Details`, doc.documentDetails, false)
                    ])
                  : [
                      fieldEntry('Lost Document Name', lossOfDocumentDetails.lostDocumentName, false),
                      fieldEntry('Lost Document Number', lossOfDocumentDetails.lostDocumentNumber, false),
                      fieldEntry('Lost Document Details', lossOfDocumentDetails.lostDocumentDetails, false)
                    ]),
                fieldEntry('Date of Loss', lossOfDocumentDetails.dateOfLoss, false),
                fieldEntry('Lost Document Place', lossOfDocumentDetails.lostPlace, false),
                fieldEntry('How the Document Was Lost', lossOfDocumentDetails.howLostDescription, false),
                fieldEntry('Search and Police Report Status', lossOfDocumentDetails.searchAndPoliceStatus, false),
                ...(lossOfDocumentDetails.searchAndPoliceStatus === LOSS_POLICE_REPORT_OPTIONS[0]
                  ? [
                      fieldEntry(
                        'Police Station / NCR / Lost Report Reference',
                        lossOfDocumentDetails.policeReportReference,
                        true
                      )
                    ]
                  : lossOfDocumentDetails.searchAndPoliceStatus === LOSS_POLICE_REPORT_OPTIONS[1]
                  ? [fieldEntry('Search Reason or Note', lossOfDocumentDetails.searchReasonOrNote, true)]
                  : []),
                fieldEntry('Purpose of Affidavit', lossOfDocumentDetails.purposes.join(' | '), false),
                fieldEntry(
                  'Office, Bank, School, or Department Name',
                  lossOfDocumentDetails.officeBankSchoolDeptName,
                  false
                ),
                fieldEntry('Exact Purpose', lossOfDocumentDetails.exactPurposeText, false),
                fieldEntry('Verification City (State / UT)', lossOfDocumentDetails.verificationState, false),
                fieldEntry('Verification City (City / Place)', lossOfDocumentDetails.verificationCity, false),
                checkboxEntry(
                  'Loss Declaration — Document Not Held as Security / Pledge',
                  lossOfDocumentDetails.confirmNotSecurityOrHeld,
                  false,
                  `Agreed & Confirmed: ${LOSS_DECLARATION_POINTS.notSecurityOrHeld}`
                ),
                checkboxEntry(
                  'Loss Declaration — Duty If Document Found Later',
                  lossOfDocumentDetails.confirmIfFoundLater,
                  false,
                  `Agreed & Confirmed: ${LOSS_DECLARATION_POINTS.ifFoundLater}`
                ),
                checkboxEntry(
                  'Loss Declaration — Honest Intent & No Concealment',
                  lossOfDocumentDetails.confirmHonestIntent,
                  false,
                  `Agreed & Confirmed: ${LOSS_DECLARATION_POINTS.honestIntent}`
                ),
                checkboxEntry(
                  'Loss Declaration — True Details & Agreement',
                  lossOfDocumentDetails.confirmTrueAndAgree,
                  false,
                  `Agreed & Confirmed: ${LOSS_DECLARATION_POINTS.trueAndAgree}`
                )
              ]
            : isAntiRaggingForm
            ? [
                fieldEntry('College / University / Institute Name', antiRaggingDetails.collegeUniversityName, false),
                fieldEntry('Course Name', antiRaggingDetails.courseName, false),
                fieldEntry('Class / Year', antiRaggingDetails.classOrYear, false),
                fieldEntry('Session', antiRaggingDetails.session, false),
                fieldEntry('Roll Number', antiRaggingDetails.rollNumber, true),
                fieldEntry('Admission / Application No.', antiRaggingDetails.admissionOrApplicationNumber, true),
                fieldEntry('Admission Date', antiRaggingDetails.admissionDate, true),
                fieldEntry('Hostel and Stay Details', antiRaggingDetails.stayType, false),
                ...(antiRaggingDetails.stayType === ANTI_RAGGING_STAY_OPTIONS[1]
                  ? [
                      fieldEntry('Hostel Name', antiRaggingDetails.hostelName, true),
                      fieldEntry('Room Details / Room No.', antiRaggingDetails.hostelRoomDetails, true)
                    ]
                  : antiRaggingDetails.stayType === ANTI_RAGGING_STAY_OPTIONS[2]
                  ? [
                      fieldEntry('Stay Address', antiRaggingDetails.pgStayAddress, true),
                      fieldEntry('Area / Locality', antiRaggingDetails.pgStayArea, true)
                    ]
                  : []),
                fieldEntry('Past Conduct and Case Check', antiRaggingDetails.pastConductStatus, false),
                ...(antiRaggingDetails.pastConductStatus === ANTI_RAGGING_PAST_CONDUCT_OPTIONS[1]
                  ? [fieldEntry('Past Conduct / Case Full Details', antiRaggingDetails.pastConductDetails, false)]
                  : []),
                fieldEntry('Verification City (State / UT)', antiRaggingDetails.verificationState, false),
                fieldEntry('Verification City (City / Place)', antiRaggingDetails.verificationCity, false),
                checkboxEntry(
                  'Anti-Ragging Undertaking — Zero Participation Promise',
                  antiRaggingDetails.confirmNoRaggingPromise,
                  false,
                  `Agreed & Confirmed: ${ANTI_RAGGING_DECLARATION_POINTS.noRaggingPromise}`
                ),
                checkboxEntry(
                  'Anti-Ragging Undertaking — Awareness of UGC & College Rules',
                  antiRaggingDetails.confirmKnowRulesAndPunishment,
                  false,
                  `Agreed & Confirmed: ${ANTI_RAGGING_DECLARATION_POINTS.knowRulesAndPunishment}`
                ),
                checkboxEntry(
                  'Anti-Ragging Undertaking — Acceptance of Strict Punishment & Legal Action',
                  antiRaggingDetails.confirmAgreeStrictAction,
                  false,
                  `Agreed & Confirmed: ${ANTI_RAGGING_DECLARATION_POINTS.agreeStrictAction}`
                ),
                checkboxEntry(
                  'Anti-Ragging Undertaking — Follow Instructions & Report Incidents',
                  antiRaggingDetails.confirmFollowAndReport,
                  false,
                  `Agreed & Confirmed: ${ANTI_RAGGING_DECLARATION_POINTS.followAndReport}`
                ),
                checkboxEntry(
                  'Anti-Ragging Undertaking — True Details & Agreement',
                  antiRaggingDetails.confirmTrueAndAgree,
                  false,
                  `Agreed & Confirmed: ${ANTI_RAGGING_DECLARATION_POINTS.trueAndAgree}`
                )
              ]
            : isGapYearForm
            ? [
                fieldEntry('Gap Start Date / Period', gapYearDetails.gapStartDate, false),
                fieldEntry('Gap End Date / Period', gapYearDetails.gapEndDate, false),
                fieldEntry(
                  'Last Course / Class / Job & School / College / Company / End Year',
                  gapYearDetails.lastEducationOrWork,
                  false
                ),
                fieldEntry('Last Education / Work Place', gapYearDetails.lastEducationOrWorkPlace, false),
                fieldEntry(
                  'Reason for Gap',
                  gapYearDetails.reasonForGap === GAP_YEAR_REASON_OPTIONS[3]
                    ? `${gapYearDetails.reasonForGap}: ${gapYearDetails.reasonClearDetail}`
                    : gapYearDetails.reasonForGap,
                  false
                ),
                fieldEntry('What You Did During Gap', gapYearDetails.activitiesDuringGap, false),
                checkboxEntry(
                  'Any Proof or Document Available',
                  gapYearDetails.hasProofAvailable,
                  true,
                  'Confirmed: Proof or supporting document available (details provided below)'
                ),
                ...(gapYearDetails.hasProofAvailable
                  ? [
                      fieldEntry('Document / Proof Name', gapYearDetails.proofDocumentName, false),
                      fieldEntry('Proof Full Explanation', gapYearDetails.proofFullExplanation, false)
                    ]
                  : []),
                fieldEntry('College, Company, and Purpose', gapYearDetails.collegeJobAndPurpose, false),
                fieldEntry('Any Ban or Past Case Check', gapYearDetails.pastCaseOrBanStatus, false),
                ...(gapYearDetails.pastCaseOrBanStatus === GAP_YEAR_PAST_CASE_OPTIONS[1]
                  ? [fieldEntry('Past Case / Ban Full Details', gapYearDetails.pastCaseOrBanDetails, false)]
                  : []),
                fieldEntry('Verification City (State / UT)', gapYearDetails.verificationState, false),
                fieldEntry('Verification City (City / Place)', gapYearDetails.verificationCity, false),
                checkboxEntry(
                  'Gap Year Declaration — No Conflicting Regular Course',
                  gapYearDetails.confirmNoConflictingCourse,
                  false,
                  `Agreed & Confirmed: ${GAP_YEAR_DECLARATION_POINTS.noConflictingCourse}`
                ),
                checkboxEntry(
                  'Gap Year Declaration — Genuine Gap & No Unfair Benefit',
                  gapYearDetails.confirmGenuineGapNoCheat,
                  false,
                  `Agreed & Confirmed: ${GAP_YEAR_DECLARATION_POINTS.genuineGapNoCheat}`
                ),
                checkboxEntry(
                  'Gap Year Declaration — No Hidden Facts & Cancellation Liability',
                  gapYearDetails.confirmNoHiddenFactConsequences,
                  false,
                  `Agreed & Confirmed: ${GAP_YEAR_DECLARATION_POINTS.noHiddenFactConsequences}`
                ),
                checkboxEntry(
                  'Gap Year Declaration — True Details & Agreement',
                  gapYearDetails.confirmTrueAndAgree,
                  false,
                  `Agreed & Confirmed: ${GAP_YEAR_DECLARATION_POINTS.trueAndAgree}`
                )
              ]
            : isIncomeForm
            ? [
                fieldEntry('Income Year / Period Mode', incomeDetails.periodMode, false),
                fieldEntry('Income Year / Time Period', formatIncomePeriodSummary(incomeDetails), false),
                checkboxEntry(
                  'Source: Job or Salary',
                  incomeDetails.hasJobSalary,
                  true,
                  'Confirmed: Source of Income includes Job or Salary (details provided below)'
                ),
                ...(incomeDetails.hasJobSalary
                  ? [fieldEntry('Employer / Company Name or Details', incomeDetails.jobSalaryDetails, false)]
                  : []),
                checkboxEntry(
                  'Source: Business / Shop / Firm / Work or Freelance',
                  incomeDetails.hasBusinessWork,
                  true,
                  'Confirmed: Source of Income includes Business / Shop / Firm / Work or Freelance (details provided below)'
                ),
                ...(incomeDetails.hasBusinessWork
                  ? [fieldEntry('Business / Firm / Work Name or Details', incomeDetails.businessWorkDetails, false)]
                  : []),
                checkboxEntry(
                  'Source: Rent / Property / Bank Interest or Investments',
                  incomeDetails.hasRentInvestments,
                  true,
                  'Confirmed: Source of Income includes Rent / Property / Bank Interest or Investments (details provided below)'
                ),
                ...(incomeDetails.hasRentInvestments
                  ? [
                      fieldEntry(
                        'Rent / Property / Investment Source Details',
                        incomeDetails.rentInvestmentsDetails,
                        false
                      )
                    ]
                  : []),
                checkboxEntry(
                  'Source: Other Incomes / No Regular Income',
                  incomeDetails.hasOtherIncome,
                  true,
                  'Confirmed: Other Incomes / No Regular Income selected (details provided below)'
                ),
                ...(incomeDetails.hasOtherIncome
                  ? [fieldEntry('Other Incomes Full Details', incomeDetails.otherIncomeDetails, false)]
                  : []),
                fieldEntry('Total Income (₹)', `₹${incomeDetails.totalIncomeRupees}`, false),
                fieldEntry('Income Basis', formatIncomeBasisSummary(incomeDetails), false),
                fieldEntry('Income Proof Details', incomeDetails.incomeProofDetails, false),
                fieldEntry('Tax Return / ITR Status', incomeDetails.taxReturnStatus, false),
                ...(incomeDetails.taxReturnStatus === INCOME_TAX_STATUS_OPTIONS[0]
                  ? [fieldEntry('ITR / Acknowledgment / Tax Details', incomeDetails.itrOrTaxDetails, false)]
                  : incomeDetails.taxReturnStatus === INCOME_TAX_STATUS_OPTIONS[1]
                  ? [fieldEntry('Reason for No Tax Return Filed', incomeDetails.noTaxReturnReason, false)]
                  : []),
                fieldEntry(
                  'Purpose and Department (Office / Court / Bank)',
                  incomeDetails.purposeAndDepartment,
                  false
                ),
                fieldEntry('Family or Household Income Scope', incomeDetails.familyIncomeMode, false),
                ...(incomeDetails.familyIncomeMode === INCOME_FAMILY_MODE_OPTIONS[1]
                  ? [fieldEntry('Family Member Details and Income', incomeDetails.familyIncomeDetails, false)]
                  : []),
                fieldEntry('Dependents / Family Note', incomeDetails.dependentsFamilyNote, true),
                fieldEntry('Tax Notice / Dispute Status', incomeDetails.taxNoticeDisputeStatus, false),
                ...(incomeDetails.taxNoticeDisputeStatus === INCOME_DISPUTE_OPTIONS[1]
                  ? [fieldEntry('Tax Notice / Dispute Full Details', incomeDetails.taxNoticeDisputeDetails, false)]
                  : []),
                fieldEntry('Verification City (State / UT)', incomeDetails.verificationState, false),
                fieldEntry('Verification City (City / Place)', incomeDetails.verificationCity, false),
                checkboxEntry(
                  'Income Declaration — True Income & All Sources Disclosed',
                  incomeDetails.confirmTrueAndAllSources,
                  false,
                  `Agreed & Confirmed: ${INCOME_DECLARATION_POINTS.trueAndAllSources}`
                ),
                checkboxEntry(
                  'Income Declaration — No Fraud or Illegal Purpose',
                  incomeDetails.confirmNoFraudPurpose,
                  false,
                  `Agreed & Confirmed: ${INCOME_DECLARATION_POINTS.noFraudPurpose}`
                ),
                checkboxEntry(
                  'Income Declaration — Legal Action & Liability Acceptance',
                  incomeDetails.confirmAcceptLegalActionIfFalse,
                  false,
                  `Agreed & Confirmed: ${INCOME_DECLARATION_POINTS.acceptLegalActionIfFalse}`
                ),
                checkboxEntry(
                  'Income Declaration — True Details & Agreement',
                  incomeDetails.confirmTrueAndAgree,
                  false,
                  `Agreed & Confirmed: ${INCOME_DECLARATION_POINTS.trueAndAgree}`
                )
              ]
            : isUnemploymentForm
            ? [
                fieldEntry('Current Work Status', unemploymentDetails.currentWorkStatus, false),
                ...(unemploymentDetails.currentWorkStatus === UNEMPLOYMENT_WORK_STATUS_OPTIONS[1]
                  ? [fieldEntry('Current Situation Details', unemploymentDetails.currentSituationDetail, false)]
                  : []),
                fieldEntry('Unemployed Since', unemploymentDetails.unemployedSinceDate, false),
                fieldEntry('Last Company / Office Name', unemploymentDetails.lastCompanyName, true),
                fieldEntry('Last Role / Designation', unemploymentDetails.lastRoleDesignation, true),
                fieldEntry('Last Working Date', unemploymentDetails.lastWorkingDate, true),
                fieldEntry('Reason for Unemployment', unemploymentDetails.reasonForUnemployment, false),
                ...(unemploymentDetails.reasonForUnemployment === UNEMPLOYMENT_REASON_OPTIONS[3]
                  ? [fieldEntry('Other Reason Details', unemploymentDetails.otherReasonDetail, false)]
                  : []),
                fieldEntry(
                  'Company, Department, Bank, Court, or Scheme Name',
                  unemploymentDetails.recipientEntityName,
                  false
                ),
                fieldEntry('Exact Reason / Purpose', unemploymentDetails.exactPurposeReason, false),
                fieldEntry('Side Income or Business Check', unemploymentDetails.sideIncomeStatus, false),
                ...(unemploymentDetails.sideIncomeStatus === UNEMPLOYMENT_SIDE_INCOME_OPTIONS[1]
                  ? [fieldEntry('Side Income / Business Full Details', unemploymentDetails.sideIncomeDetails, false)]
                  : []),
                fieldEntry('Job Bond, Notice & Exit Check', unemploymentDetails.bondOrDisputeStatus, false),
                ...(unemploymentDetails.bondOrDisputeStatus === UNEMPLOYMENT_BOND_DISPUTE_OPTIONS[1]
                  ? [fieldEntry('Job Bond / Notice / Dispute Details', unemploymentDetails.bondOrDisputeDetails, false)]
                  : []),
                fieldEntry('Verification City (State / UT)', unemploymentDetails.verificationState, false),
                fieldEntry('Verification City (City / Place)', unemploymentDetails.verificationCity, false),
                checkboxEntry(
                  'Unemployment Declaration — No Active Payroll or Non-Compete Restriction',
                  unemploymentDetails.confirmNoActivePayrollOrRestriction,
                  false,
                  `Agreed & Confirmed: ${UNEMPLOYMENT_DECLARATION_POINTS.noActivePayrollOrRestriction}`
                ),
                checkboxEntry(
                  'Unemployment Declaration — True Work Status & Past Job Facts',
                  unemploymentDetails.confirmTrueWorkStatusShared,
                  false,
                  `Agreed & Confirmed: ${UNEMPLOYMENT_DECLARATION_POINTS.trueWorkStatusShared}`
                ),
                checkboxEntry(
                  'Unemployment Declaration — Honest Statement & Legal Consequences',
                  unemploymentDetails.confirmHonestStatementConsequences,
                  false,
                  `Agreed & Confirmed: ${UNEMPLOYMENT_DECLARATION_POINTS.honestStatementConsequences}`
                ),
                checkboxEntry(
                  'Unemployment Declaration — True Details & Agreement',
                  unemploymentDetails.confirmTrueAndAgree,
                  false,
                  `Agreed & Confirmed: ${UNEMPLOYMENT_DECLARATION_POINTS.trueAndAgree}`
                )
              ]
            : isFirstChildForm
            ? (() => {
                const buildParentSectionFields = (
                  parents: OtherParentsDetails,
                  rel: ParentDeponentRelation
                ) => {
                  const mRel = getEffectiveSingleParentRelations(parents.mother);
                  const fRel = getEffectiveSingleParentRelations(parents.father);
                  if (rel === 'Fathers') {
                    return [
                      fieldEntry("Child's Mother's Full Name", parents.mother.fullName, false),
                      fieldEntry("Child's Mother's Date of Birth", parents.mother.dateOfBirth, false),
                      fieldEntry("Mother's Relation with Child", mRel.relationWithChild, false),
                      fieldEntry("Mother's Relation with Deponent", mRel.relationWithDeponent, false)
                    ];
                  }
                  if (rel === 'Mothers') {
                    return [
                      fieldEntry("Child's Father's Full Name", parents.father.fullName, false),
                      fieldEntry("Child's Father's Date of Birth", parents.father.dateOfBirth, false),
                      fieldEntry("Father's Relation with Child", fRel.relationWithChild, false),
                      fieldEntry("Father's Relation with Deponent", fRel.relationWithDeponent, false)
                    ];
                  }
                  return [
                    fieldEntry("Father's Full Name", parents.father.fullName, false),
                    fieldEntry("Father's Date of Birth", parents.father.dateOfBirth, false),
                    fieldEntry("Father's Relation with Child", fRel.relationWithChild, false),
                    fieldEntry("Father's Relation with Deponent", fRel.relationWithDeponent, false),
                    fieldEntry("Mother's Full Name", parents.mother.fullName, false),
                    fieldEntry("Mother's Date of Birth", parents.mother.dateOfBirth, false),
                    fieldEntry("Mother's Relation with Child", mRel.relationWithChild, false),
                    fieldEntry("Mother's Relation with Deponent", mRel.relationWithDeponent, false)
                  ];
                };
                return [
                  ...buildParentSectionFields(firstChildDetails.otherParents, firstChildRelation),
                  fieldEntry('Child Full Name', firstChildDetails.childFullName, true),
                  fieldEntry(
                    'Birth Date or Expected Period',
                    firstChildDetails.birthDateOrExpectedPeriod,
                    false
                  ),
                  fieldEntry('Has the baby been born yet?', firstChildDetails.babyBornStatus, false),
                  ...(firstChildDetails.babyBornStatus === FIRST_CHILD_BABY_BORN_OPTIONS[0]
                    ? [fieldEntry('Gender of Child', firstChildDetails.childGender, false)]
                    : []),
                  fieldEntry('Hospital Name', firstChildDetails.hospitalName, false),
                  fieldEntry('Birth Place / City', firstChildDetails.birthPlace, false),
                  fieldEntry('Birth Slip Number', firstChildDetails.birthSlipNumber, true),
                  fieldEntry('Earlier Child or Family Check', firstChildDetails.earlierChildStatus, false),
                  ...(firstChildDetails.earlierChildStatus === FIRST_CHILD_EARLIER_CHECK_OPTIONS[1]
                    ? [
                        fieldEntry(
                          'Earlier Child / Special Situation Details',
                          firstChildDetails.earlierChildDetails,
                          false
                        )
                      ]
                    : []),
                  fieldEntry('Purpose (Exact Reason)', firstChildDetails.purposeExactReason, false),
                  fieldEntry('Scheme or Office Name', firstChildDetails.schemeOrOfficeName, false),
                  fieldEntry('Verification City', firstChildDetails.verificationCity, false),
                  fieldEntry('Verification State / UT', firstChildDetails.verificationState, false),
                  checkboxEntry(
                    'First Child Declaration — Confirmation of First Child Status',
                    firstChildDetails.confirmFirstChild,
                    false,
                    `Agreed & Confirmed: ${FIRST_CHILD_DECLARATION_POINTS.confirmFirstChild}`
                  ),
                  checkboxEntry(
                    'First Child Declaration — No Hidden Earlier Child or Marriage Facts',
                    firstChildDetails.confirmNoHiddenFactOrCheat,
                    false,
                    `Agreed & Confirmed: ${FIRST_CHILD_DECLARATION_POINTS.noHiddenFactOrCheat}`
                  ),
                  checkboxEntry(
                    'First Child Declaration — Cancellation & Legal Liability Acceptance',
                    firstChildDetails.confirmAcceptActionIfFalse,
                    false,
                    `Agreed & Confirmed: ${FIRST_CHILD_DECLARATION_POINTS.acceptActionIfFalse}`
                  ),
                  checkboxEntry(
                    'First Child Declaration — True Details & Agreement',
                    firstChildDetails.confirmTrueAndAgree,
                    false,
                    `Agreed & Confirmed: ${FIRST_CHILD_DECLARATION_POINTS.trueAndAgree}`
                  )
                ];
              })()
            : isSingleGirlChildForm
            ? (() => {
                const parents = singleGirlChildDetails.otherParents;
                const mRel = getEffectiveSingleParentRelations(parents.mother);
                const fRel = getEffectiveSingleParentRelations(parents.father);
                const parentFields =
                  singleGirlChildRelation === 'Fathers'
                    ? [
                        fieldEntry("Girl Child's Mother's Full Name", parents.mother.fullName, false),
                        fieldEntry("Girl Child's Mother's Date of Birth", parents.mother.dateOfBirth, false),
                        fieldEntry("Mother's Relation with Girl Child", mRel.relationWithChild, false),
                        fieldEntry("Mother's Relation with Deponent", mRel.relationWithDeponent, false)
                      ]
                    : singleGirlChildRelation === 'Mothers'
                    ? [
                        fieldEntry("Girl Child's Father's Full Name", parents.father.fullName, false),
                        fieldEntry("Girl Child's Father's Date of Birth", parents.father.dateOfBirth, false),
                        fieldEntry("Father's Relation with Girl Child", fRel.relationWithChild, false),
                        fieldEntry("Father's Relation with Deponent", fRel.relationWithDeponent, false)
                      ]
                    : [
                        fieldEntry("Father's Full Name", parents.father.fullName, false),
                        fieldEntry("Father's Date of Birth", parents.father.dateOfBirth, false),
                        fieldEntry("Father's Relation with Girl Child", fRel.relationWithChild, false),
                        fieldEntry("Father's Relation with Deponent", fRel.relationWithDeponent, false),
                        fieldEntry("Mother's Full Name", parents.mother.fullName, false),
                        fieldEntry("Mother's Date of Birth", parents.mother.dateOfBirth, false),
                        fieldEntry("Mother's Relation with Girl Child", mRel.relationWithChild, false),
                        fieldEntry("Mother's Relation with Deponent", mRel.relationWithDeponent, false)
                      ];
                return [
                  ...parentFields,
                  fieldEntry("Girl Child's Full Name", singleGirlChildDetails.girlChildFullName, false),
                  fieldEntry('Girl Child Date of Birth', singleGirlChildDetails.girlChildDob, false),
                  fieldEntry('School / College Name', singleGirlChildDetails.schoolCollegeName, false),
                  fieldEntry(
                    'Class and Roll Number / Admission Number',
                    singleGirlChildDetails.classAndRollOrAdmissionNo,
                    true
                  ),
                  fieldEntry('Single Girl Child Status', singleGirlChildDetails.singleGirlChildStatus, false),
                  ...(singleGirlChildDetails.singleGirlChildStatus === SINGLE_GIRL_CHILD_STATUS_OPTIONS[1]
                    ? [
                        fieldEntry(
                          'How She Qualifies Under the Rules',
                          singleGirlChildDetails.singleGirlRuleQualification,
                          false
                        )
                      ]
                    : []),
                  fieldEntry(
                    'Family and Other Child Check',
                    singleGirlChildDetails.familyAndOtherChildStatus,
                    false
                  ),
                  ...(singleGirlChildDetails.familyAndOtherChildStatus === SINGLE_GIRL_FAMILY_CHECK_OPTIONS[1]
                    ? [
                        fieldEntry(
                          'Family / Past Marriage / Rules Details',
                          singleGirlChildDetails.familyAndOtherChildDetails,
                          false
                        )
                      ]
                    : []),
                  fieldEntry(
                    'Purpose & Scholarship / Scheme / School / Board / Office',
                    singleGirlChildDetails.purposeAndRecipientDetails,
                    false
                  ),
                  fieldEntry('Verification City', singleGirlChildDetails.verificationCity, false),
                  fieldEntry('Verification State / UT', singleGirlChildDetails.verificationState, false),
                  checkboxEntry(
                    'Single Girl Child Declaration — Confirmation of Only Child Status',
                    singleGirlChildDetails.confirmSingleGirlChild,
                    false,
                    `Agreed & Confirmed: ${SINGLE_GIRL_CHILD_DECLARATION_POINTS.confirmSingleGirlChild}`
                  ),
                  checkboxEntry(
                    'Single Girl Child Declaration — No Hidden Child or Family Facts',
                    singleGirlChildDetails.confirmNoHiddenFactOrCheat,
                    false,
                    `Agreed & Confirmed: ${SINGLE_GIRL_CHILD_DECLARATION_POINTS.noHiddenFactOrCheat}`
                  ),
                  checkboxEntry(
                    'Single Girl Child Declaration — Scholarship Recovery & Legal Liability',
                    singleGirlChildDetails.confirmAcceptActionIfFalse,
                    false,
                    `Agreed & Confirmed: ${SINGLE_GIRL_CHILD_DECLARATION_POINTS.acceptActionIfFalse}`
                  ),
                  checkboxEntry(
                    'Single Girl Child Declaration — True Details & Agreement',
                    singleGirlChildDetails.confirmTrueAndAgree,
                    false,
                    `Agreed & Confirmed: ${SINGLE_GIRL_CHILD_DECLARATION_POINTS.trueAndAgree}`
                  )
                ];
              })()
            : [
                fieldEntry(
                  docConfig.coreSectionTitle || 'Deliverables & Scope of Work',
                  scopeOfWork,
                  false
                ),
                fieldEntry('Financial Consideration / Fee (₹)', considerationAmount, false),
                fieldEntry('Validity / Duration', durationMonths, false),
                fieldEntry('Territory / Platforms', exclusivityTerritory, false),
                fieldEntry('Termination / Notice Period', noticePeriod, false),
                ...(!isRentOrLeaseDoc
                  ? [fieldEntry('Agreement Validity', formatAgreementValidity(agreementValidity), false)]
                  : []),
                buildSignatoryCheckbox(),
                fieldEntry('Custom Terms Added', formattedCustomTerms, true)
              ]),
            ...(isAgreementOrNoc
              ? [
                  fieldEntry('Court Jurisdiction State', 'Uttar Pradesh', false),
                  fieldEntry('Court Jurisdiction City / District', upCourtJurisdiction.trim(), false),
                  fieldEntry('Place of Execution State', 'Uttar Pradesh', false),
                  fieldEntry('Place of Execution City / District', upExecutionPlace.trim(), false)
                ]
              : [])
          ]
        },
        {
          pageNumber: 5,
          sectionTitle: shouldCollectWitnesses
            ? 'Page 5: Witnesses & Execution Plan'
            : 'Page 5: Execution Plan & Delivery',
          fields: [
            ...(isProprietorshipForm
              ? [fieldEntry('You shared a witness detail?', proprietorshipHasWitness, false)]
              : []),
            ...(pricing.rule.witnessOptionEnabled
              ? [
                  fieldEntry(
                    selectedPlan === 'self_sign'
                      ? 'With Witness Sign (Self-Sign Draft)'
                      : 'With Witness Sign (+₹49 Optional)',
                    withWitnessSign
                      ? selectedPlan === 'self_sign'
                        ? 'Yes (Included)'
                        : 'Yes (+₹49)'
                      : 'No',
                    false
                  )
                ]
              : []),
            ...(shouldCollectWitnesses
              ? [
                  fieldEntry('Witness 1 Full Legal Name', w1Name, false),
                  fieldEntry("Witness 1 Father's / Husband's Name", w1FatherName, false),
                  fieldEntry('Witness 1 Email Address', w1Email, false),
                  fieldEntry('Witness 1 Mobile Number', w1Mobile, false),
                  fieldEntry('Witness 1 Profession / Job Title', w1Profession, true),
                  ...buildAddressAnnotatedFields('Witness 1 Residential', w1Address, undefined, false, 'standard'),
                  checkboxEntry(
                    'Witness 1 Age Confirmation',
                    w1Above18,
                    false,
                    'Agreed & Confirmed: Witness is above 18+'
                  ),
                  fieldEntry('Witness 2 Full Legal Name', w2Name, false),
                  fieldEntry("Witness 2 Father's / Husband's Name", w2FatherName, false),
                  fieldEntry('Witness 2 Email Address', w2Email, false),
                  fieldEntry('Witness 2 Mobile Number', w2Mobile, false),
                  fieldEntry('Witness 2 Profession / Job Title', w2Profession, true),
                  ...buildAddressAnnotatedFields('Witness 2 Residential', w2Address, undefined, false, 'standard'),
                  checkboxEntry(
                    'Witness 2 Age Confirmation',
                    w2Above18,
                    false,
                    'Agreed & Confirmed: Witness is above 18+'
                  )
                ]
              : []),
            fieldEntry('Selected Plan', getPlanDisplayLabel(selectedPlan), false),
            ...(() => {
              const aadhaarSummary = buildLabeledAadhaarFields({
                isSelfSign: selectedPlan === 'self_sign',
                withWitnessSign: shouldCollectWitnesses,
                isBilateral: !isUnilateral,
                firstPartyName: resolvedFirstPartyAadhaarName,
                firstPartyLast4: selfSignAadhaarLast4,
                midFormFirstPartyLast4: midFormFirstPartyAadhaarLast4,
                secondPartyName: resolvedSecondPartyAadhaarName,
                secondPartyLast4: selfSignSecondPartyAadhaarLast4,
                witness1Name: w1Name,
                witness1Last4: w1AadhaarLast4,
                witness2Name: w2Name,
                witness2Last4: w2AadhaarLast4
              });
              return [
                fieldEntry(
                  'Aadhaar Having Status',
                  aadhaarSummary.hasAnyAadhaar ? 'Yes' : 'No',
                  false
                ),
                ...aadhaarSummary.fields
              ];
            })(),
            ...(selectedPlan === 'online_plus_physical'
              ? [
                  fieldEntry('Shipping Recipient Name', shippingRecipientName, false),
                  fieldEntry('Shipping Delivery Phone Number', shippingPhone, false),
                  ...buildAddressAnnotatedFields('Shipping', shippingAddress, undefined, false, 'standard')
                ]
              : []),
            fieldEntry('Total Amount Payable Post-Delivery', `₹${pricing.totalPayable}`, false)
          ]
        }
      ];

      const finalAadhaarSummary = buildLabeledAadhaarFields({
        isSelfSign: selectedPlan === 'self_sign',
        withWitnessSign: shouldCollectWitnesses,
        isBilateral: !isUnilateral,
        firstPartyName: resolvedFirstPartyAadhaarName,
        firstPartyLast4: selfSignAadhaarLast4,
        midFormFirstPartyLast4: midFormFirstPartyAadhaarLast4,
        secondPartyName: resolvedSecondPartyAadhaarName,
        secondPartyLast4: selfSignSecondPartyAadhaarLast4,
        witness1Name: w1Name,
        witness1Last4: w1AadhaarLast4,
        witness2Name: w2Name,
        witness2Last4: w2AadhaarLast4
      });

      // 1. Gather clean canonical details for client-side encryption (zero redundant duplicates)
      const sensitiveData = {
        showStatus: 'Form' as const,
        orderId: newOrderId,
        submissionOverview,
        documentTitle: selectedDocTitle,
        formName: selectedDocTitle,
        category: resolvedMainCategory,
        state: selectedState,
        clientName: firstPartyName || firstPartySignatory || 'Applicant',
        clientPhone: firstPartyMobile || '',
        clientEmail: firstPartyEmail || '',
        aadhaarHavingStatus: finalAadhaarSummary.hasAnyAadhaar ? 'Yes' : 'No',
        sections,
        isUnilateral,
        consentProof,
        timestamp: now.toISOString()
      };

      // 2. Client-Side AES-256 Encryption & HMAC Signature (combined order + consentProof)
      const encResult = encryptFormDataAndSign(sensitiveData);
      const { encryptedPayload, signature, websiteBUrl } = encResult;

      // 3. Directly POST encrypted ciphertext & HMAC signature to Website B API;
      //    Global app counter commits ONLY when encrypted transmission succeeds.
      const metadata = {
        firstPartyName: firstPartyName || 'Applicant',
        formName: selectedDocTitle,
        timestamp: new Date().toISOString(),
        totalPrice: pricing.totalPayable,
        orderId: newOrderId,
        deliveryType: getPlanOrderDeliveryType(selectedPlan),
        showStatus: 'Form' as const,
        submissionType: 'form' as const
      };

      submitOrderInBackground({
        result: encResult,
        metadata,
        onOrderIdResolved: (confirmedId) => {
          setSubmittedOrder((prev) => (prev ? { ...prev, orderId: confirmedId } : prev));
        }
      });

      const newOrder: OrderItem = {
        orderId: newOrderId,
        docTitle: selectedDocTitle,
        createdAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        date: todayISO,
        deliveryHours: 24,
        deliveryFee: pricing.courierFee,
        baseFee: pricing.totalPayable - pricing.courierFee,
        totalFee: pricing.totalPayable,
        paymentStatus: 'Unpaid',
        status: 'Processing',
        pendingHours: 1,
        applicantName: firstPartyName,
        applicantPhone: firstPartyMobile,
        state: selectedState,
        stampDenomination: `₹${pricing.stampValue}`,
        isPhysicalCourier: selectedPlan === 'online_plus_physical',
        shippingAddress: selectedPlan === 'online_plus_physical' ? shippingAddress : undefined,
        pincode: selectedPlan === 'online_plus_physical' ? shippingPincode : undefined,
        shippingPhone: selectedPlan === 'online_plus_physical' ? shippingPhone : undefined,
        shippingStatus: selectedPlan === 'online_plus_physical' ? 'Pending Dispatch' : 'Not Ordered',
        submissionType: 'form',
        showStatus: 'Form'
      };

      setSubmittedOrder(newOrder);
      setShowCelebration(true);
      setSubmissionSecurityDetails({ encryptedPayload, signature, websiteBUrl });
      onOrderCreated(newOrder);
      setIsSubmitting(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Submission error:', err);
      setConsentError('Submission failed due to a network or server error. Please try again.');
      setIsSubmitting(false);
    }
  };

  // Human-readable step display
  const getStepNumberDisplay = () => {
    if (isUnilateral && !isMinorGuardianFlow && !isAntiRaggingForm) {
      if (currentPage === 1) return 'Page 1 of 4';
      if (currentPage === 2) return 'Page 2 of 4';
      if (currentPage === 4) return 'Page 3 of 4';
      return 'Page 4 of 4';
    }
    return `Page ${currentPage} of 5`;
  };

  const getStepTitle = () => {
    switch (currentPage) {
      case 1:
        return 'Document & State Selection';
      case 2:
        return `First Party Details (${docConfig.firstPartyRole})`;
      case 3:
        return isAntiRaggingForm
          ? 'Affidavit Role & Parent / Guardian Details'
          : isMinorGuardianFlow
          ? 'Parent / Lawful Guardian Details'
          : `Second Party Details (${docConfig.secondPartyRole})`;
      case 4:
        return docConfig.coreSectionTitle;
      case 5:
        return 'Witness & Delivery Preferences';
      default:
        return 'Document Wizard';
    }
  };

  if (submittedOrder && showCelebration) {
    return (
      <OrderSubmissionCelebrationOverlay
        orderId={submittedOrder.orderId}
        onComplete={() => setShowCelebration(false)}
      />
    );
  }

  // If order was successfully submitted, show final confirmation view
  if (submittedOrder) {
    return (
      <div className="w-full max-w-3xl mx-auto px-4 py-8 animate-fadeIn pb-24">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-lg text-center space-y-6">
          <AnimatedConfirmationBadge />

          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-black">
              Order Confirmed &amp; Delivered
            </h1>
            <div className="mt-3 inline-block bg-slate-50 border border-slate-300 rounded-xl px-4 py-2">
              <span className="text-xs text-slate-500 mr-2">Document ID:</span>
              <span className="font-mono font-black text-[#15803d] text-base">
                {submittedOrder.orderId}
              </span>
            </div>
          </div>

          {/* Details Card */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-left text-xs sm:text-sm space-y-3">
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-500">Document Type:</span>
              <span className="font-bold text-black">{submittedOrder.docTitle}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-500">First Party / Applicant:</span>
              <span className="font-bold text-slate-900">{submittedOrder.applicantName}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-500">State Jurisdiction:</span>
              <span className="font-bold text-slate-900">{submittedOrder.state}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-500">Stamp Paper Denomination:</span>
              <span className="font-bold text-[#15803d]">{submittedOrder.stampDenomination}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-500">Selected Plan:</span>
              <span className="font-bold text-slate-900">
                {getPlanDisplayLabel(selectedPlan)}
              </span>
            </div>
            <div className="flex justify-between pt-1 font-bold text-base text-black">
              <span>Final Payment (Pay After Delivery):</span>
              <span className="text-[#15803d]">₹{submittedOrder.totalFee}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onNavigateToDashboard}
              className="w-full sm:w-auto px-8 py-3.5 bg-slate-900 hover:bg-black active:bg-slate-800 text-white font-bold text-sm rounded-xl shadow-md cursor-pointer transition-all"
            >
              Go to Dashboard &amp; Track Status
            </button>
            <button
              type="button"
              onClick={onBack}
              className="w-full sm:w-auto px-6 py-3.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold text-sm rounded-xl cursor-pointer transition-all"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-document-wizard className="w-full max-w-4xl mx-auto px-4 py-5 animate-fadeIn pb-28">
      {/* Top Navigation & Step Indicator */}
      <div className="mb-6">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-blue-600 transition-colors py-1.5 px-3 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Cancel &amp; Return</span>
          </button>

          <VoiceGuidanceButton serviceTitle={selectedDocTitle} />
        </div>

        {/* Progress Bar */}
        {activeTab === 'form' && (
          <div className="w-full bg-slate-200 h-1.5 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-blue-600 h-full transition-all duration-300"
              style={{
                width: `${(currentPage / 5) * 100}%`
              }}
            />
          </div>
        )}

        {/* Title Header */}
        <div className="mt-4">
          <h1 className="text-2xl sm:text-3xl font-black text-black">
            {selectedDocTitle}
          </h1>
          <span className="text-sm font-bold text-[#15803d] block mt-0.5">
            Architecture
          </span>
        </div>

        {(currentPage === 1 || activeTab === 'request') && (
          <FormRequestTabBar
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            className="mt-4"
          />
        )}
      </div>

      <HorizontalSwipeContainer activeTab={activeTab} onChangeTab={setActiveTab}>
      {activeTab === 'request' ? (
        <QuickCallbackRequestPanel
          mode="document"
          initialItemTitle={selectedDocTitle}
          categoryLabel={initialDoc.category}
          onBack={onBack}
          onSwitchToForm={() => setActiveTab('form')}
          onOrderCreated={onOrderCreated}
        />
      ) : (
      /* Main Wizard Form Container */
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 sm:p-7">
        {/* ================= PAGE 1 ================= */}
        {currentPage === 1 && (() => {
          const docTypeSection = (
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Type of Document <span className="text-red-500 font-bold">*</span>
              </label>
              <WhiteSelect
                value={selectedDocTitle}
                onChange={(val) => {
                  setSelectedDocTitle(val);
                  playServiceVoice(val, true);
                }}
                options={INITIAL_FRONT_DOCUMENTS.map((doc) => doc.title)}
                aria-label="Type of Document"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Auto-selected from your previous click. You can switch to any agreement or affidavit.
              </span>
            </div>
          );

          const stateSelectionSection = (
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                State / Union Territory Selection <span className="text-red-500 font-bold">*</span>
              </label>
              <WhiteSelect
                value={selectedState}
                onChange={setSelectedState}
                aria-label="State / Union Territory Selection"
                options={[
                  ...STATE_CATEGORIES.filter((s) => s.category === 'online_download').map((s) => ({
                    value: s.name,
                    label: s.label,
                    group: '1. Online Purchase & Download Available (Plain Text)'
                  })),
                  ...STATE_CATEGORIES.filter((s) => s.category === 'online_nodownload').map((s) => ({
                    value: s.name,
                    label: s.label,
                    group: '2. Online Purchase Available, Download Not Available (🔵 Blue Dot)'
                  })),
                  ...STATE_CATEGORIES.filter((s) => s.category === 'offline_only').map((s) => ({
                    value: s.name,
                    label: s.label,
                    group: '3. Neither Online Purchase nor Download Available (⭐ Star)'
                  }))
                ]}
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Covers all 36 States &amp; UTs with state-specific automated e-stamp procurement.
              </span>
            </div>
          );

          return (
          <div className="space-y-6 animate-fadeIn">
            {isUsedElectronicsForm ? (
              <>
                {stateSelectionSection}
                {docTypeSection}
              </>
            ) : (
              <>
                {docTypeSection}
                {stateSelectionSection}
              </>
            )}

            {/* Stamp Paper Value */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-slate-700 block">
                    Stamp Paper Value
                  </span>
                  <span className="text-[11px] font-semibold text-[#1e40af] block mt-0.5">
                    Recommended ₹{autoStampValue} e-Stamp for {selectedDocTitle}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xl font-black text-[#1e40af]">
                    ₹{activeStampValue}
                  </span>
                </div>
              </div>

              {/* Optional Custom Stamp Paper Override */}
              <div className="pt-2 border-t border-slate-200 space-y-2 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-slate-500">Need another denomination?</span>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin flex-nowrap">
                    {[10, 20, 50, 100, 200, 300, 500, 1000].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setOverrideStampValue(val);
                          setCustomStampInput('');
                        }}
                        className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          activeStampValue === val && !customStampInput
                            ? 'bg-[#1e40af] text-white border-[#1e40af]'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-[#1e40af]'
                        }`}
                      >
                        ₹{val}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <input
                    type="number"
                    min={10}
                    max={100000}
                    value={customStampInput}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setCustomStampInput(raw);
                      const parsed = parseInt(raw, 10);
                      if (!raw.trim() || Number.isNaN(parsed) || parsed <= 0) {
                        setOverrideStampValue(null);
                      } else {
                        setOverrideStampValue(Math.min(100000, parsed));
                      }
                    }}
                    placeholder={getPlaceholder('Enter custom stamp value (e.g. ₹1414)')}
                    aria-label="Enter custom stamp value"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1e40af]"
                  />
                </div>
              </div>
            </div>

            {/* Stamp Duty Paid By */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Stamp Duty Paid By
              </label>
              <WhiteSelect
                value={paidBy}
                onChange={(val) => setPaidBy(val as any)}
                aria-label="Stamp Duty Paid By"
                options={
                  isUnilateral
                    ? [{ value: 'First Party', label: `First Party (${docConfig.firstPartyRole})` }]
                    : [
                        { value: 'First Party', label: `First Party (${docConfig.firstPartyRole})` },
                        { value: 'Second Party', label: `Second Party (${docConfig.secondPartyRole})` },
                        { value: '50-50%', label: '50-50% Shared Equally' }
                      ]
                }
              />
            </div>
          </div>
          );
        })()}

        {/* ================= PAGE 2: FIRST PARTY ================= */}
        {currentPage === 2 && (
          <div className="space-y-4 animate-fadeIn">
            {/* Page 2 Distinct Header - Soft eye-friendly styling */}
            <div className="-mt-1 bg-slate-50 text-slate-900 rounded-2xl p-3.5 sm:p-4 shadow-2xs border border-slate-200 mb-2">
              <div className="flex items-center gap-3">
                {!isProprietorshipForm && (
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-black text-base border border-blue-200">
                    1
                  </div>
                )}
                <div>
                  <h3 className="text-base sm:text-lg font-black tracking-wide uppercase text-slate-900">
                    {isProprietorshipForm ? 'First Party Details' : '1st Party Details Only'}
                  </h3>
                  <p className="text-xs text-slate-600 font-medium">
                    {docConfig.firstPartyRole}
                  </p>
                </div>
              </div>
            </div>

            {/* Relation to First Child / Girl Child (First Child & Single Girl Child Affidavits ONLY) */}
            {(isFirstChildForm || isSingleGirlChildForm) && (() => {
              const activeRel = isFirstChildForm ? firstChildRelation : singleGirlChildRelation;
              const setActiveRel = isFirstChildForm ? setFirstChildRelation : setSingleGirlChildRelation;
              const activeOtherRel = isFirstChildForm ? firstChildOtherRelation : singleGirlChildOtherRelation;
              const setActiveOtherRel = isFirstChildForm ? setFirstChildOtherRelation : setSingleGirlChildOtherRelation;
              const relationHeading = isFirstChildForm ? 'Relation to First Child' : 'Relation to Girl Child';
              const customBoxLabel = isFirstChildForm ? 'Relation with Child' : 'Relation with Girl Child';

              return (
                <div className="pb-3 border-b border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      {relationHeading} <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase">
                      {docConfig.firstPartyRole}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveRel('Fathers')}
                      className={`py-2.5 px-4 rounded-xl font-bold transition-all text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2 ${
                        activeRel === 'Fathers'
                          ? 'bg-[#15803d] text-white shadow-sm ring-2 ring-[#15803d]/30'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300'
                      }`}
                    >
                      <User className="w-4 h-4" />
                      <span>Fathers</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveRel('Mothers')}
                      className={`py-2.5 px-4 rounded-xl font-bold transition-all text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2 ${
                        activeRel === 'Mothers'
                          ? 'bg-[#15803d] text-white shadow-sm ring-2 ring-[#15803d]/30'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300'
                      }`}
                    >
                      <User className="w-4 h-4" />
                      <span>Mothers</span>
                    </button>
                  </div>

                  {/* Compact Others option right below Fathers / Mothers */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveRel('Others')}
                      className={`py-1.5 px-3 rounded-lg font-bold transition-all text-xs cursor-pointer inline-flex items-center gap-1.5 ${
                        activeRel === 'Others'
                          ? 'bg-[#15803d] text-white shadow-sm ring-2 ring-[#15803d]/30'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300'
                      }`}
                    >
                      <span>Others</span>
                    </button>
                    <span className="text-[11px] text-slate-500 font-medium">
                      (Select if guardian or another family member)
                    </span>
                  </div>

                  {activeRel === 'Others' && (
                    <div className="pt-1 animate-fadeIn">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {customBoxLabel} <span className="text-red-500 font-bold">*</span>
                      </label>
                      <input
                        type="text"
                        value={activeOtherRel}
                        onChange={(e) => setActiveOtherRel(e.target.value)}
                        placeholder={getPlaceholder('e.g. Legal Guardian, Grandfather, Grandmother, Uncle, Aunt')}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Entity Type: Label on Top, options wide & spacious below (Hidden for Name Change, Address Proof, DOB Correction, Loss of Document, Anti-Ragging, Gap Year, Income, Unemployment, First Child, and Single Girl Child Affidavits) */}
            {!isAddressProofForm && !isNameChangeForm && !isDobCorrectionForm && !isLossOfDocumentForm && !isAntiRaggingForm && !isGapYearForm && !isIncomeForm && !isUnemploymentForm && !isFirstChildForm && !isSingleGirlChildForm && (
            <div className="pb-3 border-b border-slate-200">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Entity Type <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] font-semibold text-slate-500 uppercase">
                  {docConfig.firstPartyRole}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFirstPartyEntityType('Individual')}
                  className={`py-2.5 px-4 rounded-xl font-bold transition-all text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2 ${
                    firstPartyEntityType === 'Individual'
                      ? 'bg-[#15803d] text-white shadow-sm ring-2 ring-[#15803d]/30'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300'
                  }`}
                >
                  <User className="w-4 h-4" />
                  <span>Individual</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFirstPartyEntityType('Company')}
                  className={`py-2.5 px-4 rounded-xl font-bold transition-all text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2 ${
                    firstPartyEntityType === 'Company'
                      ? 'bg-[#15803d] text-white shadow-sm ring-2 ring-[#15803d]/30'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  <span>Company / Firm</span>
                </button>
              </div>
            </div>
            )}

            {firstPartyEntityType === 'Company' ? (
              <CompanyEntityFields
                partyLabel="First Party"
                companyDetails={firstPartyCompanyDetails}
                onChangeCompanyDetails={setFirstPartyCompanyDetails}
                entityName={firstPartyName}
                onEntityNameChange={setFirstPartyName}
                signatoryName={firstPartySignatory}
                onSignatoryNameChange={setFirstPartySignatory}
                designation={firstPartyDesignation}
                onDesignationChange={setFirstPartyDesignation}
                customDesignation={firstPartyCustomDesignation}
                onCustomDesignationChange={setFirstPartyCustomDesignation}
                incorporationDate={firstPartyAgeOrIncDate}
                onIncorporationDateChange={setFirstPartyAgeOrIncDate}
                registeredAddress={firstPartyAddress}
                onRegisteredAddressChange={setFirstPartyAddress}
                email={firstPartyEmail}
                onEmailChange={setFirstPartyEmail}
                mobile={firstPartyMobile}
                onMobileChange={setFirstPartyMobile}
                companyPan={firstPartyPan}
                onCompanyPanChange={setFirstPartyPan}
                entityAuthConfirmed={firstPartyEntityAuthConfirmed}
                onEntityAuthConfirmedChange={(val) => {
                  setFirstPartyEntityAuthConfirmed(val);
                  if (val) setShowFirstPartyEntityAuthError(false);
                }}
                showEntityAuthError={showFirstPartyEntityAuthError}
                highlightOptionalWord={isUsedElectronicsForm}
              />
            ) : (
              <>
                {/* Full Legal Name */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      {isNameChangeForm ? 'Full Legal Name (Present Name)' : 'Full Legal Name'}{' '}
                      <span className="text-red-500 font-bold">*</span>
                    </label>
                    {isNameChangeForm && (
                      <FieldAudioSpeakerButton
                        autoPlay={currentPage === 2 && isNameChangeForm && !hasAutoPlayedPresentNameRef.current}
                        onAutoPlayHandled={() => {
                          hasAutoPlayedPresentNameRef.current = true;
                        }}
                      />
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={firstPartyName}
                    onChange={(e) => setFirstPartyName(e.target.value)}
                    placeholder={getPlaceholder('e.g. Ramesh Kumar Sharma')}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                {/* Father's / Husband's Name & Age / DOB Picker */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Father's / Husband's Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={firstPartyFatherName}
                      onChange={(e) => setFirstPartyFatherName(e.target.value)}
                      placeholder={getPlaceholder('e.g. Late Shri Prem Nath Sharma')}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <DateOfBirthPicker
                      label="Age / Date of Birth"
                      value={firstPartyAgeOrIncDate}
                      onChange={setFirstPartyAgeOrIncDate}
                      required={true}
                      allowAgeMode={isAntiRaggingForm}
                      placeholder="DD/MM/YYYY"
                      helperText={showExampleDetails ? 'Format: DD/MM/YYYY' : undefined}
                      highlightOptionalWord={isUsedElectronicsForm}
                    />
                  </div>
                </div>

                {/* Permanent Address with Standardized 7-Field Group */}
                <AddressFieldGroup
                  label="Permanent Registered Address"
                  value={firstPartyAddress}
                  onChangeAddress={(fullAddr, details) => {
                    setFirstPartyAddress(fullAddr);
                    if (details) setFirstPartyAddressDetails(details);
                  }}
                  required
                  highlightOptionalWord={isUsedElectronicsForm}
                />

                {/* Email, Mobile, PAN (No Aadhaar; PAN hidden when minor applicant < 18 opens Guardian Page) */}
                <div className={`grid grid-cols-1 ${isMinorGuardianFlow ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-3`}>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address <span className="text-red-500 font-bold">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={firstPartyEmail}
                      onChange={(e) => setFirstPartyEmail(e.target.value)}
                      placeholder={getPlaceholder('ramesh@example.com')}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Mobile Number <span className="text-red-500 font-bold">*</span>
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={firstPartyMobile}
                      onChange={(e) => setFirstPartyMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder={getPlaceholder('9876543210')}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  {!isMinorGuardianFlow && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      PAN Number{' '}
                      {effectiveFirstPartyPan === 'mandatory' ? (
                        <>
                          <span className="text-red-500 font-bold">*</span>
                          {docIdRule.panMandatoryMinAge !== undefined && (
                            <span className="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#FFF8E7] text-amber-800 border border-amber-200/80 text-[10px] font-semibold">
                              (Age {docIdRule.panMandatoryMinAge}+)
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-slate-400 font-normal">
                          {docIdRule.panMandatoryMinAge !== undefined ? (
                            <>
                              (<OptionalWord highlight={isUsedElectronicsForm} /> if Age &lt; {docIdRule.panMandatoryMinAge})
                            </>
                          ) : (
                            <>
                              (<OptionalWord highlight={isUsedElectronicsForm} />)
                            </>
                          )}
                        </span>
                      )}
                    </label>
                    <SmartPanInput
                      required={effectiveFirstPartyPan === 'mandatory'}
                      value={firstPartyPan}
                      onValueChange={(val) => handlePanInput(val, setFirstPartyPan)}
                      placeholder={getPlaceholder('ABCDE1234F')}
                      ariaLabel="First Party PAN Number"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* ================= PAGE 3A: MINOR GUARDIAN / PARENT DETAILS (Under 18 Applicant) ================= */}
        {currentPage === 3 && isMinorGuardianFlow && (
          <NameChangeMinorGuardianPage
            value={minorGuardianDetails}
            onChange={setMinorGuardianDetails}
            minorAddressDetails={firstPartyAddressDetails}
            minorFullAddress={firstPartyAddress}
          />
        )}

        {/* ================= PAGE 3B: ANTI-RAGGING AFFIDAVIT ROLE & PARENT/GUARDIAN DETAILS ================= */}
        {currentPage === 3 && isAntiRaggingForm && (
          <AntiRaggingRolePage
            value={antiRaggingRoleDetails}
            onChange={setAntiRaggingRoleDetails}
            studentAddressDetails={firstPartyAddressDetails}
            studentFullAddress={firstPartyAddress}
            isMinorStudent={isAntiRaggingMinorStudent}
          />
        )}

        {/* ================= PAGE 3: SECOND PARTY (Only for Bilateral) ================= */}
        {currentPage === 3 && !isUnilateral && (
          <div className="space-y-4 animate-fadeIn">
            {/* Page 3 Distinct Header - Soft eye-friendly styling */}
            <div className="-mt-1 bg-slate-50 text-slate-900 rounded-2xl p-3.5 sm:p-4 shadow-2xs border border-slate-200 mb-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center font-black text-base border border-indigo-200">
                  2
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black tracking-wide uppercase text-slate-900">
                    2nd Party Details Only
                  </h3>
                  <p className="text-xs text-slate-600 font-medium">
                    {docConfig.secondPartyRole}
                  </p>
                </div>
              </div>
            </div>

            {/* Entity Type: Label on Top, options wide & spacious below */}
            <div className="pb-3 border-b border-slate-200">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Entity Type <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] font-semibold text-slate-500 uppercase">
                  {docConfig.secondPartyRole}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSecondPartyEntityType('Individual')}
                  className={`py-2.5 px-4 rounded-xl font-bold transition-all text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2 ${
                    secondPartyEntityType === 'Individual'
                      ? 'bg-[#15803d] text-white shadow-sm ring-2 ring-[#15803d]/30'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300'
                  }`}
                >
                  <User className="w-4 h-4" />
                  <span>Individual</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSecondPartyEntityType('Company')}
                  className={`py-2.5 px-4 rounded-xl font-bold transition-all text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2 ${
                    secondPartyEntityType === 'Company'
                      ? 'bg-[#15803d] text-white shadow-sm ring-2 ring-[#15803d]/30'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  <span>Company / Firm</span>
                </button>
              </div>
            </div>

            {secondPartyEntityType === 'Company' ? (
              <CompanyEntityFields
                partyLabel="Second Party"
                companyDetails={secondPartyCompanyDetails}
                onChangeCompanyDetails={setSecondPartyCompanyDetails}
                entityName={secondPartyName}
                onEntityNameChange={setSecondPartyName}
                signatoryName={secondPartySignatory}
                onSignatoryNameChange={setSecondPartySignatory}
                designation={secondPartyDesignation}
                onDesignationChange={setSecondPartyDesignation}
                customDesignation={secondPartyCustomDesignation}
                onCustomDesignationChange={setSecondPartyCustomDesignation}
                incorporationDate={secondPartyAgeOrIncDate}
                onIncorporationDateChange={setSecondPartyAgeOrIncDate}
                registeredAddress={secondPartyAddress}
                onRegisteredAddressChange={setSecondPartyAddress}
                email={secondPartyEmail}
                onEmailChange={setSecondPartyEmail}
                mobile={secondPartyMobile}
                onMobileChange={setSecondPartyMobile}
                companyPan={secondPartyPan}
                onCompanyPanChange={setSecondPartyPan}
                entityAuthConfirmed={secondPartyEntityAuthConfirmed}
                onEntityAuthConfirmedChange={(val) => {
                  setSecondPartyEntityAuthConfirmed(val);
                  if (val) setShowSecondPartyEntityAuthError(false);
                }}
                showEntityAuthError={showSecondPartyEntityAuthError}
                highlightOptionalWord={isUsedElectronicsForm}
              />
            ) : (
              <>
                {/* Full Legal Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Legal Name <span className="text-red-500 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={secondPartyName}
                    onChange={(e) => setSecondPartyName(e.target.value)}
                    placeholder={getPlaceholder('e.g. Priya Sharma')}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                {/* Father's / Husband's Name & Age / DOB Picker */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Father's / Husband's Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={secondPartyFatherName}
                      onChange={(e) => setSecondPartyFatherName(e.target.value)}
                      placeholder={getPlaceholder('e.g. Shri Rajesh Sharma')}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <DateOfBirthPicker
                      label="Age / Date of Birth"
                      value={secondPartyAgeOrIncDate}
                      onChange={setSecondPartyAgeOrIncDate}
                      required={true}
                      placeholder="DD/MM/YYYY"
                      helperText={showExampleDetails ? 'Format: DD/MM/YYYY' : undefined}
                      highlightOptionalWord={isUsedElectronicsForm}
                    />
                  </div>
                </div>

                {/* Permanent Address with Standardized 7-Field Group */}
                <AddressFieldGroup
                  label="Permanent Registered Address"
                  value={secondPartyAddress}
                  onChangeAddress={(fullAddr, details) => {
                    setSecondPartyAddress(fullAddr);
                    if (details) setSecondPartyAddressDetails(details);
                  }}
                  required
                  highlightOptionalWord={isUsedElectronicsForm}
                />

                {/* Email, Mobile, PAN (No Aadhaar) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address <span className="text-red-500 font-bold">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={secondPartyEmail}
                      onChange={(e) => setSecondPartyEmail(e.target.value)}
                      placeholder={getPlaceholder('priya@example.com')}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Mobile Number <span className="text-red-500 font-bold">*</span>
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={secondPartyMobile}
                      onChange={(e) => setSecondPartyMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder={getPlaceholder('9811122334')}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      PAN Number {effectiveSecondPartyPan === 'mandatory' ? <span className="text-red-500 font-bold">*</span> : effectiveSecondPartyPan === 'optional' ? <span className="text-slate-400 font-normal">(<OptionalWord highlight={isUsedElectronicsForm} />)</span> : <span className="text-slate-400 font-normal">(N/A)</span>}
                    </label>
                    <SmartPanInput
                      required={effectiveSecondPartyPan === 'mandatory'}
                      value={secondPartyPan}
                      onValueChange={(val) => handlePanInput(val, setSecondPartyPan)}
                      placeholder={getPlaceholder('FGHIJ5678K')}
                      ariaLabel="Second Party PAN Number"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ================= PAGE 4: CORE DOCUMENT SPECIFICS ================= */}
        {currentPage === 4 && (
          <div className="space-y-5 animate-fadeIn">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Document Specific Parameters
              </span>
              <p className="text-xs text-slate-600 mt-0.5">
                Configure primary commercials, timelines, and specialized covenants for this deed.
              </p>
            </div>

            {isContentRightsForm ? (
              <div className="space-y-6">
                <ContentRightsPage4
                  value={contentRightsDetails}
                  onChange={setContentRightsDetails}
                />
                <div className={TOPIC_DIVIDER_CLASS}>
                  <SignatoryAuthoritySection
                    topicNumber={16}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                </div>
              </div>
            ) : isCopyrightTransferForm ? (
              <div className="space-y-6">
                <CopyrightTransferPage4
                  value={copyrightTransferDetails}
                  onChange={setCopyrightTransferDetails}
                />
                <div className={TOPIC_DIVIDER_CLASS}>
                  <SignatoryAuthoritySection
                    topicNumber={18}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                </div>
              </div>
            ) : isCreatorSponsorshipForm ? (
              <div className="space-y-6">
                <CreatorSponsorshipPage4
                  value={creatorDetails}
                  onChange={setCreatorDetails}
                />
                <div className={TOPIC_DIVIDER_CLASS}>
                  <AgreementValiditySection
                    topicNumber={16}
                    value={agreementValidity}
                    onChange={setAgreementValidity}
                  />
                </div>
                <div className={TOPIC_DIVIDER_CLASS}>
                  <SignatoryAuthoritySection
                    topicNumber={17}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                </div>
              </div>
            ) : isFreelancerForm ? (
              <div className="space-y-6">
                <FreelancerServicePage4
                  value={freelancerDetails}
                  onChange={setFreelancerDetails}
                />
                <div className={TOPIC_DIVIDER_CLASS}>
                  <SignatoryAuthoritySection
                    topicNumber={12}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                </div>
                <FreelancerOwnRulesSection
                  topicNumber={13}
                  value={freelancerDetails}
                  onChange={setFreelancerDetails}
                />
              </div>
            ) : isNdaForm ? (
              <div className="space-y-6">
                <NdaPage4
                  value={ndaDetails}
                  onChange={setNdaDetails}
                />
                <div className={TOPIC_DIVIDER_CLASS}>
                  <SignatoryAuthoritySection
                    topicNumber={13}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                </div>
                <NdaOwnRulesSection
                  topicNumber={14}
                  value={ndaDetails}
                  onChange={setNdaDetails}
                />
              </div>
            ) : isVideoAudioForm ? (
              <div className="space-y-6">
                <VideoAudioReleasePage4
                  value={videoAudioDetails}
                  onChange={setVideoAudioDetails}
                />
                <div className={TOPIC_DIVIDER_CLASS}>
                  <SignatoryAuthoritySection
                    topicNumber={10}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                </div>
                <VideoAudioOwnRulesSection
                  topicNumber={11}
                  value={videoAudioDetails}
                  onChange={setVideoAudioDetails}
                />
              </div>
            ) : isProprietorshipForm ? (
              <div className="space-y-6">
                <ProprietorshipDeedPage4
                  value={proprietorshipDetails}
                  onChange={setProprietorshipDetails}
                />
                <div className={TOPIC_DIVIDER_CLASS}>
                  <SignatoryAuthoritySection
                    topicNumber={9}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                </div>
                <ProprietorshipSoleOwnershipSection
                  topicNumber={10}
                  checked={proprietorshipDetails.soleOwnershipDeclared}
                  onChange={(checked) => {
                    setProprietorshipDetails((prev) => ({
                      ...prev,
                      soleOwnershipDeclared: checked
                    }));
                    if (checked) setShowSoleOwnershipError(false);
                  }}
                  showError={showSoleOwnershipError}
                />
              </div>
            ) : isFounderForm ? (
              <div className="space-y-6">
                <FounderAgreementPage4
                  value={founderDetails}
                  onChange={setFounderDetails}
                />
                <div className={TOPIC_DIVIDER_CLASS}>
                  <SignatoryAuthoritySection
                    topicNumber={14}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                </div>
              </div>
            ) : isEquipmentLeaseForm ? (
              <div className="space-y-6">
                <EquipmentLeasePage4
                  value={equipmentLeaseDetails}
                  onChange={setEquipmentLeaseDetails}
                />
                <div className={TOPIC_DIVIDER_CLASS}>
                  <SignatoryAuthoritySection
                    topicNumber={14}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                </div>
                <EquipmentLeaseOwnRulesSection
                  topicNumber={15}
                  value={equipmentLeaseDetails}
                  onChange={setEquipmentLeaseDetails}
                />
              </div>
            ) : isDeclarationLetterForm ? (
              <DeclarationLetterPage4
                value={declarationLetterDetails}
                onChange={setDeclarationLetterDetails}
                onSigningStateManualEdit={() => setVerificationStateTouched(true)}
                onSigningCityManualEdit={() => setVerificationCityTouched(true)}
              />
            ) : isOldVehicleDeclarationForm ? (
              <OldVehicleDeclarationPage4
                value={oldVehicleDeclarationDetails}
                onChange={setOldVehicleDeclarationDetails}
                onCityWhereSignedManualEdit={() => setVerificationCityTouched(true)}
                signatorySection={
                  <SignatoryAuthoritySection
                    topicNumber={8}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                }
              />
            ) : isUsedElectronicsForm ? (
              <UsedElectronicsSalesPage4
                value={usedElectronicsDetails}
                onChange={setUsedElectronicsDetails}
                onHandoverCityManualEdit={() => setVerificationCityTouched(true)}
                renderSignatorySection={(topicNumber) => (
                  <SignatoryAuthoritySection
                    topicNumber={topicNumber}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                )}
              />
            ) : isNameChangeForm ? (
              <NameChangeAffidavitPage4
                value={nameChangeDetails}
                onChange={setNameChangeDetails}
                onVerificationStateManualEdit={() => setVerificationStateTouched(true)}
                onVerificationCityManualEdit={() => setVerificationCityTouched(true)}
              />
            ) : isAddressProofForm ? (
              <AddressProofAffidavitPage4
                value={addressProofDetails}
                onChange={setAddressProofDetails}
                firstPartyAddressDetails={firstPartyAddressDetails}
                onVerificationStateManualEdit={() => setVerificationStateTouched(true)}
                onVerificationCityManualEdit={() => setVerificationCityTouched(true)}
              />
            ) : isDobCorrectionForm ? (
              <DobCorrectionAffidavitPage4
                value={dobCorrectionDetails}
                onChange={setDobCorrectionDetails}
                onVerificationStateManualEdit={() => setVerificationStateTouched(true)}
                onVerificationCityManualEdit={() => setVerificationCityTouched(true)}
              />
            ) : isLossOfDocumentForm ? (
              <LossOfDocumentAffidavitPage4
                value={lossOfDocumentDetails}
                onChange={setLossOfDocumentDetails}
                onVerificationStateManualEdit={() => setVerificationStateTouched(true)}
                onVerificationCityManualEdit={() => setVerificationCityTouched(true)}
              />
            ) : isAntiRaggingForm ? (
              <AntiRaggingAffidavitPage4
                value={antiRaggingDetails}
                onChange={setAntiRaggingDetails}
                onVerificationStateManualEdit={() => setVerificationStateTouched(true)}
                onVerificationCityManualEdit={() => setVerificationCityTouched(true)}
              />
            ) : isGapYearForm ? (
              <GapYearAffidavitPage4
                value={gapYearDetails}
                onChange={setGapYearDetails}
                onVerificationStateManualEdit={() => setVerificationStateTouched(true)}
                onVerificationCityManualEdit={() => setVerificationCityTouched(true)}
              />
            ) : isIncomeForm ? (
              <IncomeAffidavitPage4
                value={incomeDetails}
                onChange={setIncomeDetails}
                onVerificationStateManualEdit={() => setVerificationStateTouched(true)}
                onVerificationCityManualEdit={() => setVerificationCityTouched(true)}
              />
            ) : isUnemploymentForm ? (
              <UnemploymentAffidavitPage4
                value={unemploymentDetails}
                onChange={setUnemploymentDetails}
                onVerificationStateManualEdit={() => setVerificationStateTouched(true)}
                onVerificationCityManualEdit={() => setVerificationCityTouched(true)}
              />
            ) : isFirstChildForm ? (
              <FirstChildAffidavitPage4
                value={firstChildDetails}
                onChange={setFirstChildDetails}
                deponentRelation={firstChildRelation}
                deponentOtherRelation={firstChildOtherRelation}
                onVerificationStateManualEdit={() => setVerificationStateTouched(true)}
                onVerificationCityManualEdit={() => setVerificationCityTouched(true)}
              />
            ) : isSingleGirlChildForm ? (
              <SingleGirlChildAffidavitPage4
                value={singleGirlChildDetails}
                onChange={setSingleGirlChildDetails}
                deponentRelation={singleGirlChildRelation}
                deponentOtherRelation={singleGirlChildOtherRelation}
                onVerificationStateManualEdit={() => setVerificationStateTouched(true)}
                onVerificationCityManualEdit={() => setVerificationCityTouched(true)}
              />
            ) : (
              <div className="space-y-6">
                {/* 1. Deliverables & Scope of Work */}
                <div className="space-y-2">
                  <TopicHeader
                    number={1}
                    title="Deliverables & Scope of Work"
                    question="What are the exact commitments, deliverables, or declaration facts?"
                    required
                  />
                  <AutoExpandTextarea
                    minRows={2}
                    value={scopeOfWork}
                    onChange={(e) => setScopeOfWork(e.target.value)}
                    placeholder={getPlaceholder('Detail the exact commitments, deliverables, or declaration facts...')}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                {/* 2 & 3. Commercial Considerations & Duration */}
                <div className={`${TOPIC_DIVIDER_CLASS} grid grid-cols-1 sm:grid-cols-2 gap-4`}>
                  <div className="space-y-2">
                    <TopicHeader
                      number={2}
                      title="Financial Consideration / Fee (₹)"
                      question="What is the agreed fee or financial consideration?"
                      required
                    />
                    <input
                      type="text"
                      value={considerationAmount}
                      onChange={(e) => setConsiderationAmount(e.target.value)}
                      placeholder={getPlaceholder('e.g. 50,000 or Nil (for family deeds)')}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="space-y-2">
                    <TopicHeader
                      number={3}
                      title={isRentOrLeaseDoc ? 'Validity / Duration (Max 11 Months)' : 'Validity / Duration'}
                      question="What is the term or validity duration?"
                      required
                    />
                    {isRentOrLeaseDoc ? (
                      <div>
                        <WhiteSelect
                          variant="compact"
                          value={durationMonths}
                          placeholder="Select duration"
                          onChange={setDurationMonths}
                          aria-label="Validity / Duration"
                          options={[
                            { value: '11 Months', label: '11 Months (Registration Exempt)' },
                            '10 Months',
                            '9 Months',
                            '8 Months',
                            '7 Months',
                            '6 Months',
                            '5 Months',
                            '4 Months',
                            '3 Months',
                            '2 Months',
                            '1 Month'
                          ]}
                        />
                        <span className="text-[10px] text-blue-700 mt-1 block">
                          Legal Rule: Under the Registration Act 1908, 11 months is the standard limit for unregistered lease agreements.
                        </span>
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={durationMonths}
                        onChange={(e) => setDurationMonths(e.target.value)}
                        placeholder={getPlaceholder('e.g. 11 Months / 1 Year / Perpetual')}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    )}
                  </div>
                </div>

                {/* 4 & 5. Territory & Notice Period */}
                <div className={`${TOPIC_DIVIDER_CLASS} grid grid-cols-1 sm:grid-cols-2 gap-4`}>
                  <div className="space-y-2">
                    <TopicHeader
                      number={4}
                      title="Territory / Platforms"
                      question="Where will this agreement or deed apply?"
                      required
                    />
                    <input
                      type="text"
                      value={exclusivityTerritory}
                      onChange={(e) => setExclusivityTerritory(e.target.value)}
                      placeholder={getPlaceholder('e.g. Pan India / Instagram & YouTube')}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="space-y-2">
                    <TopicHeader
                      number={5}
                      title="Termination / Notice Period"
                      question="How much notice is required to terminate early?"
                      required
                    />
                    <input
                      type="text"
                      value={noticePeriod}
                      onChange={(e) => setNoticePeriod(e.target.value)}
                      placeholder={getPlaceholder('e.g. 15 Days written notice')}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                {!isRentOrLeaseDoc && (
                  <div className={TOPIC_DIVIDER_CLASS}>
                    <AgreementValiditySection
                      topicNumber={6}
                      value={agreementValidity}
                      onChange={setAgreementValidity}
                      isAffidavit={isAffidavitDoc}
                    />
                  </div>
                )}

                <div className={TOPIC_DIVIDER_CLASS}>
                  <SignatoryAuthoritySection
                    topicNumber={isRentOrLeaseDoc ? 6 : 7}
                    checked={signatoryAuthorized}
                    onChange={(checked) => {
                      setSignatoryAuthorized(checked);
                      if (checked) setShowSignatoryError(false);
                    }}
                    showError={showSignatoryError}
                    isEntity={firstPartyEntityType === 'Company'}
                  />
                </div>
              </div>
            )}

            {/* UP Court Jurisdiction & Place of Execution (ONLY on Agreements & NOCs) */}
            {isAgreementOrNoc && (
              <UpJurisdictionExecutionSection
                startingTopicNumber={upJurisdictionStartingTopic}
                courtJurisdictionCity={upCourtJurisdiction}
                onCourtJurisdictionCityChange={setUpCourtJurisdiction}
                placeOfExecutionCity={upExecutionPlace}
                onPlaceOfExecutionCityChange={setUpExecutionPlace}
              />
            )}

            {/* Custom Terms / Policies: Key-Value Pair format */}
            {!isFreelancerForm && !isNdaForm && !isVideoAudioForm && !isProprietorshipForm && !isEquipmentLeaseForm && !isDeclarationLetterForm && !isOldVehicleDeclarationForm && !isUsedElectronicsForm && !isNameChangeForm && !isAddressProofForm && !isDobCorrectionForm && !isLossOfDocumentForm && !isAntiRaggingForm && !isGapYearForm && !isIncomeForm && !isUnemploymentForm && !isFirstChildForm && !isSingleGirlChildForm && (
            <div className="-mx-5 px-5 sm:-mx-7 sm:px-7 pt-4 border-t border-slate-200/80">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">
                    Custom Terms &amp; Policies (Key-Value Pair Format)
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Box 1: Title (Short) · Box 2: Description (Paragraph)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={addCustomTerm}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Term</span>
                </button>
              </div>

              <div className="space-y-3">
                {customTerms.map((term, index) => (
                  <div
                    key={term.id}
                    className="p-3.5 bg-slate-50/80 border border-slate-200 rounded-xl relative space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-blue-700">
                        Custom Clause #{index + 1}
                      </span>
                      {customTerms.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCustomTerm(term.id)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                          title="Remove clause"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Box 1: Title - Short */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                        Title (Short)
                      </label>
                      <input
                        type="text"
                        value={term.title}
                        onChange={(e) => updateCustomTerm(term.id, 'title', e.target.value)}
                        placeholder={getPlaceholder('e.g. No-Deletion Timeline / Exclusivity Period')}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>

                    {/* Box 2: Description - Paragraph */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                        Description (Paragraph)
                      </label>
                      <AutoExpandTextarea
                        minRows={2}
                        value={term.description}
                        onChange={(e) => updateCustomTerm(term.id, 'description', e.target.value)}
                        placeholder={getPlaceholder('Describe the exact legal condition, liability limit, or rule...')}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            )}
          </div>
        )}

        {/* ================= PAGE 5: WITNESSES, PLAN SELECTION & BILL BREAKDOWN ================= */}
        {currentPage === 5 && (
          <form onSubmit={handleSubmit} className="animate-fadeIn">
            {/* Proprietorship Declaration Deed ONLY: You shared a witness detail? (Yes / No) */}
            {isProprietorshipForm && (
              <>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      Witness Detail Selection
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      You shared a witness detail? (Yes or No)
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {(['No', 'Yes'] as const).map((choice) => (
                        <label
                          key={choice}
                          className={optionCardClass(
                            proprietorshipHasWitness === choice,
                            'p-3.5',
                            false,
                            'green'
                          )}
                        >
                          <input
                            type="radio"
                            name="proprietorshipHasWitness"
                            checked={proprietorshipHasWitness === choice}
                            onChange={() => setProprietorshipHasWitness(choice)}
                            className="sr-only"
                          />
                          <CircleIndicator checked={proprietorshipHasWitness === choice} accent="green" />
                          <span className="text-xs sm:text-sm font-bold text-black">{choice}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {proprietorshipHasWitness === 'Yes' && (
                    <div className="space-y-4 pt-2 animate-fadeIn">
                      <WitnessDetailsCard
                        witnessNumber={1}
                        name={w1Name}
                        onNameChange={setW1Name}
                        fatherName={w1FatherName}
                        onFatherNameChange={setW1FatherName}
                        profession={w1Profession}
                        onProfessionChange={setW1Profession}
                        email={w1Email}
                        onEmailChange={setW1Email}
                        isAbove18={w1Above18}
                        onIsAbove18Change={setW1Above18}
                        mobile={w1Mobile}
                        onMobileChange={setW1Mobile}
                        address={w1Address}
                        onAddressChange={setW1Address}
                        showAadhaarLast4={selectedPlan === 'self_sign'}
                        aadhaarLast4={w1AadhaarLast4}
                        onAadhaarLast4Change={setW1AadhaarLast4}
                      />
                      <WitnessDetailsCard
                        witnessNumber={2}
                        name={w2Name}
                        onNameChange={setW2Name}
                        fatherName={w2FatherName}
                        onFatherNameChange={setW2FatherName}
                        profession={w2Profession}
                        onProfessionChange={setW2Profession}
                        email={w2Email}
                        onEmailChange={setW2Email}
                        isAbove18={w2Above18}
                        onIsAbove18Change={setW2Above18}
                        mobile={w2Mobile}
                        onMobileChange={setW2Mobile}
                        address={w2Address}
                        onAddressChange={setW2Address}
                        showAadhaarLast4={selectedPlan === 'self_sign'}
                        aadhaarLast4={w2AadhaarLast4}
                        onAadhaarLast4Change={setW2AadhaarLast4}
                      />
                    </div>
                  )}
                </div>
                <div className={CHECKOUT_PAGE_SPLIT_CLASS} aria-hidden="true" />
              </>
            )}

            {/* 3 Simple Checkout Plans + Optional With Witness Sign (+₹49) + Shipping Form */}
            <CheckoutPlansSection
              pricing={pricing}
              selectedPlan={selectedPlan}
              onSelectPlan={setSelectedPlan}
              withWitnessSign={withWitnessSign}
              onToggleWitnessSign={setWithWitnessSign}
              aadhaarLast4={selfSignAadhaarLast4}
              onAadhaarLast4Change={setSelfSignAadhaarLast4}
              showSecondPartyAadhaar={!isUnilateral}
              firstPartyLabelName={resolvedFirstPartyAadhaarName}
              secondPartyLabelName={resolvedSecondPartyAadhaarName}
              secondPartyAadhaarLast4={selfSignSecondPartyAadhaarLast4}
              onSecondPartyAadhaarLast4Change={setSelfSignSecondPartyAadhaarLast4}
              firstPartyAadhaarSourceHint={
                midFormFirstPartyAadhaarLast4.length === 4 &&
                cleanAadhaar4(selfSignAadhaarLast4) === midFormFirstPartyAadhaarLast4
                  ? 'Auto-filled from the Aadhaar number you already entered in your form details.'
                  : undefined
              }
              witnessSection={
                <div className="space-y-4">
                  <WitnessDetailsCard
                    witnessNumber={1}
                    name={w1Name}
                    onNameChange={setW1Name}
                    fatherName={w1FatherName}
                    onFatherNameChange={setW1FatherName}
                    profession={w1Profession}
                    onProfessionChange={setW1Profession}
                    email={w1Email}
                    onEmailChange={setW1Email}
                    isAbove18={w1Above18}
                    onIsAbove18Change={setW1Above18}
                    mobile={w1Mobile}
                    onMobileChange={setW1Mobile}
                    address={w1Address}
                    onAddressChange={setW1Address}
                    highlightOptionalWord={isUsedElectronicsForm}
                    showAadhaarLast4={selectedPlan === 'self_sign'}
                    aadhaarLast4={w1AadhaarLast4}
                    onAadhaarLast4Change={setW1AadhaarLast4}
                  />

                  <WitnessDetailsCard
                    witnessNumber={2}
                    name={w2Name}
                    onNameChange={setW2Name}
                    fatherName={w2FatherName}
                    onFatherNameChange={setW2FatherName}
                    profession={w2Profession}
                    onProfessionChange={setW2Profession}
                    email={w2Email}
                    onEmailChange={setW2Email}
                    isAbove18={w2Above18}
                    onIsAbove18Change={setW2Above18}
                    mobile={w2Mobile}
                    onMobileChange={setW2Mobile}
                    address={w2Address}
                    onAddressChange={setW2Address}
                    highlightOptionalWord={isUsedElectronicsForm}
                    showAadhaarLast4={selectedPlan === 'self_sign'}
                    aadhaarLast4={w2AadhaarLast4}
                    onAadhaarLast4Change={setW2AadhaarLast4}
                  />
                </div>
              }
              shippingSection={
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3 animate-fadeIn">
                  <div className="flex items-start gap-2.5 text-amber-900 text-xs sm:text-sm">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>Important Dispatch Timeline Notice:</strong>
                      <p className="mt-0.5 text-amber-800">
                        Delivery will take <strong>2 business days</strong> for physical dispatch via Speed Post. Your digital copy will still be provided immediately within <strong>1-2 hours</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-amber-200/70 space-y-3">
                    <span className="text-xs font-bold text-amber-950 uppercase tracking-wider block">
                      Doorstep Shipping Details
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-0.5">
                          Recipient Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={shippingRecipientName}
                          onChange={(e) => setShippingRecipientName(e.target.value)}
                          placeholder={getPlaceholder('e.g. Ramesh Kumar')}
                          className="w-full bg-white border border-amber-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-0.5">
                          Delivery Phone Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          required
                          value={shippingPhone}
                          onChange={(e) => setShippingPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                          placeholder={getPlaceholder('9876543210')}
                          className="w-full bg-white border border-amber-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <AddressFieldGroup
                      label="Delivery Shipping Address"
                      variant="standard"
                      defaultState={selectedState || 'Uttar Pradesh'}
                      value={shippingAddress}
                      onChangeAddress={(fullAddr, details) => {
                        setShippingAddress(fullAddr);
                        if (details?.pincode !== undefined) {
                          setShippingPincode(details.pincode);
                        }
                      }}
                      required
                      className="bg-white"
                      highlightOptionalWord={isUsedElectronicsForm}
                    />
                  </div>
                </div>
              }
            />

            {/* Final Legal Declaration & Platform Disclaimer (Scrollable Notice + 5 Required Checkboxes) */}
            <FinalLegalDeclarationSection
              declarations={declarations}
              onChange={(next) => {
                setDeclarations(next);
                if (consentError) setConsentError(null);
              }}
              noticeVersion={consentNoticeVersion}
              context={{ documentType: selectedDocTitle }}
              errorMessage={consentError}
            />

            <div className={CHECKOUT_PAGE_SPLIT_CLASS} aria-hidden="true" />

            {/* Bill Breakdown & Disbursements */}
            <CheckoutBillBreakdown
              pricing={pricing}
              stateName={selectedState}
              luckyDiscountPercent={luckyDiscountPercent}
              onWinLuckyDiscount={setLuckyDiscountPercent}
            />

            {/* Bottom Actions */}
            <div className="flex items-center justify-between pt-5 mt-6 border-t border-slate-200">
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting || !declarations.every(Boolean)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#15803d] hover:bg-[#166534] active:bg-[#14532d] text-white font-bold text-xs sm:text-sm shadow-md disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer transition-all"
              >
                {isSubmitting ? 'Submitting...' : 'I Agree & Submit'}
                <CheckCircle2 className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* Step Navigation Controls for Pages 1 to 4 */}
        {currentPage < 5 && (
          <div className="flex items-center justify-between pt-6 border-t border-slate-200 mt-6">
            <button
              type="button"
              onClick={currentPage === 1 ? onBack : handlePrev}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{currentPage === 1 ? 'Cancel' : 'Previous'}</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs sm:text-sm shadow-xs cursor-pointer transition-all"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
      )}
      </HorizontalSwipeContainer>
    </div>
  );
};
