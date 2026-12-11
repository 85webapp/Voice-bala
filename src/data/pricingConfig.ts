export type CheckoutPlanId = 'self_sign' | 'online_esign' | 'online_plus_physical';

export const E_SIGN_FEE_PER_SIGN = 25;
export const OPTIONAL_WITNESS_SIGN_FEE = 49;
export const PHYSICAL_COURIER_CHARGE = 50;

export interface DocumentPricingRule {
  id: string;
  title: string;
  /** Default / reference margin (legacy compatibility) */
  baseMargin: number;
  /** Default stamp paper denomination (₹10 or ₹100) */
  stampValue: number;
  /** Internal hidden signature count (never displayed directly in UI) */
  signCount: number;
  /** Whether the optional "With Witness Sign" toggle is shown on pricing */
  witnessOptionEnabled: boolean;
  /** True for 1-party / unilateral documents */
  isUnilateral: boolean;
}

export const DOCUMENT_PRICING_RULES: Record<string, DocumentPricingRule> = {
  // 0. Used Electronics/Gadget Sales and Purchase Agreement
  'used-electronics-gadget-sales-purchase': {
    id: 'used-electronics-gadget-sales-purchase',
    title: 'Used Electronics/Gadget Sales and Purchase Agreement',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },

  // 1. Rent & Property
  'rent-11-month': {
    id: 'rent-11-month',
    title: '11th Month Rent Agreement',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'landlord-noc-business': {
    id: 'landlord-noc-business',
    title: 'Landlord NOC for Business',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'landlord-noc-gst': {
    id: 'landlord-noc-gst',
    title: 'Landlord NOC for GST',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },

  // 2. Creators and Freelancers
  'brand-sponsorship-promo': {
    id: 'brand-sponsorship-promo',
    title: 'Brand Sponsorship & Promotion Agreement',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'influencer-collab-agreement': {
    id: 'influencer-collab-agreement',
    title: 'Influencer Collaboration Agreement',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'content-rights-agreement': {
    id: 'content-rights-agreement',
    title: 'Content Rights Agreement',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'copyright-transfer-agreement': {
    id: 'copyright-transfer-agreement',
    title: 'Copyright Transfer Agreement',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'freelancer-client-contract': {
    id: 'freelancer-client-contract',
    title: 'Freelancer & Client Service Contract',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'nda-agreement': {
    id: 'nda-agreement',
    title: 'Non-Disclosure Agreement (NDA)',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'video-audio-release-form': {
    id: 'video-audio-release-form',
    title: 'Video/Audio Release Form',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },

  // 3. Business and Partnerships
  'proprietorship-declaration-deed': {
    id: 'proprietorship-declaration-deed',
    title: 'Proprietorship Declaration Deed',
    baseMargin: 43,
    stampValue: 100,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'founder-co-founder-agreement': {
    id: 'founder-co-founder-agreement',
    title: 'Founder and Co-Founder Agreement',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },
  'equipments-machinery-lease': {
    id: 'equipments-machinery-lease',
    title: 'Equipment & Machinery Lease Agreement',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },

  // 4. Vendor, Supplier & IT
  'vendor-supplier-agreement': {
    id: 'vendor-supplier-agreement',
    title: 'Vendor & Supplier Agreement',
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  },

  // 5. Personal Affidavits (₹10 stamp, 1 hidden sign, no optional witness)
  'name-change-affidavit': {
    id: 'name-change-affidavit',
    title: 'Name Change Affidavit',
    baseMargin: 25,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'address-proof-affidavit': {
    id: 'address-proof-affidavit',
    title: 'Address Proof Correction Affidavit',
    baseMargin: 25,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'dob-correction-affidavit': {
    id: 'dob-correction-affidavit',
    title: 'Date of Birth Correction Affidavit',
    baseMargin: 25,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'loss-of-document-affidavit': {
    id: 'loss-of-document-affidavit',
    title: 'Loss of Document Affidavit',
    baseMargin: 25,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },

  // 6. Education, Job & Government (₹10 stamp, 1 hidden sign, no optional witness)
  'anti-ragging-affidavit': {
    id: 'anti-ragging-affidavit',
    title: 'Anti-Ragging Affidavit',
    baseMargin: 25,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'gap-year-affidavit': {
    id: 'gap-year-affidavit',
    title: 'Gap Year Affidavit',
    baseMargin: 25,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'income-affidavit': {
    id: 'income-affidavit',
    title: 'Income Affidavit',
    baseMargin: 25,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'unemployment-affidavit': {
    id: 'unemployment-affidavit',
    title: 'Unemployment Affidavit',
    baseMargin: 25,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'first-child-affidavit': {
    id: 'first-child-affidavit',
    title: 'First Child Affidavit',
    baseMargin: 25,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'single-girl-child-affidavit': {
    id: 'single-girl-child-affidavit',
    title: 'Single Girl Child Affidavit',
    baseMargin: 25,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },

  // 7. Finance, HR & Vehicle
  'declaration-letter': {
    id: 'declaration-letter',
    title: 'Declaration Letter',
    baseMargin: 25,
    stampValue: 10,
    signCount: 1,
    witnessOptionEnabled: false,
    isUnilateral: true
  },
  'old-vehicle-sales-declaration': {
    id: 'old-vehicle-sales-declaration',
    title: 'Old Vehicle Sales and Purchase Declaration',
    baseMargin: 46,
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
      baseMargin: 25,
      stampValue: 10,
      signCount: 1,
      witnessOptionEnabled: false,
      isUnilateral: true
    };
  }

  // Fallback for bilateral commercial agreements
  return {
    id: clean || 'agreement-generic',
    title: docTitleOrId,
    baseMargin: 46,
    stampValue: 100,
    signCount: 2,
    witnessOptionEnabled: true,
    isUnilateral: false
  };
}

/**
 * Computes progressive drafting & service commission based on stamp paper value,
 * execution mode (self-sign vs online e-sign), and hidden signature count.
 * - ₹10 Stamp Paper: strictly ₹25 regardless of Self-Sign or Online E-Sign.
 * - ₹100 Stamp Paper: ₹40 (Self-Sign), or ₹43 (1 sign) / ₹46 (2 signs) / ₹48 (3 signs) / ₹50 (4+ signs).
 * - Between ₹10 & ₹100: smooth monotone ramp from ₹25 up to the ₹100 tier fee.
 * - Between ₹100 & ₹1000: +₹1.20 per ₹10 stamp step (+0.12 per ₹1).
 * - Above ₹1000: +₹1.00 per ₹10 up to ₹2000, tapering to +₹0.80 per ₹10 above ₹2000.
 */
export function calculateProgressiveCommission(params: {
  stampValue: number;
  isSelfSign: boolean;
  signCount: number;
}): number {
  const stamp = Math.max(10, Math.round(params.stampValue));

  const getOnlineTierAt100 = (signs: number): number => {
    if (signs >= 4) return 50;
    if (signs === 3) return 48;
    if (signs === 2) return 46;
    return 43;
  };

  const base100 = params.isSelfSign ? 40 : getOnlineTierAt100(params.signCount);

  if (stamp <= 10) {
    return 25;
  }

  if (stamp < 100) {
    return Math.round(25 + ((stamp - 10) / 90) * (base100 - 25));
  }

  if (stamp === 100) {
    return base100;
  }

  // Progressive escalation above ₹100
  const tier100to1000 = Math.min(stamp - 100, 900) * 0.12;
  const tier1000to2000 = stamp > 1000 ? Math.min(stamp - 1000, 1000) * 0.10 : 0;
  const tierAbove2000 = stamp > 2000 ? (stamp - 2000) * 0.08 : 0;

  return Math.round(base100 + tier100to1000 + tier1000to2000 + tierAbove2000);
}

/**
 * Avoids flat round totals (numbers ending in 0 or 5, e.g., 40->39, 45->44, 140->139, 250->249)
 * by applying a -₹1 charm pricing adjustment.
 */
export function applyCharmAdjustment(rawTotal: number): {
  totalPayable: number;
  charmDiscount: number;
} {
  if (rawTotal > 10 && rawTotal % 5 === 0) {
    return {
      totalPayable: rawTotal - 1,
      charmDiscount: 1
    };
  }
  return {
    totalPayable: rawTotal,
    charmDiscount: 0
  };
}

/**
 * Builds consistent MRP strikethrough pricing + Flat Discount metrics so itemized
 * breakdown (Listed Service Fee + Stamp + E-Sign + Witness + Courier - Flat Discount)
 * reconciles to the exact rupee with totalPayable.
 */
function buildPlanBreakdown(params: {
  baseMargin: number;
  stampValue: number;
  eSignFee: number;
  witnessFee: number;
  courierFee: number;
}) {
  const rawTotal =
    params.baseMargin +
    params.stampValue +
    params.eSignFee +
    params.witnessFee +
    params.courierFee;

  const { totalPayable, charmDiscount } = applyCharmAdjustment(rawTotal);

  // Promotional MRP anchor cleanly rounded up to nearest ₹10 above ~1.4x rawTotal
  const minMrp = Math.max(rawTotal + 45, Math.ceil((rawTotal * 1.42) / 10) * 10);
  const mrpTotal = minMrp % 10 === 0 ? minMrp : Math.ceil(minMrp / 10) * 10;
  const promoMarginOffset = mrpTotal - rawTotal;
  const listedServiceFee = params.baseMargin + promoMarginOffset;
  const flatDiscountAmount = mrpTotal - totalPayable;
  const discountPercent = Math.round((flatDiscountAmount / mrpTotal) * 100);

  return {
    baseMargin: params.baseMargin,
    listedServiceFee,
    stampValue: params.stampValue,
    eSignFee: params.eSignFee,
    witnessFee: params.witnessFee,
    courierFee: params.courierFee,
    rawTotal,
    charmDiscount,
    mrpTotal,
    flatDiscountAmount,
    discountPercent,
    totalPayable
  };
}

export interface PlanPricingSummary {
  totalPayable: number;
  mrpTotal: number;
  flatDiscountAmount: number;
  discountPercent: number;
}

export interface ComputedCheckoutPricing {
  planId: CheckoutPlanId;
  rule: DocumentPricingRule;
  baseMargin: number;
  listedServiceFee: number;
  stampValue: number;
  eSignFee: number;
  witnessFee: number;
  courierFee: number;
  rawTotal: number;
  charmDiscount: number;
  mrpTotal: number;
  flatDiscountAmount: number;
  discountPercent: number;
  totalPayable: number;
  planTotals: {
    self_sign: number;
    online_esign: number;
    online_plus_physical: number;
  };
  planSummaries: {
    self_sign: PlanPricingSummary;
    online_esign: PlanPricingSummary;
    online_plus_physical: PlanPricingSummary;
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
      ? Math.round(params.stampOverride)
      : rule.stampValue;

  const selfMargin = calculateProgressiveCommission({
    stampValue,
    isSelfSign: true,
    signCount: rule.signCount
  });
  const onlineMargin = calculateProgressiveCommission({
    stampValue,
    isSelfSign: false,
    signCount: rule.signCount
  });

  const hiddenESignAmount = rule.signCount * E_SIGN_FEE_PER_SIGN;
  // With Witness Sign costs +₹49 only on online / physical plans; ₹0 on Self-Sign draft format
  const onlineWitnessFee =
    rule.witnessOptionEnabled && Boolean(params.withWitnessSign)
      ? OPTIONAL_WITNESS_SIGN_FEE
      : 0;

  const selfBreakdown = buildPlanBreakdown({
    baseMargin: selfMargin,
    stampValue,
    eSignFee: 0,
    witnessFee: 0,
    courierFee: 0
  });

  const onlineBreakdown = buildPlanBreakdown({
    baseMargin: onlineMargin,
    stampValue,
    eSignFee: hiddenESignAmount,
    witnessFee: onlineWitnessFee,
    courierFee: 0
  });

  const physicalBreakdown = buildPlanBreakdown({
    baseMargin: onlineMargin,
    stampValue,
    eSignFee: hiddenESignAmount,
    witnessFee: onlineWitnessFee,
    courierFee: PHYSICAL_COURIER_CHARGE
  });

  const breakdownByPlan = {
    self_sign: selfBreakdown,
    online_esign: onlineBreakdown,
    online_plus_physical: physicalBreakdown
  };

  const active = breakdownByPlan[params.planId];

  return {
    planId: params.planId,
    rule,
    baseMargin: active.baseMargin,
    listedServiceFee: active.listedServiceFee,
    stampValue: active.stampValue,
    eSignFee: active.eSignFee,
    witnessFee: active.witnessFee,
    courierFee: active.courierFee,
    rawTotal: active.rawTotal,
    charmDiscount: active.charmDiscount,
    mrpTotal: active.mrpTotal,
    flatDiscountAmount: active.flatDiscountAmount,
    discountPercent: active.discountPercent,
    totalPayable: active.totalPayable,
    planTotals: {
      self_sign: selfBreakdown.totalPayable,
      online_esign: onlineBreakdown.totalPayable,
      online_plus_physical: physicalBreakdown.totalPayable
    },
    planSummaries: {
      self_sign: {
        totalPayable: selfBreakdown.totalPayable,
        mrpTotal: selfBreakdown.mrpTotal,
        flatDiscountAmount: selfBreakdown.flatDiscountAmount,
        discountPercent: selfBreakdown.discountPercent
      },
      online_esign: {
        totalPayable: onlineBreakdown.totalPayable,
        mrpTotal: onlineBreakdown.mrpTotal,
        flatDiscountAmount: onlineBreakdown.flatDiscountAmount,
        discountPercent: onlineBreakdown.discountPercent
      },
      online_plus_physical: {
        totalPayable: physicalBreakdown.totalPayable,
        mrpTotal: physicalBreakdown.mrpTotal,
        flatDiscountAmount: physicalBreakdown.flatDiscountAmount,
        discountPercent: physicalBreakdown.discountPercent
      }
    }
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
