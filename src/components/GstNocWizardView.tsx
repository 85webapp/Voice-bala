import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Building2,
  ShieldCheck,
  Plus,
  Trash2,
  Sparkles,
  UploadCloud,
  Layers,
  FileCheck2,
  AlertCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { AddressFieldGroup, AddressData } from './AddressFieldGroup';
import { DateOfBirthPicker } from './DateOfBirthPicker';
import {
  PropertyBoundariesSection,
  PropertyBoundariesState,
  createInitialPropertyBoundaries,
  formatSingleBoundary
} from './PropertyBoundariesSection';
import { WhiteSelect } from './WhiteSelect';
import { WitnessDetailsCard } from './WitnessDetailsCard';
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
import { InAppMediaUploadButton } from './InAppMediaUpload';
import { SmartPanInput } from './SmartIdentityInputs';
import { clearValidationHighlights } from '../utils/validationHighlight';
import { UpJurisdictionExecutionSection } from './UpJurisdictionExecutionSection';
import { LuckyDiscountPercent } from './TryYourLuckModal';
import {
  AgreementValiditySection,
  AgreementValidityValue,
  DEFAULT_AGREEMENT_VALIDITY,
  AGREEMENT_VALIDITY_OPTIONS_LABELS,
  formatAgreementValidity,
  isAgreementValidityValid
} from './AgreementValiditySection';
import {
  COMPANY_SUBTYPE_OPTIONS,
  COMPANY_DESIGNATION_OPTIONS,
  ENTITY_AUTH_CONFIRM_LABEL,
  getCompanyFieldLabels,
  getCompanyRegFieldMeta,
  isAuthDateRequired,
  isGstinRequiredForSubType
} from './CompanyEntityFields';
import { LegalDocument, OrderItem } from '../types';
import { STATE_CATEGORIES, getSafeStampDuty } from '../data/stampDutyMatrix';
import { useExampleDetails } from '../hooks/useExampleDetails';
import {
  encryptFormDataAndSign,
  submitOrderInBackground,
  getInstantCandidateOrderId,
  getCachedConsentNoticeConfig,
  prefetchWizardNetworking,
  UploadedDocumentPayload,
  fieldEntry,
  checkboxEntry,
  buildAddressAnnotatedFields,
  buildSubmissionOverview,
  readFileAsUploadPayload,
  fetchConsentNoticeVersion,
  getDefaultNoticeVersion,
  buildConsentProof
} from '../services/encryptionService';
import { showToast } from '../services/toastService';
import { stopServiceVoice } from '../services/googleVoiceGuidance';
import { VoiceGuidanceButton } from './VoiceGuidanceButton';
import { useBackDepth, useBackStep } from '../utils/backNavigation';
import { AnimatedConfirmationBadge } from './AnimatedConfirmationBadge';
import { OrderSubmissionCelebrationOverlay } from './OrderSubmissionCelebrationOverlay';
import {
  FinalLegalDeclarationSection,
  DEFAULT_FINAL_LEGAL_DECLARATIONS
} from './FinalLegalDeclarationSection';
import { FormRequestTabBar, HorizontalSwipeContainer, WizardModeTab } from './FormRequestTabBar';
import { QuickCallbackRequestPanel } from './QuickCallbackRequestPanel';
import { TopicHeader } from './TopicHeader';
import { SignatoryAuthoritySection, getSignatoryAuthorityCopy } from './SignatoryAuthoritySection';
import {
  CircleIndicator,
  TOPIC_DIVIDER_CLASS,
  optionCardClass
} from './OptionControl';

interface GstNocWizardViewProps {
  document: LegalDocument;
  onBack: () => void;
  onOrderCreated: (order: OrderItem) => void;
  onNavigateToDashboard: () => void;
}

interface CoOwner {
  id: string;
  name: string;
  pan: string;
}

interface CustomGstClause {
  id: string;
  header: string;
  description: string;
}

type StepId = '1' | '2' | '3' | '3B' | '4' | '5';

