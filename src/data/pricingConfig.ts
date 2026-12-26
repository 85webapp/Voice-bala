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
  // 0. Used Phone, Laptop and Gadgets Sales Agreement
  'used-electronics-gadget-sales-purchase': {
    id: 'used-electronics-gadget-sales-purchase',
    title: 'Used Phone, Laptop and Gadgets Sales Agreement',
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

  // 7. Old Phones, Laptops & Gadgets Deals / Declaration Letter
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
    title: 'Old Bike Sales and Purchase Declaration',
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

  if (clean.includes('used electronic') || clean.includes('used phone') || clean.includes('gadget')) {
    return DOCUMENT_PRICING_RULES['used-electronics-gadget-sales-purchase'];
  }
  if (clean.includes('proprietorship')) {
    return DOCUMENT_PRICING_RULES['proprietorship-declaration-deed'];
  }
  if (clean.includes('declaration letter')) {
    return DOCUMENT_PRICING_RULES['declaration-letter'];
  }
  if (clean.includes('vehicle') || clean.includes('bike')) {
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

  const tier100to1000 = Math.min(stamp - 100, 900) * 0.12;
  const tier1000to2000 = stamp > 1000 ? Math.min(stamp - 1000, 1000) * 0.10 : 0;
  const tierAbove2000 = stamp > 2000 ? (stamp - 2000) * 0.08 : 0;

  return Math.round(base100 + tier100to1000 + tier1000to2000 + tierAbove2000);
}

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
 * Distinct promotional MRP anchors per plan so discounts look varied & realistic,
 * with "Most Popular" (100% Online) consistently showing the steepest % OFF.
 * Also splits 18% inclusive GST (0% on Govt Stamp Paper) and 22% Platform/Execution
 * handling charges out of the service fee without changing the customer's total payable.
 */
function buildPlanBreakdown(params: {
  planId: CheckoutPlanId;
  baseMargin: number;
  stampValue: number;
  eSignFee: number;
  witnessFee: number;
  courierFee: number;
  luckyDiscountPercent?: number | null;
}) {
  const rawTotal =
    params.baseMargin +
    params.stampValue +
    params.eSignFee +
    params.witnessFee +
    params.courierFee;

  const { totalPayable: basePayable, charmDiscount } = applyCharmAdjustment(rawTotal);

  // Under Indian GST rules, Govt Stamp Paper is a 0% GST exempt disbursement;
  // 18% GST applies inclusively to the non-stamp platform service & execution charges.
  const nonStampServicePool =
    params.baseMargin + params.eSignFee + params.witnessFee + params.courierFee;
  const inclusiveGst = Math.round(nonStampServicePool - nonStampServicePool / 1.18);
  const gstDeductedFromMargin = Math.min(Math.max(4, params.baseMargin - 6), inclusiveGst);
  const remainingAfterGst = Math.max(4, params.baseMargin - gstDeductedFromMargin);

  // Split 22% of remaining post-GST margin into transparent Gateway & E-Stamp Execution Handling Fee
  const executionHandlingFee = Math.max(2, Math.round(remainingAfterGst * 0.22));
  const netServiceFee = Math.max(2, remainingAfterGst - executionHandlingFee);

  // Plan-tiered promotional MRP multipliers so discount % clearly varies per plan
  const mrpMultiplier =
    params.planId === 'online_esign'
      ? 1.72 // ~41–44% OFF (Most Popular shows highest discount!)
      : params.planId === 'online_plus_physical'
      ? 1.42 // ~28–33% OFF
      : 1.24; // ~19–24% OFF

  const minGap =
    params.planId === 'online_esign'
      ? 45
      : params.planId === 'online_plus_physical'
      ? 35
      : 16;

  const rawMrp = Math.max(rawTotal + minGap, Math.ceil((rawTotal * mrpMultiplier) / 10) * 10);
  const mrpTotal = rawMrp % 10 === 0 ? rawMrp : Math.ceil(rawMrp / 10) * 10;

  const promoMarginOffset = mrpTotal - rawTotal;
  const listedServiceFee = netServiceFee + promoMarginOffset;
  const flatDiscountAmount = mrpTotal - basePayable;

  // Optional Lucky Spin bonus discount applied directly to the Service Fee
  const luckyDiscountPercent =
    typeof params.luckyDiscountPercent === 'number' && params.luckyDiscountPercent > 0
      ? params.luckyDiscountPercent
      : 0;
  const luckyDiscountAmount =
    luckyDiscountPercent > 0
      ? Math.max(1, Math.round(params.baseMargin * (luckyDiscountPercent / 100)))
      : 0;

  const totalPayable = Math.max(params.stampValue, basePayable - luckyDiscountAmount);
  const totalSavings = mrpTotal - totalPayable;
  const discountPercent = Math.round((totalSavings / mrpTotal) * 100);

  return {
    baseMargin: params.baseMargin,
    netServiceFee,
    executionHandlingFee,
    gstAmount: gstDeductedFromMargin,
    listedServiceFee,
    stampValue: params.stampValue,
    eSignFee: params.eSignFee,
    witnessFee: params.witnessFee,
    courierFee: params.courierFee,
    rawTotal,
    charmDiscount,
    mrpTotal,
    flatDiscountAmount,
    luckyDiscountPercent,
    luckyDiscountAmount,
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
  netServiceFee: number;
  executionHandlingFee: number;
  gstAmount: number;
  listedServiceFee: number;
  stampValue: number;
  eSignFee: number;
  witnessFee: number;
  courierFee: number;
  rawTotal: number;
  charmDiscount: number;
  mrpTotal: number;
  flatDiscountAmount: number;
  luckyDiscountPercent: number;
  luckyDiscountAmount: number;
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
  luckyDiscountPercent?: number | null;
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
  const onlineWitnessFee =
    rule.witnessOptionEnabled && Boolean(params.withWitnessSign)
      ? OPTIONAL_WITNESS_SIGN_FEE
      : 0;

  const selfBreakdown = buildPlanBreakdown({
    planId: 'self_sign',
    baseMargin: selfMargin,
    stampValue,
    eSignFee: 0,
    witnessFee: 0,
    courierFee: 0,
    luckyDiscountPercent: params.luckyDiscountPercent
  });

  const onlineBreakdown = buildPlanBreakdown({
    planId: 'online_esign',
    baseMargin: onlineMargin,
    stampValue,
    eSignFee: hiddenESignAmount,
    witnessFee: onlineWitnessFee,
    courierFee: 0,
    luckyDiscountPercent: params.luckyDiscountPercent
  });

  const physicalBreakdown = buildPlanBreakdown({
    planId: 'online_plus_physical',
    baseMargin: onlineMargin,
    stampValue,
    eSignFee: hiddenESignAmount,
    witnessFee: onlineWitnessFee,
    courierFee: PHYSICAL_COURIER_CHARGE,
    luckyDiscountPercent: params.luckyDiscountPercent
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
    netServiceFee: active.netServiceFee,
    executionHandlingFee: active.executionHandlingFee,
    gstAmount: active.gstAmount,
    listedServiceFee: active.listedServiceFee,
    stampValue: active.stampValue,
    eSignFee: active.eSignFee,
    witnessFee: active.witnessFee,
    courierFee: active.courierFee,
    rawTotal: active.rawTotal,
    charmDiscount: active.charmDiscount,
    mrpTotal: active.mrpTotal,
    flatDiscountAmount: active.flatDiscountAmount,
    luckyDiscountPercent: active.luckyDiscountPercent,
    luckyDiscountAmount: active.luckyDiscountAmount,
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
