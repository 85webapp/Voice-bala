export type CheckoutPlanId = 'self_sign' | 'online_esign' | 'online_plus_physical';

export const E_SIGN_FEE_PER_SIGN = 25;
export const OPTIONAL_WITNESS_SIGN_FEE = 49;
export const PHYSICAL_COURIER_CHARGE = 60;

export interface DocumentPricingRule {
  id: string;
  title: string;
  /** Drafting & service margin fee (varies per document complexity) */
  baseMargin: number;
  /** Default stamp paper denomination (₹10 or ₹100) */
  stampValue: number;
  /** Internal hidden signature count (never displayed directly in UI) */
  signCount: 1 | 2;
  /** Whether the optional "With Witness Sign (+₹49)" toggle is shown on pricing */
  witnessOptionEnabled: boolean;
  /** True for 1-party / unilateral documents */
  isUnilateral: boolean;
}

export const DOCUMENT_PRICING_RULES: Record<string, DocumentPricingRule> = {
  // 0. Used Electronics/Gadget Sales and Purchase Agreement
  'used-electronics-gadget-sales-purchase': {
    id: 'used-electronics-gadget-sales-purchase',
    title: 'Used Electronics/Gadget Sales and Purchase Agreement',
    baseMargin: 179,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },

  // 1. Rent & Property
  'rent-11-month': {
    id: 'rent-11-month',
    title: '11th Month Rent Agreement',
    baseMargin: 199,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'landlord-noc-business': {
    id: 'landlord-noc-business',
    title: 'Landlord NOC for Business',
    baseMargin: 149,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'landlord-noc-gst': {
    id: 'landlord-noc-gst',
    title: 'Landlord NOC for GST',
    baseMargin: 149,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },

  // 2. Creators and Freelancers
  'brand-sponsorship-promo': {
    id: 'brand-sponsorship-promo',
    title: 'Brand Sponsorship & Promotion Agreement',
    baseMargin: 249,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'influencer-collab-agreement': {
    id: 'influencer-collab-agreement',
    title: 'Influencer Collaboration Agreement',
    baseMargin: 219,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'content-rights-agreement': {
    id: 'content-rights-agreement',
    title: 'Content Rights Agreement',
    baseMargin: 219,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'copyright-transfer-agreement': {
    id: 'copyright-transfer-agreement',
    title: 'Copyright Transfer Agreement',
    baseMargin: 249,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'freelancer-client-contract': {
    id: 'freelancer-client-contract',
    title: 'Freelancer & Client Service Contract',
    baseMargin: 199,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'nda-agreement': {
    id: 'nda-agreement',
    title: 'Non-Disclosure Agreement (NDA)',
    baseMargin: 199,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'video-audio-release-form': {
    id: 'video-audio-release-form',
    title: 'Video/Audio Release Form',
    baseMargin: 149,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },

  // 3. Business and Partnerships
  'proprietorship-declaration-deed': {
    id: 'proprietorship-declaration-deed',
    title: 'Proprietorship Declaration Deed',
    baseMargin: 169,
    stampValue: 100,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'founder-co-founder-agreement': {
    id: 'founder-co-founder-agreement',
    title: 'Founder and Co-Founder Agreement',
    baseMargin: 399,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'equipments-machinery-lease': {
    id: 'equipments-machinery-lease',
    title: 'Equipment & Machinery Lease Agreement',
    baseMargin: 249,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },

  // 4. Vendor, Supplier & IT
  'vendor-supplier-agreement': {
    id: 'vendor-supplier-agreement',
    title: 'Vendor & Supplier Agreement',
    baseMargin: 249,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },

  // 5. Personal Affidavits (₹10 stamp, 1 hidden sign, no optional witness)
  'name-change-affidavit': {
    id: 'name-change-affidavit',
    title: 'Name Change Affidavit',
    baseMargin: 149,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'address-proof-affidavit': {
    id: 'address-proof-affidavit',
    title: 'Address Proof Correction Affidavit',
    baseMargin: 149,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'dob-correction-affidavit': {
    id: 'dob-correction-affidavit',
    title: 'Date of Birth Correction Affidavit',
    baseMargin: 149,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'loss-of-document-affidavit': {
    id: 'loss-of-document-affidavit',
    title: 'Loss of Document Affidavit',
    baseMargin: 149,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },

  // 6. Education, Job & Government (₹10 stamp, 1 hidden sign, no optional witness)
  'anti-ragging-affidavit': {
    id: 'anti-ragging-affidavit',
    title: 'Anti-Ragging Affidavit',
    baseMargin: 129,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'gap-year-affidavit': {
    id: 'gap-year-affidavit',
    title: 'Gap Year Affidavit',
    baseMargin: 129,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'income-affidavit': {
    id: 'income-affidavit',
    title: 'Income Affidavit',
    baseMargin: 149,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'unemployment-affidavit': {
    id: 'unemployment-affidavit',
    title: 'Unemployment Affidavit',
    baseMargin: 149,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'first-child-affidavit': {
    id: 'first-child-affidavit',
    title: 'First Child Affidavit',
    baseMargin: 149,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'single-girl-child-affidavit': {
    id: 'single-girl-child-affidavit',
    title: 'Single Girl Child Affidavit',
    baseMargin: 149,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },

  // 7. Finance, HR & Vehicle
  'declaration-letter': {
    id: 'declaration-letter',
    title: 'Declaration Letter',
    baseMargin: 149,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'old-vehicle-sales-declaration': {
    id: 'old-vehicle-sales-declaration',
    title: 'Old Vehicle Sales and Purchase Declaration',
    baseMargin: 169,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  }
};

export function getDocumentPricingRule(docTitleOrId: string): DocumentPricingRule {
  const clean = (docTitleOrId || '').toLowerCase().trim();

  if (DOCUMENT_PRICING_RULES[clean]) {
    return DOCUMENT_PRICING_RULES[clean];
  }

  for (const rule of Object.values(DOCUMENT_PRICING_RULES)) {
    if (rule.title.toLowerCase() === clean) {
      return rule;
    }
  }

  if (clean.includes('used electronic') || clean.includes('gadget')) {
    return DOCUMENT_PRICING_RULES['used-electronics-gadget-sales-purchase'];
  }
  if (clean.includes('proprietorship')) {
    return DOCUMENT_PRICING_RULES['proprietorship-declaration-deed'];
  }
  if (clean.includes('declaration letter')) {
    return DOCUMENT_PRICING_RULES['declaration-letter'];
  }
  if (clean.includes('vehicle')) {
    return DOCUMENT_PRICING_RULES['old-vehicle-sales-declaration'];
  }
  if (clean.includes('gst') && clean.includes('noc')) {
    return DOCUMENT_PRICING_RULES['landlord-noc-gst'];
  }
  if (clean.includes('noc')) {
    return DOCUMENT_PRICING_RULES['landlord-noc-business'];
  }
  if (clean.includes('machinery') || clean.includes('equipment')) {
    return DOCUMENT_PRICING_RULES['equipments-machinery-lease'];
  }
  if (/\brent\b|\btenan|\blease\b/.test(clean)) {
    return DOCUMENT_PRICING_RULES['rent-11-month'];
  }
  if (clean.includes('founder')) {
    return DOCUMENT_PRICING_RULES['founder-co-founder-agreement'];
  }
  if (clean.includes('sponsorship')) {
    return DOCUMENT_PRICING_RULES['brand-sponsorship-promo'];
  }
  if (clean.includes('influencer') || clean.includes('collab')) {
    return DOCUMENT_PRICING_RULES['influencer-collab-agreement'];
  }
  if (clean.includes('content right') || clean.includes('content write')) {
    return DOCUMENT_PRICING_RULES['content-rights-agreement'];
  }
  if (clean.includes('copyright')) {
    return DOCUMENT_PRICING_RULES['copyright-transfer-agreement'];
  }
  if (clean.includes('freelancer')) {
    return DOCUMENT_PRICING_RULES['freelancer-client-contract'];
  }
  if (clean.includes('nda') || clean.includes('non-disclosure')) {
    return DOCUMENT_PRICING_RULES['nda-agreement'];
  }
  if (clean.includes('video') || clean.includes('release')) {
    return DOCUMENT_PRICING_RULES['video-audio-release-form'];
  }
  if (clean.includes('vendor') || clean.includes('supplier')) {
    return DOCUMENT_PRICING_RULES['vendor-supplier-agreement'];
  }
  if (clean.includes('affidavit')) {
    if (clean.includes('anti-ragging') || clean.includes('ragging')) {
      return DOCUMENT_PRICING_RULES['anti-ragging-affidavit'];
    }
    if (clean.includes('gap year')) {
      return DOCUMENT_PRICING_RULES['gap-year-affidavit'];
    }
    return {
      id: 'affidavit-generic',
      title: docTitleOrId,
      baseMargin: 149,
      stampValue: 10,
      signCount: 1,
      witnessOptionEnabled: false,
      isUnilateral: true
    };
  }

  // Fallback for bilateral commercial agreements (e.g. Software/IT or Job Work)
  return {
    id: clean || 'agreement-generic',
    title: docTitleOrId,
    baseMargin: 199,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  };
}

export interface ComputedCheckoutPricing {
  planId: CheckoutPlanId;
  rule: DocumentPricingRule;
  baseMargin: number;
  stampValue: number;
  eSignFee: number;
  witnessFee: number;
  courierFee: number;
  totalPayable: number;
  planTotals: {
    self_sign: number;
    online_esign: number;
    online_plus_physical: number;
  };
}

export function calculateDocumentPricing(params: {
  docTitleOrId: string;
  planId: CheckoutPlanId;
  stampOverride?: number | null;
  withWitnessSign?: boolean;
}): ComputedCheckoutPricing {
  const rule = getDocumentPricingRule(params.docTitleOrId);
  const stampValue =
    typeof params.stampOverride === 'number' && params.stampOverride > 0
      ? params.stampOverride
      : rule.stampValue;

  const baseMargin = rule.baseMargin;
  const hiddenESignAmount = rule.signCount * E_SIGN_FEE_PER_SIGN;
  const witnessFee =
    rule.witnessOptionEnabled && Boolean(params.withWitnessSign)
      ? OPTIONAL_WITNESS_SIGN_FEE
      : 0;

  const planTotals = {
    self_sign: baseMargin + stampValue + witnessFee,
    online_esign: baseMargin + stampValue + hiddenESignAmount + witnessFee,
    online_plus_physical:
      baseMargin + stampValue + hiddenESignAmount + witnessFee + PHYSICAL_COURIER_CHARGE
  };

  const eSignFee = params.planId === 'self_sign' ? 0 : hiddenESignAmount;
  const courierFee = params.planId === 'online_plus_physical' ? PHYSICAL_COURIER_CHARGE : 0;
  const totalPayable = planTotals[params.planId];

  return {
    planId: params.planId,
    rule,
    baseMargin,
    stampValue,
    eSignFee,
    witnessFee,
    courierFee,
    totalPayable,
    planTotals
  };
}

export function getPlanDisplayLabel(planId: CheckoutPlanId): string {
  switch (planId) {
    case 'self_sign':
      return 'Draft + Stamp Only (Self-Sign)';
    case 'online_esign':
      return '100% Online (With Digital E-Sign)';
    case 'online_plus_physical':
      return 'Online + Physical Home Delivery';
  }
}

export function getPlanOrderDeliveryType(planId: CheckoutPlanId): string {
  switch (planId) {
    case 'self_sign':
      return 'Draft + Stamp Only (Self-Sign)';
    case 'online_esign':
      return '100% Online (Digital E-Sign)';
    case 'online_plus_physical':
      return 'Digital + Physical Courier';
  }
}