export const GstNocWizardView: React.FC<GstNocWizardViewProps> = ({
  document: initialDoc,
  onBack,
  onOrderCreated,
  onNavigateToDashboard
}) => {
  const { showExampleDetails, getPlaceholder } = useExampleDetails();
  const showExample = showExampleDetails;
  const [activeTab, setActiveTab] = useState<WizardModeTab>('form');
  const [currentPage, setCurrentPage] = useState<StepId>('1');

  useEffect(() => {
    return () => {
      stopServiceVoice();
    };
  }, []);

  // --- PAGE 1: PREMISES TYPE & GEOGRAPHIC JURISDICTION ---
  const [premisesType, setPremisesType] = useState<string>('Commercial Building / Shop / Office');
  const [selectedState, setSelectedState] = useState<string>('Uttar Pradesh');

  // Recommended stamp
  const recommendedStamp = useMemo(() => {
    return getSafeStampDuty('Landlord NOC for GST', selectedState);
  }, [selectedState]);

  // Stamp Paper Procurement Mode & Denomination
  const [stampProcurementMode, setStampProcurementMode] = useState<'estamp' | 'physical_upload'>('estamp');
  const [physicalStampFile, setPhysicalStampFile] = useState<UploadedDocumentPayload | null>(null);
  const physicalStampUploaded = Boolean(physicalStampFile);

  const [stampValue, setStampValue] = useState<number>(100);
  const [customStampValue, setCustomStampValue] = useState<string>('');
  const [stampCostBorneBy, setStampCostBorneBy] = useState<string>('First Party (Landlord / Owner)');
  const [customSplitText, setCustomSplitText] = useState<string>('');

  const activeStampValue = useMemo(() => {
    return stampValue === -1 ? Number(customStampValue) || 0 : stampValue;
  }, [stampValue, customStampValue]);

  const isStampBelowThreshold = useMemo(() => {
    return activeStampValue < recommendedStamp;
  }, [activeStampValue, recommendedStamp]);

  // --- PAGE 2: THE GRANTOR - LANDLORD'S TAX IDENTITY ---
  const [ownershipStatus, setOwnershipStatus] = useState<string>('Sole Owner');
  const [landlordName, setLandlordName] = useState('');
  const [landlordFatherName, setLandlordFatherName] = useState('');
  const [landlordAddress, setLandlordAddress] = useState('');
  const [landlordAddressDetails, setLandlordAddressDetails] = useState<AddressData | null>(null);
  const [landlordPan, setLandlordPan] = useState('');
  const [landlordMobile, setLandlordMobile] = useState('');
  const [landlordEmail, setLandlordEmail] = useState('');

  // Dynamic Ownership Extension
  const [coOwners, setCoOwners] = useState<CoOwner[]>([]);
  const [corpSubType, setCorpSubType] = useState<string>('Private Limited Company (Pvt Ltd)');
  const [corpCompanyName, setCorpCompanyName] = useState('');
  const [corpCin, setCorpCin] = useState('');
  const [corpGstin, setCorpGstin] = useState('');
  const [corpIncDate, setCorpIncDate] = useState('');
  const [corpDesignation, setCorpDesignation] = useState('Director');
  const [corpAuthDate, setCorpAuthDate] = useState('');
  const [landlordEntityAuthConfirmed, setLandlordEntityAuthConfirmed] = useState(false);
  const [showLandlordEntityAuthError, setShowLandlordEntityAuthError] = useState(false);
  const [boardResolutionFile, setBoardResolutionFile] = useState<UploadedDocumentPayload | null>(null);
  const boardResolutionUploaded = Boolean(boardResolutionFile);

  const addCoOwner = () => {
    setCoOwners((prev) => [
      ...prev,
      {
        id: `co-${Date.now()}`,
        name: '',
        pan: ''
      }
    ]);
  };

  const updateCoOwner = (id: string, field: keyof CoOwner, val: string) => {
    setCoOwners((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: val } : c)));
  };

  const removeCoOwner = (id: string) => {
    setCoOwners((prev) => prev.filter((c) => c.id !== id));
  };

  // --- PAGE 3: THE GRANTEE - PROPOSED GST ENTITY ---
  const [proposedTradeName, setProposedTradeName] = useState('');
  const [legalBusinessName, setLegalBusinessName] = useState('');
  const [constitutionOfBusiness, setConstitutionOfBusiness] = useState<string>('Sole Proprietorship Firm');
  const [granteePan, setGranteePan] = useState('');
  const [granteeCin, setGranteeCin] = useState('');
  const [granteeGstin, setGranteeGstin] = useState('');
  const [granteeIncDate, setGranteeIncDate] = useState('');
  const [granteeEmail, setGranteeEmail] = useState('');
  const [granteeDesignation, setGranteeDesignation] = useState('Director');
  const [granteeAuthDate, setGranteeAuthDate] = useState('');
  const [applicantName, setApplicantName] = useState('');
  const [granteeAddress, setGranteeAddress] = useState('');
  const [granteeAddressDetails, setGranteeAddressDetails] = useState<AddressData | null>(null);
  const [granteeEntityAuthConfirmed, setGranteeEntityAuthConfirmed] = useState(false);
  const [showGranteeEntityAuthError, setShowGranteeEntityAuthError] = useState(false);
  const [signingAuthorityFile, setSigningAuthorityFile] = useState<UploadedDocumentPayload | null>(null);
  const signingAuthorityUploaded = Boolean(signingAuthorityFile);

  const handleTradeNameChange = (val: string) => {
    const cleaned = val.replace(/[@#$%^&]/g, '');
    setProposedTradeName(cleaned);
  };

  // --- PAGE 3B: PREMISES & UTILITY DOCUMENT ---
  const [premisesAddress, setPremisesAddress] = useState('');
  const [premisesAddressDetails, setPremisesAddressDetails] = useState<AddressData | null>(null);
  const [showOptionalPremisesDetails, setShowOptionalPremisesDetails] = useState(false);
  const [wardNumber, setWardNumber] = useState('');
  const [propertyTaxAssessmentNo, setPropertyTaxAssessmentNo] = useState('');
  const [buildingBoundaries, setBuildingBoundaries] = useState<PropertyBoundariesState>(() =>
    createInitialPropertyBoundaries()
  );
  const [ownershipDocType, setOwnershipDocType] = useState<string>('Electricity Bill (Not older than 2 months)');
  const [utilityDocFile, setUtilityDocFile] = useState<UploadedDocumentPayload | null>(null);
  const utilityDocUploaded = Boolean(utilityDocFile);
  const [docOwnerNameString, setDocOwnerNameString] = useState('');

  const handleRealFileObject = async (
    file: File,
    fieldLabel: string,
    setter: React.Dispatch<React.SetStateAction<UploadedDocumentPayload | null>>
  ) => {
    const payload = await readFileAsUploadPayload(file, fieldLabel);
    if (payload) {
      setter(payload);
      showToast(`${payload.fileName} attached successfully.`, 'success', 3000);
    }
  };

  // --- PAGE 4: GST COMPLIANCE & OFFICER INSPECTION CLAUSES (Nothing Pre-Selected) ---
  const [clauseRule9Physical, setClauseRule9Physical] = useState(false);
  const [clauseRule18Banner, setClauseRule18Banner] = useState(false);
  const [clauseSec35Books, setClauseSec35Books] = useState(false);
  const [clauseTaxIndemnity, setClauseTaxIndemnity] = useState(false);
  const [clauseSubmeterConsent] = useState(false);
  const [agreementValidity, setAgreementValidity] = useState<AgreementValidityValue>(DEFAULT_AGREEMENT_VALIDITY);
  const [signatoryAuthorized, setSignatoryAuthorized] = useState(false);
  const [showSignatoryError, setShowSignatoryError] = useState(false);

  // Custom Clauses default to empty array []
  const [customGstClauses, setCustomGstClauses] = useState<CustomGstClause[]>([]);

  const addCustomGstClause = () => {
    setCustomGstClauses((prev) => [
      ...prev,
      {
        id: `gst-${Date.now()}`,
        header: '',
        description: ''
      }
    ]);
  };

  const updateCustomGstClause = (id: string, field: 'header' | 'description', val: string) => {
    setCustomGstClauses((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: val } : c)));
  };

  const removeCustomGstClause = (id: string) => {
    setCustomGstClauses((prev) => prev.filter((c) => c.id !== id));
  };

  // --- PAGE 5: PLAN SELECTION, OPTIONAL WITNESSES & SUMMARY ---
  const [selectedPlan, setSelectedPlan] = useState<CheckoutPlanId>('online_esign');
  const [selfSignAadhaarLast4, setSelfSignAadhaarLast4] = useState<string>('');
  const [withWitnessSign, setWithWitnessSign] = useState<boolean>(false);

  const [witness1Name, setWitness1Name] = useState('');
  const [witness1FatherName, setWitness1FatherName] = useState('');
  const [witness1Profession, setWitness1Profession] = useState('');
  const [witness1Email, setWitness1Email] = useState('');
  const [witness1Above18, setWitness1Above18] = useState(false);
  const [witness1Address, setWitness1Address] = useState('');
  const [witness1AddressDetails, setWitness1AddressDetails] = useState<AddressData | null>(null);
  const [witness1Mobile, setWitness1Mobile] = useState('');

  const [witness2Name, setWitness2Name] = useState('');
  const [witness2FatherName, setWitness2FatherName] = useState('');
  const [witness2Profession, setWitness2Profession] = useState('');
  const [witness2Email, setWitness2Email] = useState('');
  const [witness2Above18, setWitness2Above18] = useState(false);
  const [witness2Address, setWitness2Address] = useState('');
  const [witness2AddressDetails, setWitness2AddressDetails] = useState<AddressData | null>(null);
  const [witness2Mobile, setWitness2Mobile] = useState('');

  const [luckyDiscountPercent, setLuckyDiscountPercent] = useState<LuckyDiscountPercent | null>(null);
  const [upCourtJurisdiction, setUpCourtJurisdiction] = useState('');
  const [upExecutionPlace, setUpExecutionPlace] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingAddressDetails, setShippingAddressDetails] = useState<AddressData | null>(null);
  const [shippingPincode, setShippingPincode] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [declarations, setDeclarations] = useState<boolean[]>(() => [...DEFAULT_FINAL_LEGAL_DECLARATIONS]);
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

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<OrderItem | null>(null);
  const [submissionSecurityDetails, setSubmissionSecurityDetails] = useState<{
    encryptedPayload: string;
    signature: string;
    websiteBUrl: string;
  } | null>(null);

  // Name Matching Check
  const nameMismatchDetected = useMemo(() => {
    if (!utilityDocUploaded || !docOwnerNameString.trim() || !landlordName.trim()) return false;
    const cleanL = landlordName.toLowerCase().replace(/[^a-z]/g, '');
    const cleanD = docOwnerNameString.toLowerCase().replace(/[^a-z]/g, '');
    if (cleanL === cleanD) return false;
    const tokensL = landlordName.toLowerCase().split(/\s+/);
    const tokensD = docOwnerNameString.toLowerCase().split(/\s+/);
    const common = tokensL.filter((t) => tokensD.includes(t));
    return common.length === 0;
  }, [utilityDocUploaded, docOwnerNameString, landlordName]);

  // Pricing: ZERO upfront payment!
  const pricing = useMemo(
    () =>
      calculateDocumentPricing({
        docTitleOrId: initialDoc.title || 'Landlord NOC for GST',
        planId: selectedPlan,
        stampOverride: activeStampValue,
        withWitnessSign,
        luckyDiscountPercent
      }),
    [initialDoc.title, selectedPlan, activeStampValue, withWitnessSign, luckyDiscountPercent]
  );

  // Page Navigation Validation
  const validateAndProceed = (targetNext: StepId) => {
    if (currentPage === '1') {
      if (stampProcurementMode === 'physical_upload' && !physicalStampUploaded) {
        showToast('Please upload your pre-purchased Physical Stamp Paper before proceeding.', 'warning');
        return;
      }
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (currentPage === '2') {
      const isCorpLessor = ownershipStatus === 'Authorized Director / Partner / Trustee';
      const isCorpSoleProp = isCorpLessor && corpSubType === 'Sole Proprietorship Firm';
      if (!landlordName.trim()) {
        showToast(
          isCorpLessor
            ? isCorpSoleProp
              ? 'Please provide Proprietor Full Legal Name.'
              : 'Please provide Authorized Signatory Name.'
            : 'Please provide Landlord Name.',
          'warning'
        );
        return;
      }
      if (!landlordAddress.trim()) {
        showToast(
          isCorpLessor
            ? getCompanyFieldLabels(corpSubType).addressLabel + ' is mandatory.'
            : 'Please provide complete Landlord Residential Address.',
          'warning'
        );
        return;
      }
      if (landlordPan.trim().length !== 10) {
        showToast(
          isCorpLessor
            ? `${getCompanyFieldLabels(corpSubType).panLabel} (10-character) is mandatory.`
            : 'Landlord 10-character PAN Number is mandatory.',
          'warning'
        );
        return;
      }
      if (landlordMobile.replace(/\D/g, '').length !== 10) {
        showToast('Please provide a valid 10-digit Landlord Mobile Number.', 'warning');
        return;
      }
      if (!landlordEmail.trim() || !emailRegex.test(landlordEmail.trim())) {
        showToast('Please enter a valid mandatory Landlord Email Address.', 'warning');
        return;
      }
      if (isCorpLessor) {
        const corpRegMeta = getCompanyRegFieldMeta(corpSubType);
        const corpGstinRequired = isGstinRequiredForSubType(corpSubType);
        if (!corpCompanyName.trim()) {
          showToast(`Please enter ${getCompanyFieldLabels(corpSubType).entityNameLabel}.`, 'warning');
          return;
        }
        if (corpRegMeta.required && !corpCin.trim()) {
          showToast(`Please enter ${corpRegMeta.label}.`, 'warning');
          return;
        }
        const cleanCorpGstin = corpGstin.trim().toUpperCase();
        if (corpGstinRequired && cleanCorpGstin.length !== 15) {
          showToast('Please enter a valid 15-character Company / Firm GSTIN Number.', 'warning');
          return;
        }
        if (!corpGstinRequired && cleanCorpGstin.length > 0 && cleanCorpGstin.length !== 15) {
          showToast('If entering GSTIN, please enter all 15 characters.', 'warning');
          return;
        }
        if (isAuthDateRequired(corpSubType) && !corpAuthDate.trim()) {
          showToast('Please select Board Resolution / Authorization Letter Date.', 'warning');
          return;
        }
        if (!landlordEntityAuthConfirmed) {
          setShowLandlordEntityAuthError(true);
          showToast(`Please tick "${ENTITY_AUTH_CONFIRM_LABEL}" before continuing.`, 'warning');
          return;
        }
      }
    }

    if (currentPage === '3') {
      const isGranteeCompany = constitutionOfBusiness !== 'Sole Proprietorship Firm';
      if (!proposedTradeName.trim() || !legalBusinessName.trim() || granteePan.trim().length !== 10 || !applicantName.trim()) {
        showToast('Please fill Proposed Trade Name, Business/Legal Name, valid 10-char PAN, and Proprietor/Signatory Name.', 'warning');
        return;
      }
      if (!granteeEmail.trim() || !emailRegex.test(granteeEmail.trim())) {
        showToast('Please enter a valid mandatory Official Email Address for Grantee.', 'warning');
        return;
      }
      if (isGranteeCompany) {
        const granteeRegMeta = getCompanyRegFieldMeta(constitutionOfBusiness);
        const granteeGstinRequired = isGstinRequiredForSubType(constitutionOfBusiness);
        if (granteeRegMeta.required && !granteeCin.trim()) {
          showToast(`Please enter ${granteeRegMeta.label} for Grantee entity.`, 'warning');
          return;
        }
        const cleanGranteeGstin = granteeGstin.trim().toUpperCase();
        if (granteeGstinRequired && cleanGranteeGstin.length !== 15) {
          showToast('Please enter a valid 15-character Company / Firm GSTIN Number.', 'warning');
          return;
        }
        if (!granteeGstinRequired && cleanGranteeGstin.length > 0 && cleanGranteeGstin.length !== 15) {
          showToast('If entering GSTIN for Grantee, please enter all 15 characters.', 'warning');
          return;
        }
        if (isAuthDateRequired(constitutionOfBusiness) && !granteeAuthDate.trim()) {
          showToast('Please select Board Resolution / Authorization Letter Date for Grantee entity.', 'warning');
          return;
        }
      } else {
        const cleanGranteeGstin = granteeGstin.trim().toUpperCase();
        if (cleanGranteeGstin.length > 0 && cleanGranteeGstin.length !== 15) {
          showToast('If entering GSTIN, please enter all 15 characters.', 'warning');
          return;
        }
      }
      if (!granteeAddress.trim()) {
        showToast(
          isGranteeCompany
            ? 'Please provide Registered Office Address of Company.'
            : 'Please provide complete Business Communication Address.',
          'warning'
        );
        return;
      }
      if (!granteeEntityAuthConfirmed) {
        setShowGranteeEntityAuthError(true);
        showToast(`Please tick "${ENTITY_AUTH_CONFIRM_LABEL}" before continuing.`, 'warning');
        return;
      }
    }

    if (currentPage === '3B') {
      if (!premisesAddress.trim()) {
        showToast('Please enter complete Principal Place of Business Address.', 'warning');
        return;
      }
    }

    if (currentPage === '4') {
      if (!clauseRule9Physical && !clauseRule18Banner && !clauseSec35Books && !clauseTaxIndemnity) {
        showToast('Please select at least one consent clause under Topic 1 (Statutory GST Consent Clauses).', 'warning');
        return;
      }
      if (!isAgreementValidityValid(agreementValidity)) {
        showToast('Please select Agreement Validity duration.', 'warning');
        return;
      }
      if (!signatoryAuthorized) {
        setShowSignatoryError(true);
        const copy = getSignatoryAuthorityCopy(
          ownershipStatus === 'Authorized Director / Partner / Trustee'
        );
        showToast(`Please tick "${copy.checkboxLabel}" before continuing.`, 'warning');
        return;
      }
      if (!upCourtJurisdiction.trim()) {
        showToast('Please select or enter Court Jurisdiction City / District (Uttar Pradesh).', 'warning');
        return;
      }
      if (!upExecutionPlace.trim()) {
        showToast('Please select or enter Place of Execution City / District (Uttar Pradesh).', 'warning');
        return;
      }
    }

    setCurrentPage(targetNext);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    if (currentPage === '1') onBack();
    else if (currentPage === '2') setCurrentPage('1');
    else if (currentPage === '3') setCurrentPage('2');
    else if (currentPage === '3B') setCurrentPage('3');
    else if (currentPage === '4') setCurrentPage('3B');
    else if (currentPage === '5') setCurrentPage('4');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const wizardBackDepthMap: Record<StepId, number> = {
    '1': 0,
    '2': 1,
    '3': 2,
    '3B': 3,
    '4': 4,
    '5': 5
  };
  useBackDepth(submittedOrder || activeTab === 'request' ? 0 : wizardBackDepthMap[currentPage], handleBack);
  useBackStep(!submittedOrder && activeTab === 'request', () => setActiveTab('form'));

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    clearValidationHighlights();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (withWitnessSign) {
      if (!witness1Name.trim() || !witness1FatherName.trim() || !witness1Address.trim()) {
        showToast('Witness 1 Full Legal Name, Father/Husband Name, and Residential Address are mandatory.', 'warning');
        return;
      }
      if (!witness1Email.trim() || !emailRegex.test(witness1Email.trim())) {
        showToast('Please enter a valid Email Address for Witness 1.', 'warning');
        return;
      }
      if (witness1Mobile.replace(/\D/g, '').length !== 10) {
        showToast('Please enter a valid 10-digit Mobile Number for Witness 1.', 'warning');
        return;
      }
      if (!witness1Above18) {
        showToast('Please confirm that Witness 1 is above 18+.', 'warning');
        return;
      }

      if (!witness2Name.trim() || !witness2FatherName.trim() || !witness2Address.trim()) {
        showToast('Witness 2 Full Legal Name, Father/Husband Name, and Residential Address are mandatory.', 'warning');
        return;
      }
      if (!witness2Email.trim() || !emailRegex.test(witness2Email.trim())) {
        showToast('Please enter a valid Email Address for Witness 2.', 'warning');
        return;
      }
      if (witness2Mobile.replace(/\D/g, '').length !== 10) {
        showToast('Please enter a valid 10-digit Mobile Number for Witness 2.', 'warning');
        return;
      }
      if (!witness2Above18) {
        showToast('Please confirm that Witness 2 is above 18+.', 'warning');
        return;
      }
    }

    if (selectedPlan === 'self_sign' && selfSignAadhaarLast4.replace(/\D/g, '').length !== 4) {
      showToast('Please enter the last 4 digits of your Aadhaar card.', 'warning');
      return;
    }

    if (selectedPlan === 'online_plus_physical') {
      if (!shippingAddress.trim() || shippingPincode.replace(/\D/g, '').length !== 6) {
        showToast('Please provide physical courier delivery address and 6-digit pincode.', 'warning');
        return;
      }
      if (shippingPhone.replace(/\D/g, '').length !== 10) {
        showToast('Please provide a valid 10-digit Courier Contact Mobile Number.', 'warning');
        return;
      }
    }

    if (!declarations.every(Boolean)) {
      const msg = 'Please read and accept all 5 Final Legal Declaration checkboxes before submitting.';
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
          documentType: 'Landlord NOC for GST Registration'
        },
        {
          serverTimestampUTC: cachedConfig.serverTimestampUTC,
          serverTimestampIST: cachedConfig.serverTimestampIST,
          ipAddress: cachedConfig.ipAddress
        }
      );

      const uploadedDocuments: UploadedDocumentPayload[] = [
        physicalStampFile,
        boardResolutionFile,
        signingAuthorityFile,
        utilityDocFile
      ].filter((item): item is UploadedDocumentPayload => Boolean(item));

      const eastBound = formatSingleBoundary(buildingBoundaries.east);
      const westBound = formatSingleBoundary(buildingBoundaries.west);
      const northBound = formatSingleBoundary(buildingBoundaries.north);
      const southBound = formatSingleBoundary(buildingBoundaries.south);

      const submissionOverview = buildSubmissionOverview({
        showStatus: 'Form',
        orderId: newOrderId,
        requestType: 'Landlord NOC for GST Registration',
        mainCategory: 'Rent & Property',
        subCategory: initialDoc.title || 'Landlord NOC for GST Registration',
        documentTitle: 'Landlord NOC for GST Registration',
        date: now
      });

      const isCorpLessor = ownershipStatus === 'Authorized Director / Partner / Trustee';
      const isCorpSoleProp = isCorpLessor && corpSubType === 'Sole Proprietorship Firm';
      const corpLabels = getCompanyFieldLabels(corpSubType);
      const corpRegMeta = getCompanyRegFieldMeta(corpSubType);
      const isCorpGstinReq = isGstinRequiredForSubType(corpSubType);
      const isCorpAuthReq = isAuthDateRequired(corpSubType);

      const isGranteeCompany = constitutionOfBusiness !== 'Sole Proprietorship Firm';
      const granteeLabels = getCompanyFieldLabels(constitutionOfBusiness);
      const granteeRegMeta = getCompanyRegFieldMeta(constitutionOfBusiness);
      const isGranteeGstinReq = isGstinRequiredForSubType(constitutionOfBusiness);
      const isGranteeAuthReq = isAuthDateRequired(constitutionOfBusiness);

      const formattedValidity = formatAgreementValidity(agreementValidity);
      const landlordCopy = getSignatoryAuthorityCopy(isCorpLessor);

      const sections = [
        {
          pageNumber: 1,
          sectionTitle: 'Premises Type, Jurisdiction & Stamp Duty',
          fields: [
            fieldEntry('Type of Premises', premisesType, false),
            fieldEntry('State / Union Territory', selectedState, false),
            fieldEntry(
              'Stamp Paper Procurement Mode',
              stampProcurementMode === 'estamp'
                ? 'E-Stamp Paper / Digital Stamp'
                : 'Physical Stamp Paper (User Upload)',
              false
            ),
            ...(stampProcurementMode === 'physical_upload'
              ? [
                  fieldEntry(
                    'Pre-Purchased Physical Stamp Paper Upload',
                    physicalStampFile
                      ? `${physicalStampFile.fileName} (${Math.max(1, Math.round(physicalStampFile.sizeBytes / 1024))} KB)`
                      : '',
                    false
                  )
                ]
              : []),
            fieldEntry('Stamp Paper Value Selection', `₹${pricing.stampValue}`, false),
            fieldEntry('Recommended Minimum State Stamp Duty', `₹${recommendedStamp}`, false),
            fieldEntry(
              'Stamp Duty Cost Paid By',
              stampCostBorneBy === 'Custom Split' ? 'Custom Ratio or Fixed Amount Split' : stampCostBorneBy,
              false
            ),
            ...(stampCostBorneBy === 'Custom Split'
              ? [fieldEntry('Custom Ratio / Fixed Amount Split', customSplitText, false)]
              : [])
          ]
        },
        {
          pageNumber: 2,
          sectionTitle: '1st Party (Landlord / Property Owner)',
          fields: [
            fieldEntry('First Party Landlord Standing & Entity Type', ownershipStatus, false),
            fieldEntry(
              isCorpLessor
                ? `First Party ${corpLabels.signatoryLabel}`
                : 'First Party Landlord Full Legal Name',
              landlordName,
              false
            ),
            fieldEntry("First Party Father's / Husband's Name", landlordFatherName, false),
            fieldEntry(
              isCorpLessor ? `First Party ${corpLabels.panLabel}` : 'First Party Landlord PAN Card',
              landlordPan,
              false
            ),
            fieldEntry('First Party Active Mobile Number', landlordMobile, false),
            fieldEntry('First Party Email Address', landlordEmail, false),
            ...buildAddressAnnotatedFields(
              isCorpLessor ? `First Party ${corpLabels.addressLabel}` : 'First Party Landlord Residential',
              landlordAddress,
              landlordAddressDetails,
              false
            ),
            ...(ownershipStatus === 'Co-Owner / Joint Owner'
              ? [
                  fieldEntry(
                    'First Party Joint Property Co-Owners',
                    coOwners.length > 0
                      ? coOwners.map((c, idx) => `${idx + 1}. ${c.name || 'Co-Owner'} (PAN: ${c.pan || 'N/A'})`).join(' | ')
                      : '',
                    true
                  )
                ]
              : []),
            ...(isCorpLessor
              ? [
                  fieldEntry('First Party Company / Firm Type', corpSubType, false),
                  fieldEntry(`First Party ${corpLabels.entityNameLabel}`, corpCompanyName, false),
                  fieldEntry(`First Party ${corpRegMeta.label}`, corpCin, !corpRegMeta.required),
                  fieldEntry('First Party Company / Firm GSTIN Number', corpGstin, !isCorpGstinReq),
                  fieldEntry(`First Party ${corpLabels.incDateLabel}`, corpIncDate, true),
                  ...(!isCorpSoleProp
                    ? [
                        fieldEntry('First Party Signatory Designation', corpDesignation, false),
                        fieldEntry(
                          'First Party Board Resolution / Auth Letter Date',
                          corpAuthDate,
                          !isCorpAuthReq
                        )
                      ]
                    : []),
                  fieldEntry(
                    'First Party Board Resolution / Authorization Letter',
                    boardResolutionFile
                      ? `${boardResolutionFile.fileName} (${Math.max(1, Math.round(boardResolutionFile.sizeBytes / 1024))} KB)`
                      : '',
                    true
                  ),
                  checkboxEntry(
                    'First Party Authorization Confirmation',
                    landlordEntityAuthConfirmed,
                    false,
                    `Agreed & Confirmed: ${ENTITY_AUTH_CONFIRM_LABEL}`
                  )
                ]
              : [])
          ]
        },
        {
          pageNumber: 3,
          sectionTitle: '2nd Party (Proposed GST Business Entity)',
          fields: [
            fieldEntry('Second Party Constitution of Business', constitutionOfBusiness, false),
            fieldEntry('Second Party Proposed Trade Name', proposedTradeName, false),
            fieldEntry(`Second Party ${granteeLabels.entityNameLabel}`, legalBusinessName, false),
            fieldEntry(`Second Party ${granteeLabels.panLabel}`, granteePan, false),
            fieldEntry('Second Party Official Email Address', granteeEmail, false),
            fieldEntry(
              `Second Party ${granteeRegMeta.label}`,
              granteeCin,
              !(granteeRegMeta.required && isGranteeCompany)
            ),
            fieldEntry('Second Party Company / Firm GSTIN Number', granteeGstin, !isGranteeGstinReq),
            fieldEntry(`Second Party ${granteeLabels.incDateLabel}`, granteeIncDate, true),
            ...buildAddressAnnotatedFields(
              `Second Party ${granteeLabels.addressLabel}`,
              granteeAddress,
              granteeAddressDetails,
              false
            ),
            fieldEntry(`Second Party ${granteeLabels.signatoryLabel}`, applicantName, false),
            ...(isGranteeCompany
              ? [
                  fieldEntry('Second Party Signatory Designation', granteeDesignation, false),
                  fieldEntry(
                    'Second Party Board Resolution / Auth Letter Date',
                    granteeAuthDate,
                    !isGranteeAuthReq
                  )
                ]
              : []),
            fieldEntry(
              'Second Party Applicant Signing Authority / Authorization Proof',
              signingAuthorityFile
                ? `${signingAuthorityFile.fileName} (${Math.max(1, Math.round(signingAuthorityFile.sizeBytes / 1024))} KB)`
                : '',
              true
            ),
            checkboxEntry(
              'Second Party Authorization Confirmation',
              granteeEntityAuthConfirmed,
              false,
              `Agreed & Confirmed: ${ENTITY_AUTH_CONFIRM_LABEL}`
            )
          ]
        },
        {
          pageNumber: '3B',
          sectionTitle: 'Principal Place of Business & Utility Proof',
          fields: [
            ...buildAddressAnnotatedFields(
              'Principal Place of Business',
              premisesAddress,
              premisesAddressDetails,
              false,
              'property'
            ),
            fieldEntry('Municipal Ward / Zone', wardNumber, true),
            fieldEntry('Property Tax / Assessment No.', propertyTaxAssessmentNo, true),
            fieldEntry('East Building Boundary', eastBound, true),
            fieldEntry('West Building Boundary', westBound, true),
            fieldEntry('North Building Boundary', northBound, true),
            fieldEntry('South Building Boundary', southBound, true),
            fieldEntry('Ownership / Utility Document Type', ownershipDocType, false),
            fieldEntry(
              'Supporting Ownership / Utility Document File',
              utilityDocFile
                ? `${utilityDocFile.fileName} (${Math.max(1, Math.round(utilityDocFile.sizeBytes / 1024))} KB)`
                : '',
              true
            ),
            ...(utilityDocUploaded
              ? [fieldEntry('Owner Name Printed on Utility Bill / Deed', docOwnerNameString, true)]
              : [])
          ]
        },
        {
          pageNumber: 4,
          sectionTitle: 'Statutory GST Compliance & Custom Clauses',
          fields: [
            checkboxEntry(
              'Physical Verification by GST Officer (Rule 9)',
              clauseRule9Physical,
              true,
              'Agreed & Confirmed: Landlord has no objection to physical inspection or verification of the premises by GST authorities.'
            ),
            checkboxEntry(
              'Display of GSTIN Signboard (Rule 18)',
              clauseRule18Banner,
              true,
              'Agreed & Confirmed: Full consent to display the business name and 15-digit GSTIN on the entrance signboard.'
            ),
            checkboxEntry(
              'Maintenance of Books of Accounts (Section 35)',
              clauseSec35Books,
              true,
              'Agreed & Confirmed: Consent to keep business accounting records, invoices, and ledgers at these premises.'
            ),
            checkboxEntry(
              'Tax Liability Indemnity',
              clauseTaxIndemnity,
              true,
              'Agreed & Confirmed: All commercial taxes, GST liabilities, and penalties remain solely with the tenant/grantee, not the property owner.'
            ),
            fieldEntry('Agreement / NOC Validity Duration', formattedValidity, false),
            checkboxEntry(
              `${landlordCopy.title} — ${landlordCopy.question}`,
              signatoryAuthorized,
              false,
              `Agreed & Confirmed: ${landlordCopy.checkboxLabel}`
            ),
            fieldEntry('Court Jurisdiction State', 'Uttar Pradesh', false),
            fieldEntry('Court Jurisdiction City / District', upCourtJurisdiction.trim(), false),
            fieldEntry('Place of Execution State', 'Uttar Pradesh', false),
            fieldEntry('Place of Execution City / District', upExecutionPlace.trim(), false),
            fieldEntry(
              'Custom Operational Clauses',
              customGstClauses.length > 0
                ? customGstClauses.map((c, idx) => `${idx + 1}. ${c.header || 'Clause'}: ${c.description}`).join(' | ')
                : '',
              true
            )
          ]
        },
        {
          pageNumber: 5,
          sectionTitle: withWitnessSign ? 'Witnesses, Plan & Fee Breakdown' : 'Plan Selection & Fee Breakdown',
          fields: [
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
            ),
            ...(withWitnessSign
              ? [
                  fieldEntry('Witness 1 Full Legal Name', witness1Name, false),
                  fieldEntry("Witness 1 Father's / Husband's Name", witness1FatherName, false),
                  fieldEntry('Witness 1 Email Address', witness1Email, false),
                  fieldEntry('Witness 1 Mobile Number (10 Digits)', witness1Mobile, false),
                  fieldEntry('Witness 1 Profession / Job Title', witness1Profession, true),
                  ...buildAddressAnnotatedFields(
                    'Witness 1 Residential',
                    witness1Address,
                    witness1AddressDetails,
                    false
                  ),
                  checkboxEntry(
                    'Witness 1 Age Confirmation',
                    witness1Above18,
                    false,
                    'Agreed & Confirmed: Witness is above 18+'
                  ),
                  fieldEntry('Witness 2 Full Legal Name', witness2Name, false),
                  fieldEntry("Witness 2 Father's / Husband's Name", witness2FatherName, false),
                  fieldEntry('Witness 2 Email Address', witness2Email, false),
                  fieldEntry('Witness 2 Mobile Number (10 Digits)', witness2Mobile, false),
                  fieldEntry('Witness 2 Profession / Job Title', witness2Profession, true),
                  ...buildAddressAnnotatedFields(
                    'Witness 2 Residential',
                    witness2Address,
                    witness2AddressDetails,
                    false
                  ),
                  checkboxEntry(
                    'Witness 2 Age Confirmation',
                    witness2Above18,
                    false,
                    'Agreed & Confirmed: Witness is above 18+'
                  )
                ]
              : []),
            fieldEntry('Selected Plan', getPlanDisplayLabel(selectedPlan), false),
            fieldEntry(
              'Aadhaar Having Status',
              selectedPlan === 'self_sign' && selfSignAadhaarLast4.replace(/\D/g, '').length === 4
                ? 'Yes'
                : 'No',
              false
            ),
            ...(selectedPlan === 'self_sign'
              ? [
                  fieldEntry(
                    'Masked Aadhaar (Last 4 Digits)',
                    `XXXX XXXX - ${selfSignAadhaarLast4}`,
                    false
                  )
                ]
              : []),
            ...(selectedPlan === 'online_plus_physical'
              ? [
                  ...buildAddressAnnotatedFields(
                    'Courier Shipping',
                    shippingAddress,
                    shippingAddressDetails,
                    false
                  ),
                  fieldEntry('Courier Contact Mobile Number', shippingPhone, false)
                ]
              : []),
            fieldEntry('Total Payable Strictly After Delivery (INR)', `₹${pricing.totalPayable}`, false)
          ]
        }
      ];

      // 1. Gather clean sensitive data for zero-database encryption (zero redundant duplicates)
      const sensitiveData = {
        showStatus: 'Form' as const,
        orderId: newOrderId,
        submissionOverview,
        documentTitle: 'Landlord NOC for GST Registration',
        formName: 'Landlord NOC for GST Registration',
        category: initialDoc.category,
        state: selectedState,
        clientName: applicantName || landlordName || 'Applicant',
        clientPhone: landlordMobile || '',
        clientEmail: landlordEmail || '',
        aadhaarHavingStatus:
          selectedPlan === 'self_sign' && selfSignAadhaarLast4.replace(/\D/g, '').length === 4
            ? 'Yes'
            : 'No',
        sections,
        uploadedDocuments,
        isUnilateral: false,
        consentProof,
        timestamp: now.toISOString()
      };

      // 2. Client-Side AES-256 + HMAC-SHA256 (combined order + consentProof)
      const encResult = encryptFormDataAndSign(sensitiveData);
      const { encryptedPayload, signature, websiteBUrl } = encResult;

      // 3. POST encrypted ciphertext & HMAC signature to Website B API;
      //    Global app counter commits ONLY when transmission succeeds.
      const metadata = {
        firstPartyName: applicantName || landlordName || 'Applicant',
        formName: 'Landlord NOC for GST Registration',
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
        docTitle: 'Landlord NOC for GST Registration',
        createdAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        date: todayISO,
        deliveryHours: 24,
        deliveryFee: pricing.courierFee,
        baseFee: pricing.totalPayable - pricing.courierFee,
        totalFee: pricing.totalPayable,
        paymentStatus: 'Unpaid',
        status: 'Processing',
        pendingHours: 1,
        applicantName: applicantName || landlordName || 'Applicant',
        applicantPhone: landlordMobile || '9876543210',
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

  if (submittedOrder) {
    if (showCelebration) {
      return (
        <OrderSubmissionCelebrationOverlay
          orderId={submittedOrder.orderId}
          onComplete={() => setShowCelebration(false)}
        />
      );
    }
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

          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-left text-xs sm:text-sm space-y-3">
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-500">Document Type:</span>
              <span className="font-bold text-black">{submittedOrder.docTitle}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-500">Proposed Trade Name:</span>
              <span className="font-bold text-slate-900">{proposedTradeName}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-500">State / Jurisdiction:</span>
              <span className="font-bold text-slate-900">{submittedOrder.state}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/80 pb-2">
              <span className="text-slate-500">Selected Plan:</span>
              <span className="font-bold text-slate-900">{getPlanDisplayLabel(selectedPlan)}</span>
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
              className="w-full sm:w-auto px-8 py-3.5 bg-slate-900 hover:bg-black text-white font-bold text-sm rounded-xl shadow-md cursor-pointer transition-all"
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

  const progressPercent = {
    '1': 16,
    '2': 33,
    '3': 50,
    '3B': 67,
    '4': 83,
    '5': 100
  }[currentPage];

  return (
    <div data-document-wizard className="w-full max-w-4xl mx-auto px-4 py-5 animate-fadeIn pb-28">
      {/* Top Header */}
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

          <VoiceGuidanceButton serviceTitle={initialDoc.title} />
        </div>

        {activeTab === 'form' && (
          <div className="w-full bg-slate-200 h-1.5 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-[#15803d] h-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        {/* Title Header */}
        <div className="mt-4">
          <h1 className="text-2xl sm:text-3xl font-black text-black">
            {initialDoc.title}
          </h1>
          <span className="text-sm font-bold text-[#15803d] block mt-0.5">
            Architecture
          </span>
        </div>

        {(currentPage === '1' || activeTab === 'request') && (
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
          initialItemTitle={initialDoc.title}
          categoryLabel={initialDoc.category}
          onBack={onBack}
          onSwitchToForm={() => setActiveTab('form')}
          onOrderCreated={onOrderCreated}
        />
      ) : (
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 sm:p-7">
        {/* ================= PAGE 1 ================= */}
        {currentPage === '1' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Type of Premises */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Type of Premises <span className="text-red-500">*</span>
              </label>
              <WhiteSelect
                value={premisesType}
                onChange={(val) => setPremisesType(val)}
                options={[
                  'Commercial Building / Shop / Office',
                  'Industrial Area / Shed / Warehouse',
                  'Residential Property used for Business'
                ]}
                aria-label="Type of Premises"
              />
            </div>

            {/* State Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                State / Union Territory (36 States/UTs) <span className="text-red-500">*</span>
              </label>
              <WhiteSelect
                value={selectedState}
                onChange={(val) => setSelectedState(val)}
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
                aria-label="State / Union Territory"
              />
            </div>



            {/* Stamp Paper Procurement Mode (Identical to 11 Month Rent Agreement) */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-2">
                Stamp Paper Procurement Mode <span className="text-red-500 font-bold">*</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className={optionCardClass(stampProcurementMode === 'estamp')}>
                  <input
                    type="radio"
                    name="procurementMode"
                    checked={stampProcurementMode === 'estamp'}
                    onChange={() => setStampProcurementMode('estamp')}
                    className="sr-only"
                  />
                  <CircleIndicator checked={stampProcurementMode === 'estamp'} />
                  <div>
                    <span className="text-xs font-bold text-black block">E-Stamp Paper / Digital Stamp</span>
                    <span className="text-[11px] text-slate-500">System generated official state e-stamp</span>
                  </div>
                </label>

                <label className={optionCardClass(stampProcurementMode === 'physical_upload')}>
                  <input
                    type="radio"
                    name="procurementMode"
                    checked={stampProcurementMode === 'physical_upload'}
                    onChange={() => setStampProcurementMode('physical_upload')}
                    className="sr-only"
                  />
                  <CircleIndicator checked={stampProcurementMode === 'physical_upload'} />
                  <div>
                    <span className="text-xs font-bold text-black block">Physical Stamp Paper (User Upload)</span>
                    <span className="text-[11px] text-slate-500">Upload your own pre-purchased physical stamp</span>
                  </div>
                </label>
              </div>

              {stampProcurementMode === 'physical_upload' && (
                <div className="mt-3 p-4 bg-blue-50/70 border border-blue-300 rounded-xl space-y-3 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">
                        Upload Pre-Purchased Physical Stamp Paper <span className="text-red-500 font-bold">*</span>
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Attach scanned front page of physical non-judicial stamp paper (PDF/JPG/PNG)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <InAppMediaUploadButton
                        title="Upload Pre-Purchased Physical Stamp Paper"
                        onFileSelected={(file) =>
                          handleRealFileObject(file, 'Pre-Purchased Physical Stamp Paper', setPhysicalStampFile)
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          physicalStampUploaded
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        <span>{physicalStampFile ? `✓ ${physicalStampFile.fileName}` : 'Upload Stamp File'}</span>
                      </InAppMediaUploadButton>
                      {physicalStampFile && (
                        <button
                          type="button"
                          onClick={() => setPhysicalStampFile(null)}
                          className="text-xs text-rose-600 font-bold hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Stamp Paper Value Selection */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-800">
                  Stamp Paper Value Selection <span className="text-red-500 font-bold">*</span>
                </label>
                <span className="text-[11px] font-bold text-[#1e40af]">
                  Recommended ₹{recommendedStamp} e-Stamp for Landlord NOC for GST
                </span>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1.5 scrollbar-thin flex-nowrap sm:grid sm:grid-cols-7 sm:overflow-visible">
                {[10, 20, 50, 100, 500, 1000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setStampValue(val);
                      setCustomStampValue('');
                    }}
                    className={`shrink-0 min-w-[70px] sm:min-w-0 py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      stampValue === val
                        ? 'bg-[#1e40af] text-white border-[#1e40af] shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-[#1e40af]'
                    }`}
                  >
                    ₹{val}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setStampValue(-1)}
                  className={`shrink-0 min-w-[70px] sm:min-w-0 py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    stampValue === -1
                      ? 'bg-[#1e40af] text-white border-[#1e40af] shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-[#1e40af]'
                  }`}
                >
                  Custom
                </button>
              </div>

              {stampValue === -1 && (
                <div className="mt-2.5">
                  <input
                    type="number"
                    min={10}
                    max={100000}
                    value={customStampValue}
                    onChange={(e) => setCustomStampValue(e.target.value)}
                    placeholder={showExample ? "Enter custom stamp value (e.g. ₹1414)" : ""}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1e40af]"
                  />
                </div>
              )}

              {isStampBelowThreshold && (
                <div className="mt-3 p-3.5 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-xs flex items-start gap-2.5 animate-fadeIn">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Warning:</strong> Per {selectedState} statutory regulations, the recommended minimum stamp duty is <strong>₹{recommendedStamp}</strong>. GST authorities may issue a clarification notice if stamp paper value is below state minimum.
                  </span>
                </div>
              )}
            </div>

            {/* Stamp Duty Cost Paid By */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Stamp Duty Cost Paid By <span className="text-red-500 font-bold">*</span>
              </label>

              <WhiteSelect
                value={stampCostBorneBy}
                onChange={(val) => setStampCostBorneBy(val)}
                options={[
                  { value: 'First Party (Landlord / Owner)', label: 'First Party (Landlord / Owner)' },
                  { value: 'Second Party (Business Owner / Grantee)', label: 'Second Party (Business Owner / Grantee)' },
                  { value: 'Shared Equally (50-50 Split)', label: 'Shared Equally (50-50 Split)' },
                  { value: 'Custom Split', label: 'Custom Ratio or Fixed Amount Split' }
                ]}
                aria-label="Stamp Duty Cost Paid By"
              />

              {stampCostBorneBy === 'Custom Split' && (
                <div className="mt-2">
                  <input
                    type="text"
                    value={customSplitText}
                    onChange={(e) => setCustomSplitText(e.target.value)}
                    placeholder={showExample ? "Enter custom ratio or division" : ""}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= PAGE 2: LANDLORD TAX IDENTITY ================= */}
        {currentPage === '2' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Page 2 Distinct Header - Soft eye-friendly styling */}
            <div className="bg-slate-50 text-slate-900 rounded-2xl p-4 sm:p-5 shadow-2xs border border-slate-200 mb-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-black text-lg border border-blue-200">
                  1
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black tracking-wide uppercase text-slate-900">
                    1st Party Details Only
                  </h3>
                  <p className="text-xs text-slate-600 font-medium">
                    Landlord / Property Owner
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Landlord Standing &amp; Entity Type <span className="text-red-500">*</span>
              </label>
              <WhiteSelect
                value={ownershipStatus}
                onChange={(val) => setOwnershipStatus(val)}
                options={[
                  { value: 'Sole Owner', label: 'Sole Individual Owner' },
                  { value: 'Co-Owner / Joint Owner', label: 'Co-Owner / Joint Owners' },
                  { value: 'Authorized Director / Partner / Trustee', label: 'Company / Firm' }
                ]}
                aria-label="Landlord Standing and Entity Type"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {ownershipStatus === 'Authorized Director / Partner / Trustee'
                    ? getCompanyFieldLabels(corpSubType).signatoryLabel
                    : 'Landlord Full Legal Name'}{' '}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={landlordName}
                  onChange={(e) => setLandlordName(e.target.value)}
                  placeholder={showExample ? "e.g. Ramesh Chandra Verma" : ""}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Father's / Husband's Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={landlordFatherName}
                  onChange={(e) => setLandlordFatherName(e.target.value)}
                  placeholder={showExample ? "e.g. Late Shri Jagdish Verma" : ""}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            {/* KYC: PAN, Mobile, Mandatory Email */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {ownershipStatus === 'Authorized Director / Partner / Trustee'
                    ? getCompanyFieldLabels(corpSubType).panLabel
                    : 'Landlord PAN Card'}{' '}
                  <span className="text-red-500">*</span>
                </label>
                <SmartPanInput
                  required
                  value={landlordPan}
                  onValueChange={setLandlordPan}
                  placeholder={showExample ? "ABCDE1234F" : ""}
                  ariaLabel="Landlord PAN Card"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Active Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  value={landlordMobile}
                  onChange={(e) => setLandlordMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder={showExample ? "9876543210" : ""}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={landlordEmail}
                  onChange={(e) => setLandlordEmail(e.target.value)}
                  placeholder={showExample ? "owner@example.com" : ""}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <AddressFieldGroup
              label={
                ownershipStatus === 'Authorized Director / Partner / Trustee'
                  ? getCompanyFieldLabels(corpSubType).addressLabel
                  : 'Landlord Residential Address'
              }
              variant="standard"
              value={landlordAddress}
              onChangeAddress={(addr, details) => {
                setLandlordAddress(addr);
                if (details) setLandlordAddressDetails(details);
              }}
              required
            />

            {/* Co-Owner Joint Landlords Extension */}
            {ownershipStatus === 'Co-Owner / Joint Owner' && (
              <div className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-xl animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                    Joint Property Co-Owners (Optional)
                  </span>
                  <button
                    type="button"
                    onClick={addCoOwner}
                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Co-Owner</span>
                  </button>
                </div>

                {coOwners.map((co, idx) => (
                  <div key={co.id} className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-600">Co-Owner #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeCoOwner(co.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                          Co-Owner Full Name
                        </label>
                        <input
                          type="text"
                          value={co.name}
                          onChange={(e) => updateCoOwner(co.id, 'name', e.target.value)}
                          placeholder={showExample ? "e.g. Sunita Verma" : ""}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                          PAN Card Number
                        </label>
                        <SmartPanInput
                          value={co.pan}
                          onValueChange={(val) => updateCoOwner(co.id, 'pan', val)}
                          placeholder={showExample ? "ABCDE1234F" : ""}
                          ariaLabel="Co-Owner PAN Card Number"
                          showHint={false}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono uppercase text-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Corporate Owner Extension */}
            {ownershipStatus === 'Authorized Director / Partner / Trustee' && (() => {
              const corpRegMeta = getCompanyRegFieldMeta(corpSubType);
              const corpAuthMandatory = isAuthDateRequired(corpSubType);
              const corpGstinRequired = isGstinRequiredForSubType(corpSubType);
              const corpLabels = getCompanyFieldLabels(corpSubType);
              const isCorpSoleProp = corpSubType === 'Sole Proprietorship Firm';
              return (
              <div className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-xl animate-fadeIn">
                <span className="text-xs font-bold text-blue-700 uppercase tracking-wider block">
                  Corporate / Firm Lessor Credentials
                </span>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Company / Firm Type <span className="text-red-500">*</span>
                  </label>
                  <WhiteSelect
                    value={corpSubType}
                    onChange={(val) => setCorpSubType(val)}
                    options={COMPANY_SUBTYPE_OPTIONS}
                    aria-label="Corporate Landlord Subtype"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {corpLabels.entityNameLabel} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={corpCompanyName}
                      onChange={(e) => setCorpCompanyName(e.target.value)}
                      placeholder={showExample ? corpLabels.entityNamePlaceholder : ""}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {corpRegMeta.label}{' '}
                      {corpRegMeta.required ? (
                        <span className="text-red-500">*</span>
                      ) : (
                        <span className="text-slate-400 font-normal">(Optional)</span>
                      )}
                    </label>
                    <input
                      type="text"
                      required={corpRegMeta.required}
                      value={corpCin}
                      onChange={(e) => setCorpCin(e.target.value.toUpperCase())}
                      placeholder={showExample ? corpRegMeta.placeholder : ""}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono uppercase text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Company / Firm GSTIN Number{' '}
                      {corpGstinRequired ? (
                        <span className="text-red-500">*</span>
                      ) : (
                        <span className="text-slate-400 font-normal">(Optional)</span>
                      )}
                    </label>
                    <input
                      type="text"
                      required={corpGstinRequired}
                      maxLength={15}
                      value={corpGstin}
                      onChange={(e) => setCorpGstin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15))}
                      placeholder={showExample ? "27AABCU9603R1ZM" : ""}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono uppercase text-slate-900"
                    />
                  </div>
                  <div>
                    <DateOfBirthPicker
                      label={corpLabels.incDateLabel}
                      value={corpIncDate}
                      onChange={setCorpIncDate}
                      required={false}
                      placeholder="DD/MM/YYYY"
                      helperText={showExample ? 'Format: DD/MM/YYYY' : undefined}
                    />
                  </div>
                </div>

                {!isCorpSoleProp && (
                  <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5">
                    <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider block">
                      Authorized Signatory &amp; Authorization Details
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Signatory Designation <span className="text-red-500">*</span>
                        </label>
                        <WhiteSelect
                          variant="compact"
                          value={corpDesignation}
                          onChange={(val) => setCorpDesignation(val)}
                          options={COMPANY_DESIGNATION_OPTIONS}
                          aria-label="Corporate Landlord Designation"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Board Resolution / Auth Letter Date{' '}
                          {corpAuthMandatory ? (
                            <span className="text-red-500">*</span>
                          ) : (
                            <span className="text-slate-400 font-normal">(Optional)</span>
                          )}
                        </label>
                        <input
                          type="date"
                          required={corpAuthMandatory}
                          value={corpAuthDate}
                          onChange={(e) => setCorpAuthDate(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800">
                      Board Resolution / Authorization Letter <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <span className="text-[11px] text-slate-500 block">
                      {boardResolutionFile
                        ? `Attached: ${boardResolutionFile.fileName} (${Math.max(1, Math.round(boardResolutionFile.sizeBytes / 1024))} KB)`
                        : 'Attach signed corporate authorization (PDF/JPG/PNG)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <InAppMediaUploadButton
                      title="Upload Board Resolution / Authorization Letter"
                      onFileSelected={(file) =>
                        handleRealFileObject(file, 'Corporate Board Resolution', setBoardResolutionFile)
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer shadow-xs transition-all"
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>{boardResolutionFile ? 'Change File' : 'Upload File'}</span>
                    </InAppMediaUploadButton>
                    {boardResolutionFile && (
                      <button
                        type="button"
                        onClick={() => setBoardResolutionFile(null)}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-600 hover:text-rose-600 text-xs font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {/* Mandatory Bottom Entity Authorization Checkbox */}
                <div className="pt-1 space-y-1.5">
                  <label
                    className={optionCardClass(
                      landlordEntityAuthConfirmed,
                      showLandlordEntityAuthError && !landlordEntityAuthConfirmed
                        ? 'border-rose-400 bg-rose-50/40'
                        : '',
                      true
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={landlordEntityAuthConfirmed}
                      onChange={(e) => {
                        setLandlordEntityAuthConfirmed(e.target.checked);
                        if (e.target.checked) setShowLandlordEntityAuthError(false);
                      }}
                      className="sr-only"
                    />
                    <CircleIndicator checked={landlordEntityAuthConfirmed} className="mt-0.5" />
                    <span className="text-xs text-slate-800">
                      {ENTITY_AUTH_CONFIRM_LABEL} <span className="text-red-500 font-bold">*</span>
                    </span>
                  </label>
                  {showLandlordEntityAuthError && !landlordEntityAuthConfirmed && (
                    <p className="text-xs font-bold text-rose-600">
                      Please tick &ldquo;{ENTITY_AUTH_CONFIRM_LABEL}&rdquo; before continuing.
                    </p>
                  )}
                </div>
              </div>
              );
            })()}
          </div>
        )}

        {/* ================= PAGE 3: THE GRANTEE - PROPOSED GST ENTITY ================= */}
        {currentPage === '3' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Page 3 Distinct Header - Soft eye-friendly styling */}
            <div className="bg-slate-50 text-slate-900 rounded-2xl p-4 sm:p-5 shadow-2xs border border-slate-200 mb-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center font-black text-lg border border-indigo-200">
                  2
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black tracking-wide uppercase text-slate-900">
                    2nd Party Details Only
                  </h3>
                  <p className="text-xs text-slate-600 font-medium">
                    Business Owner / Grantee
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Constitution of Business <span className="text-red-500">*</span>
              </label>
              <WhiteSelect
                value={constitutionOfBusiness}
                onChange={(val) => setConstitutionOfBusiness(val)}
                options={COMPANY_SUBTYPE_OPTIONS.map((opt) =>
                  opt === 'Sole Proprietorship Firm'
                    ? { value: 'Sole Proprietorship Firm', label: 'Sole Proprietorship Firm' }
                    : opt
                )}
                aria-label="Constitution of Business"
              />
            </div>

            {(() => {
              const granteeLabels = getCompanyFieldLabels(constitutionOfBusiness);
              const granteeRegMeta = getCompanyRegFieldMeta(constitutionOfBusiness);
              const granteeAuthMandatory = isAuthDateRequired(constitutionOfBusiness);
              const granteeGstinRequired = isGstinRequiredForSubType(constitutionOfBusiness);
              const isGranteeSoleProp = constitutionOfBusiness === 'Sole Proprietorship Firm';

              return (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Proposed Trade Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={proposedTradeName}
                        onChange={(e) => handleTradeNameChange(e.target.value)}
                        placeholder={showExample ? "e.g. Apex Global Enterprises" : ""}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {granteeLabels.entityNameLabel} <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={legalBusinessName}
                        onChange={(e) => setLegalBusinessName(e.target.value)}
                        placeholder={showExample ? granteeLabels.entityNamePlaceholder : ""}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {granteeLabels.panLabel} <span className="text-red-500">*</span>
                      </label>
                      <SmartPanInput
                        required
                        value={granteePan}
                        onValueChange={setGranteePan}
                        placeholder={showExample ? "ABCDE1234F" : ""}
                        ariaLabel={granteeLabels.panLabel}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Official Email Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={granteeEmail}
                        onChange={(e) => setGranteeEmail(e.target.value)}
                        placeholder={showExample ? "gst@business.com" : ""}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  {/* Company / Firm Credentials (Date of Incorporation kept UP here, GSTIN optional for non-Pvt/Ltd) */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 animate-fadeIn">
                    <span className="text-xs font-bold text-blue-700 uppercase tracking-wider block">
                      {isGranteeSoleProp ? 'Business Registration & GSTIN (Optional)' : 'Company / Firm Credentials'}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {granteeRegMeta.label}{' '}
                          {granteeRegMeta.required && !isGranteeSoleProp ? (
                            <span className="text-red-500">*</span>
                          ) : (
                            <span className="text-slate-400 font-normal">(Optional)</span>
                          )}
                        </label>
                        <input
                          type="text"
                          required={granteeRegMeta.required && !isGranteeSoleProp}
                          value={granteeCin}
                          onChange={(e) => setGranteeCin(e.target.value.toUpperCase())}
                          placeholder={showExample ? granteeRegMeta.placeholder : ""}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono uppercase text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Company / Firm GSTIN Number{' '}
                          {granteeGstinRequired ? (
                            <span className="text-red-500">*</span>
                          ) : (
                            <span className="text-slate-400 font-normal">(Optional)</span>
                          )}
                        </label>
                        <input
                          type="text"
                          required={granteeGstinRequired}
                          maxLength={15}
                          value={granteeGstin}
                          onChange={(e) => setGranteeGstin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15))}
                          placeholder={showExample ? "27AABCU9603R1ZM" : ""}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono uppercase text-slate-900"
                        />
                      </div>
                      <div>
                        <DateOfBirthPicker
                          label={granteeLabels.incDateLabel}
                          value={granteeIncDate}
                          onChange={setGranteeIncDate}
                          required={false}
                          placeholder="DD/MM/YYYY"
                          helperText={showExample ? 'Format: DD/MM/YYYY' : undefined}
                        />
                      </div>
                    </div>
                  </div>

                  <AddressFieldGroup
                    label={granteeLabels.addressLabel}
                    variant="standard"
                    value={granteeAddress}
                    onChangeAddress={(addr, details) => {
                      setGranteeAddress(addr);
                      if (details) setGranteeAddressDetails(details);
                    }}
                    required
                  />

                  {/* Authorized Signatory / Proprietor Details (No Aadhaar, No Date of Incorporation) */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                    <span className="text-xs font-bold text-blue-700 uppercase tracking-wider block">
                      {isGranteeSoleProp ? 'Proprietor Details' : 'Authorized Signatory & Authorization Details'}
                    </span>
                    <div className={isGranteeSoleProp ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-1 sm:grid-cols-3 gap-3'}>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {granteeLabels.signatoryLabel} <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={applicantName}
                          onChange={(e) => setApplicantName(e.target.value)}
                          placeholder={showExample ? granteeLabels.signatoryPlaceholder : ""}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      {!isGranteeSoleProp && (
                        <>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Signatory Designation <span className="text-red-500">*</span>
                            </label>
                            <WhiteSelect
                              variant="compact"
                              value={granteeDesignation}
                              onChange={(val) => setGranteeDesignation(val)}
                              options={COMPANY_DESIGNATION_OPTIONS}
                              aria-label="Grantee Signatory Designation"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Board Resolution / Auth Letter Date{' '}
                              {granteeAuthMandatory ? (
                                <span className="text-red-500">*</span>
                              ) : (
                                <span className="text-slate-400 font-normal">(Optional)</span>
                              )}
                            </label>
                            <input
                              type="date"
                              required={granteeAuthMandatory}
                              value={granteeAuthDate}
                              onChange={(e) => setGranteeAuthDate(e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-800">
                        Applicant Signing Authority / Authorization Proof <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <span className="text-[11px] text-slate-500 block">
                        {signingAuthorityFile
                          ? `Attached: ${signingAuthorityFile.fileName} (${Math.max(1, Math.round(signingAuthorityFile.sizeBytes / 1024))} KB)`
                          : 'Upload Partnership Deed, Authorization Letter, or ID Proof (PDF/JPG/PNG)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <InAppMediaUploadButton
                        title="Upload Applicant Signing Authority Proof"
                        onFileSelected={(file) =>
                          handleRealFileObject(file, 'Applicant Signing Authority Proof', setSigningAuthorityFile)
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer shadow-xs transition-all"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        <span>{signingAuthorityFile ? 'Change File' : 'Upload File'}</span>
                      </InAppMediaUploadButton>
                      {signingAuthorityFile && (
                        <button
                          type="button"
                          onClick={() => setSigningAuthorityFile(null)}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-600 hover:text-rose-600 text-xs font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mandatory Bottom Entity Authorization Confirmation Checkbox */}
                  <div className="space-y-1.5">
                    <label
                      className={optionCardClass(
                        granteeEntityAuthConfirmed,
                        showGranteeEntityAuthError && !granteeEntityAuthConfirmed
                          ? 'border-rose-400 bg-rose-50/40'
                          : '',
                        true
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={granteeEntityAuthConfirmed}
                        onChange={(e) => {
                          setGranteeEntityAuthConfirmed(e.target.checked);
                          if (e.target.checked) setShowGranteeEntityAuthError(false);
                        }}
                        className="sr-only"
                      />
                      <CircleIndicator checked={granteeEntityAuthConfirmed} className="mt-0.5" />
                      <span className="text-xs text-slate-800">
                        {ENTITY_AUTH_CONFIRM_LABEL} <span className="text-red-500 font-bold">*</span>
                      </span>
                    </label>
                    {showGranteeEntityAuthError && !granteeEntityAuthConfirmed && (
                      <p className="text-xs font-bold text-rose-600">
                        Please tick &ldquo;{ENTITY_AUTH_CONFIRM_LABEL}&rdquo; before continuing.
                      </p>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* ================= PAGE 3B: PRINCIPAL PLACE OF BUSINESS & UTILITY DOCUMENT ================= */}
        {currentPage === '3B' && (
          <div className="space-y-4 animate-fadeIn">
            <AddressFieldGroup
              label="Principal Place of Business Address"
              variant="property"
              value={premisesAddress}
              onChangeAddress={(addr, details) => {
                setPremisesAddress(addr);
                if (details) setPremisesAddressDetails(details);
              }}
              required
            />

            {/* Collapsible Optional Details (Ward, Property Tax No., Building Boundaries) */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
              <button
                type="button"
                onClick={() => setShowOptionalPremisesDetails((prev) => !prev)}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span>Optional Details</span>
                {showOptionalPremisesDetails ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                )}
              </button>

              {showOptionalPremisesDetails && (
                <div className="p-4 pt-2 border-t border-slate-200 space-y-4 bg-slate-50/50 animate-fadeIn">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Municipal Ward / Zone <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={wardNumber}
                        onChange={(e) => setWardNumber(e.target.value)}
                        placeholder={showExample ? "e.g. Ward 24, Zone 3" : ""}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Property Tax / Assessment No. <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={propertyTaxAssessmentNo}
                        onChange={(e) => setPropertyTaxAssessmentNo(e.target.value)}
                        placeholder={showExample ? "e.g. TAX/2023/88910" : ""}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <PropertyBoundariesSection
                    title="Building Boundaries"
                    value={buildingBoundaries}
                    onChange={setBuildingBoundaries}
                  />
                </div>
              )}
            </div>

            {/* Utility Document Upload (Electricity Bill not older than 2 months) */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 pt-3">
              <div>
                <label className="text-xs font-bold text-slate-900 block">
                  Upload Supporting Ownership / Utility Document <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] text-slate-500">
                  GST Rule 9 mandates an electricity bill, municipal tax receipt, or property deed
                </span>
              </div>

              <WhiteSelect
                variant="compact"
                value={ownershipDocType}
                onChange={(val) => setOwnershipDocType(val)}
                options={[
                  'Electricity Bill (Not older than 2 months)',
                  'Municipal Property Tax Receipt',
                  'Registered Sale Deed / Title Deed',
                  'Water Bill / Landline Bill'
                ]}
                aria-label="Ownership or Utility Document Type"
              />

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 bg-white border border-slate-200 rounded-xl">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">
                    {utilityDocFile
                      ? `Attached: ${utilityDocFile.fileName} (${Math.max(1, Math.round(utilityDocFile.sizeBytes / 1024))} KB)`
                      : 'Attach Scanned File (PDF/JPG/PNG)'}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    File must be clear and legible for GST officer audit
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <InAppMediaUploadButton
                    title={`Upload ${ownershipDocType || 'Supporting Utility Document'}`}
                    onFileSelected={(file) =>
                      handleRealFileObject(
                        file,
                        ownershipDocType || 'Supporting Utility Document',
                        setUtilityDocFile
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                      utilityDocFile
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                    }`}
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>{utilityDocFile ? 'Change File' : 'Upload Document'}</span>
                  </InAppMediaUploadButton>
                  {utilityDocFile && (
                    <button
                      type="button"
                      onClick={() => setUtilityDocFile(null)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-600 hover:text-rose-600 text-xs font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {utilityDocUploaded && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                    Owner Name Printed on Utility Bill / Deed <span className="text-slate-400 font-normal">(Optional Verification)</span>
                  </label>
                  <input
                    type="text"
                    value={docOwnerNameString}
                    onChange={(e) => setDocOwnerNameString(e.target.value)}
                    placeholder="Enter name exactly as printed on electricity bill"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900"
                  />
                  {nameMismatchDetected && (
                    <p className="text-[11px] text-amber-700 mt-1">
                      Note: If the electricity meter is registered in the name of an ancestor or builder, keep an inheritance or possession proof ready for GST queries.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= PAGE 4: GST COMPLIANCE & OFFICER INSPECTION CLAUSES ================= */}
        {currentPage === '4' && (
          <div className="space-y-5 animate-fadeIn">
            <div className="space-y-2.5">
              <TopicHeader
                number={1}
                title="Statutory GST Consent Clauses"
                question="Which GST compliance, inspection, and indemnity consents apply to these premises?"
                required
              />

              <label className={optionCardClass(clauseRule9Physical, '', true)}>
                <input
                  type="checkbox"
                  checked={clauseRule9Physical}
                  onChange={(e) => setClauseRule9Physical(e.target.checked)}
                  className="sr-only"
                />
                <CircleIndicator checked={clauseRule9Physical} className="mt-0.5" />
                <span className="text-xs text-slate-700">
                  <strong>Physical Verification by GST Officer (Rule 9):</strong> Landlord has no objection to physical inspection or verification of the premises by GST authorities.
                </span>
              </label>

              <label className={optionCardClass(clauseRule18Banner, '', true)}>
                <input
                  type="checkbox"
                  checked={clauseRule18Banner}
                  onChange={(e) => setClauseRule18Banner(e.target.checked)}
                  className="sr-only"
                />
                <CircleIndicator checked={clauseRule18Banner} className="mt-0.5" />
                <span className="text-xs text-slate-700">
                  <strong>Display of GSTIN Signboard (Rule 18):</strong> Full consent to display the business name and 15-digit GSTIN on the entrance signboard.
                </span>
              </label>

              <label className={optionCardClass(clauseSec35Books, '', true)}>
                <input
                  type="checkbox"
                  checked={clauseSec35Books}
                  onChange={(e) => setClauseSec35Books(e.target.checked)}
                  className="sr-only"
                />
                <CircleIndicator checked={clauseSec35Books} className="mt-0.5" />
                <span className="text-xs text-slate-700">
                  <strong>Maintenance of Books of Accounts (Section 35):</strong> Consent to keep business accounting records, invoices, and ledgers at these premises.
                </span>
              </label>

              <label className={optionCardClass(clauseTaxIndemnity, '', true)}>
                <input
                  type="checkbox"
                  checked={clauseTaxIndemnity}
                  onChange={(e) => setClauseTaxIndemnity(e.target.checked)}
                  className="sr-only"
                />
                <CircleIndicator checked={clauseTaxIndemnity} className="mt-0.5" />
                <span className="text-xs text-slate-700">
                  <strong>Tax Liability Indemnity:</strong> All commercial taxes, GST liabilities, and penalties remain solely with the tenant/grantee, not the property owner.
                </span>
              </label>
            </div>

            {/* Agreement / NOC Validity */}
            <div className={TOPIC_DIVIDER_CLASS}>
              <AgreementValiditySection
                topicNumber={2}
                value={agreementValidity}
                onChange={setAgreementValidity}
              />
            </div>

            {/* Signatory Authority Confirmation */}
            <div className={TOPIC_DIVIDER_CLASS}>
              <SignatoryAuthoritySection
                topicNumber={3}
                checked={signatoryAuthorized}
                onChange={(val) => {
                  setSignatoryAuthorized(val);
                  if (val) setShowSignatoryError(false);
                }}
                showError={showSignatoryError}
                isEntity={ownershipStatus === 'Authorized Director / Partner / Trustee'}
              />
            </div>

            <UpJurisdictionExecutionSection
              startingTopicNumber={4}
              courtJurisdictionCity={upCourtJurisdiction}
              onCourtJurisdictionCityChange={setUpCourtJurisdiction}
              placeOfExecutionCity={upExecutionPlace}
              onPlaceOfExecutionCityChange={setUpExecutionPlace}
            />

            {/* Custom Clauses */}
            <div className={TOPIC_DIVIDER_CLASS}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">
                    Custom Operational Clauses
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Add custom stipulations or mutually agreed covenants
                  </span>
                </div>
                <button
                  type="button"
                  onClick={addCustomGstClause}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Clause</span>
                </button>
              </div>

              {customGstClauses.length > 0 && (
                <div className="space-y-2 mt-2">
                  {customGstClauses.map((clause, idx) => (
                    <div key={clause.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Clause #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeCustomGstClause(clause.id)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={clause.header}
                        onChange={(e) => updateCustomGstClause(clause.id, 'header', e.target.value)}
                        placeholder="Clause Title (e.g. Sub-meter Agreement)"
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                      />
                      <textarea
                        rows={2}
                        value={clause.description}
                        onChange={(e) => updateCustomGstClause(clause.id, 'description', e.target.value)}
                        placeholder="Clause description or conditions"
                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-900 resize-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= PAGE 5: PLAN SELECTION, OPTIONAL WITNESSES & SUMMARY ================= */}
        {currentPage === '5' && (
          <div className="animate-fadeIn">
            <CheckoutPlansSection
              pricing={pricing}
              selectedPlan={selectedPlan}
              onSelectPlan={setSelectedPlan}
              aadhaarLast4={selfSignAadhaarLast4}
              onAadhaarLast4Change={setSelfSignAadhaarLast4}
              withWitnessSign={withWitnessSign}
              onToggleWitnessSign={setWithWitnessSign}
              witnessSection={
                <div className="space-y-4">
                  <WitnessDetailsCard
                    witnessNumber={1}
                    name={witness1Name}
                    onNameChange={setWitness1Name}
                    fatherName={witness1FatherName}
                    onFatherNameChange={setWitness1FatherName}
                    profession={witness1Profession}
                    onProfessionChange={setWitness1Profession}
                    email={witness1Email}
                    onEmailChange={setWitness1Email}
                    isAbove18={witness1Above18}
                    onIsAbove18Change={setWitness1Above18}
                    mobile={witness1Mobile}
                    onMobileChange={setWitness1Mobile}
                    address={witness1Address}
                    onAddressChange={setWitness1Address}
                    onAddressDetailsChange={setWitness1AddressDetails}
                  />

                  <WitnessDetailsCard
                    witnessNumber={2}
                    name={witness2Name}
                    onNameChange={setWitness2Name}
                    fatherName={witness2FatherName}
                    onFatherNameChange={setWitness2FatherName}
                    profession={witness2Profession}
                    onProfessionChange={setWitness2Profession}
                    email={witness2Email}
                    onEmailChange={setWitness2Email}
                    isAbove18={witness2Above18}
                    onIsAbove18Change={setWitness2Above18}
                    mobile={witness2Mobile}
                    onMobileChange={setWitness2Mobile}
                    address={witness2Address}
                    onAddressChange={setWitness2Address}
                    onAddressDetailsChange={setWitness2AddressDetails}
                  />
                </div>
              }
              shippingSection={
                <div className="space-y-3 animate-fadeIn">
                  <AddressFieldGroup
                    label="Courier Shipping Address"
                    variant="standard"
                    defaultState={selectedState}
                    value={shippingAddress}
                    onChangeAddress={(fullAddr, details) => {
                      setShippingAddress(fullAddr);
                      if (details) {
                        setShippingAddressDetails(details);
                        if (details.pincode !== undefined) {
                          setShippingPincode(details.pincode);
                        }
                      }
                    }}
                    required
                  />
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Courier Contact Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={shippingPhone}
                      onChange={(e) => setShippingPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder={showExample ? "9876543210" : ""}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono"
                    />
                  </div>
                </div>
              }
            />

            {/* Final Legal Declaration & Platform Disclaimer (Scrollable Box + 5 Checkboxes) */}
            <FinalLegalDeclarationSection
              declarations={declarations}
              onChange={(next) => {
                setDeclarations(next);
                if (consentError) setConsentError(null);
              }}
              noticeVersion={consentNoticeVersion}
              context={{ documentType: 'Landlord NOC for GST Registration' }}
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
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="mt-7 pt-4 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer transition-all inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          {currentPage !== '5' ? (
            <button
              type="button"
              onClick={() => {
                const stepMap: Record<StepId, StepId> = {
                  '1': '2',
                  '2': '3',
                  '3': '3B',
                  '3B': '4',
                  '4': '5',
                  '5': '5'
                };
                validateAndProceed(stepMap[currentPage]);
              }}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md cursor-pointer transition-all inline-flex items-center gap-1.5"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || !declarations.every(Boolean)}
              className="px-7 py-3 rounded-xl bg-[#15803d] hover:bg-[#166534] active:bg-[#14532d] text-white font-bold text-sm shadow-md cursor-pointer transition-all inline-flex items-center gap-2 disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <span>Submitting...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>I Agree &amp; Submit</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
      )}
      </HorizontalSwipeContainer>
    </div>
  );
};
