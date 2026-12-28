import React, { useState } from 'react';
import { CheckCircle2, FileText, ShieldCheck, Sparkles, Truck, Users } from 'lucide-react';
import {
  CheckoutPlanId,
  ComputedCheckoutPricing,
  OPTIONAL_WITNESS_SIGN_FEE,
  PHYSICAL_COURIER_CHARGE
} from '../data/pricingConfig';
import { CircleIndicator, optionCardClass } from './OptionControl';
import { LuckyDiscountPercent, TryYourLuckModal } from './TryYourLuckModal';
import { MaskedAadhaarLast4Input } from './SmartIdentityInputs';

export const CHECKOUT_PAGE_SPLIT_CLASS =
  '-mx-5 sm:-mx-7 bg-[#f8fafc] border-y border-slate-200 h-4 my-6';

interface CheckoutPlansSectionProps {
  pricing: ComputedCheckoutPricing;
  selectedPlan: CheckoutPlanId;
  onSelectPlan: (plan: CheckoutPlanId) => void;
  withWitnessSign: boolean;
  onToggleWitnessSign: (enabled: boolean) => void;
  aadhaarLast4?: string;
  onAadhaarLast4Change?: (digits: string) => void;
  showSecondPartyAadhaar?: boolean;
  firstPartyLabelName?: string;
  secondPartyLabelName?: string;
  secondPartyAadhaarLast4?: string;
  onSecondPartyAadhaarLast4Change?: (digits: string) => void;
  firstPartyAadhaarSourceHint?: string;
  witnessSection?: React.ReactNode;
  shippingSection?: React.ReactNode;
  standaloneCards?: boolean;
}

export const CheckoutPlansSection: React.FC<CheckoutPlansSectionProps> = ({
  pricing,
  selectedPlan,
  onSelectPlan,
  withWitnessSign,
  onToggleWitnessSign,
  aadhaarLast4: controlledAadhaarLast4,
  onAadhaarLast4Change,
  showSecondPartyAadhaar = false,
  firstPartyLabelName,
  secondPartyLabelName,
  secondPartyAadhaarLast4: controlledSecondAadhaarLast4,
  onSecondPartyAadhaarLast4Change,
  firstPartyAadhaarSourceHint,
  witnessSection,
  shippingSection,
  standaloneCards = false
}) => {
  const [internalAadhaarLast4, setInternalAadhaarLast4] = useState('');
  const [internalSecondAadhaarLast4, setInternalSecondAadhaarLast4] = useState('');
  const aadhaarLast4 =
    controlledAadhaarLast4 !== undefined ? controlledAadhaarLast4 : internalAadhaarLast4;
  const setAadhaarLast4 = (raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(0, 4);
    if (onAadhaarLast4Change) {
      onAadhaarLast4Change(clean);
    } else {
      setInternalAadhaarLast4(clean);
    }
  };
  const secondPartyAadhaarLast4 =
    controlledSecondAadhaarLast4 !== undefined
      ? controlledSecondAadhaarLast4
      : internalSecondAadhaarLast4;
  const setSecondPartyAadhaarLast4 = (raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(0, 4);
    if (onSecondPartyAadhaarLast4Change) {
      onSecondPartyAadhaarLast4Change(clean);
    } else {
      setInternalSecondAadhaarLast4(clean);
    }
  };
  const { planSummaries, rule } = pricing;
  const isSelfSign = selectedPlan === 'self_sign';
  const cleanFirstName = (firstPartyLabelName || '').trim();
  const cleanSecondName = (secondPartyLabelName || '').trim();

  const plans: Array<{
    id: CheckoutPlanId;
    title: string;
    subtitle: string;
    points: string[];
    price: number;
    mrp: number;
    discountPercent: number;
    badge?: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'self_sign',
      title: 'Draft + Stamp Only (Self-Sign)',
      subtitle: 'Ready Document + E-Stamp Paper (PDF)',
      points: ['Download PDF & print yourself', 'Sign manually at your convenience'],
      price: planSummaries.self_sign.totalPayable,
      mrp: planSummaries.self_sign.mrpTotal,
      discountPercent: planSummaries.self_sign.discountPercent,
      icon: (
        <FileText
          className={`w-5 h-5 ${selectedPlan === 'self_sign' ? 'text-[#15803d]' : 'text-slate-400'}`}
        />
      )
    },
    {
      id: 'online_esign',
      title: '100% Online (With Digital E-Sign)',
      subtitle: 'Ready Document + E-Stamp + Aadhaar E-Sign',
      points: ['Complete Aadhaar OTP E-Sign online', 'Zero printing · Ready in 1-2 hours'],
      price: planSummaries.online_esign.totalPayable,
      mrp: planSummaries.online_esign.mrpTotal,
      discountPercent: planSummaries.online_esign.discountPercent,
      badge: 'Most Popular',
      icon: (
        <ShieldCheck
          className={`w-5 h-5 ${
            selectedPlan === 'online_esign' ? 'text-[#15803d]' : 'text-slate-400'
          }`}
        />
      )
    },
    {
      id: 'online_plus_physical',
      title: 'Online + Physical Home Delivery',
      subtitle: 'E-Sign Copy + Printed Stamp Paper Courier',
      points: [
        'Digital copy in 1-2 hrs + Speed Post',
        `Includes +₹${PHYSICAL_COURIER_CHARGE} courier charge`
      ],
      price: planSummaries.online_plus_physical.totalPayable,
      mrp: planSummaries.online_plus_physical.mrpTotal,
      discountPercent: planSummaries.online_plus_physical.discountPercent,
      icon: (
        <Truck
          className={`w-5 h-5 ${
            selectedPlan === 'online_plus_physical' ? 'text-[#15803d]' : 'text-slate-400'
          }`}
        />
      )
    }
  ];

  const planBlock = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 pb-1">
        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
          Select Your Delivery &amp; Execution Plan <span className="text-red-500 font-bold">*</span>
        </span>
      </div>

      {/* 3 Plan Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {plans.map((plan) => {
          const isSelected = selectedPlan === plan.id;
          return (
            <div
              key={plan.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectPlan(plan.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPlan(plan.id);
                }
              }}
              className={`relative p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                isSelected
                  ? 'bg-[#f0fdf4] border-2 border-[#15803d] shadow-xs'
                  : 'bg-white border-slate-200 hover:bg-slate-50/70 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    {plan.icon}
                    {plan.badge && (
                      <span className="px-2 py-0.5 rounded-md bg-[#1e40af] text-white text-[10px] font-bold tracking-tight shadow-2xs">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <CircleIndicator checked={isSelected} accent="green" />
                </div>

                <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                  {plan.title}
                </h4>
                <span className="text-[11px] text-slate-600 block mt-1 leading-snug">
                  {plan.subtitle}
                </span>

                <ul className="mt-2.5 space-y-1 text-[11px] text-slate-500 leading-snug">
                  {plan.points.map((pt) => (
                    <li key={pt}>• {pt}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/80">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="text-[11px] text-slate-400 line-through tabular-nums">
                    ₹{plan.mrp}
                  </span>
                  <span className="text-[10px] font-extrabold text-[#15803d] bg-[#dcfce7] border border-[#bbf7d0] px-1.5 py-0.5 rounded">
                    Flat {plan.discountPercent}% OFF
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-semibold text-slate-600">Total Payable</span>
                  <span className="text-base sm:text-lg font-black text-[#15803d] tabular-nums">
                    ₹{plan.price}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Masked Last 4 Digits of Aadhaar (Shown ONLY on Self-Sign / Without e-Sign) */}
      {isSelfSign && (
        <div className="mt-2 p-4 rounded-xl bg-[#f0fdf4] border border-[#bbf7d0] space-y-4 animate-fadeIn">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="block text-xs sm:text-sm font-bold text-slate-900">
                First Party{cleanFirstName ? ` (${cleanFirstName})` : ''} — Aadhaar Card (Last 4
                Digits) <span className="text-red-500 font-bold">*</span>
              </label>
              <span className="text-[11px] font-semibold text-[#15803d]">
                Only last 4 digits required
              </span>
            </div>
            <MaskedAadhaarLast4Input
              value={aadhaarLast4}
              onValueChange={setAadhaarLast4}
              accentColor="green"
              validationKey="first party aadhaar last 4 digits"
              ariaLabel={`First Party${cleanFirstName ? ` ${cleanFirstName}` : ''} last 4 digits of Aadhaar card`}
            />
            {firstPartyAadhaarSourceHint && (
              <p className="text-[11px] font-medium text-[#15803d]">
                {firstPartyAadhaarSourceHint}
              </p>
            )}
          </div>

          {showSecondPartyAadhaar && (
            <div className="pt-3 border-t border-[#bbf7d0] space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="block text-xs sm:text-sm font-bold text-slate-900">
                  Second Party{cleanSecondName ? ` (${cleanSecondName})` : ''} — Aadhaar Card (Last
                  4 Digits) <span className="text-red-500 font-bold">*</span>
                </label>
                <span className="text-[11px] font-semibold text-[#15803d]">
                  Only last 4 digits required
                </span>
              </div>
              <MaskedAadhaarLast4Input
                value={secondPartyAadhaarLast4}
                onValueChange={setSecondPartyAadhaarLast4}
                accentColor="green"
                validationKey="second party aadhaar last 4 digits"
                ariaLabel={`Second Party${cleanSecondName ? ` ${cleanSecondName}` : ''} last 4 digits of Aadhaar card`}
              />
            </div>
          )}
        </div>
      )}

      {/* Physical Courier Shipping Form (Shown only on Plan 3) */}
      {selectedPlan === 'online_plus_physical' && shippingSection && (
        <div className="pt-2">{shippingSection}</div>
      )}
    </div>
  );

  const witnessBlock = rule.witnessOptionEnabled ? (
    <div className="space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Users className="w-4 h-4 shrink-0 mt-0.5 text-[#1e40af]" />
          <div className="min-w-0">
            <span className="text-xs sm:text-sm font-bold text-slate-900 block">
              With Witness Sign (Optional Add-On)
            </span>
            <span className="text-[11px] text-slate-500 block mt-0.5 leading-snug">
              {isSelfSign
                ? 'Include 2 witness details & attestation block in your draft document.'
                : `Include 2 witness details & digital Aadhaar attestation (+₹${OPTIONAL_WITNESS_SIGN_FEE}).`}
            </span>
          </div>
        </div>

        {!isSelfSign && (
          <span className="text-xs sm:text-sm font-black text-[#1e40af] shrink-0 tabular-nums">
            +₹{OPTIONAL_WITNESS_SIGN_FEE}
          </span>
        )}
      </div>

      {/* Unified Royal Blue Option Cards for No / Yes */}
      <div className="grid grid-cols-2 gap-3">
        <label
          className={optionCardClass(!withWitnessSign, 'p-3.5 justify-between', false, 'royalBlue')}
        >
          <span className="flex items-center gap-2.5">
            <input
              type="radio"
              name="withWitnessSignChoice"
              checked={!withWitnessSign}
              onChange={() => onToggleWitnessSign(false)}
              className="sr-only"
            />
            <CircleIndicator checked={!withWitnessSign} accent="royalBlue" />
            <span className="text-xs sm:text-sm font-bold text-slate-900">No</span>
          </span>
        </label>

        <label
          className={optionCardClass(withWitnessSign, 'p-3.5 justify-between', false, 'royalBlue')}
        >
          <span className="flex items-center gap-2.5">
            <input
              type="radio"
              name="withWitnessSignChoice"
              checked={withWitnessSign}
              onChange={() => onToggleWitnessSign(true)}
              className="sr-only"
            />
            <CircleIndicator checked={withWitnessSign} accent="royalBlue" />
            <span className="text-xs sm:text-sm font-bold text-slate-900">Yes</span>
          </span>
          {!isSelfSign && (
            <span className="text-[11px] font-extrabold text-[#1e40af] tabular-nums">
              +₹{OPTIONAL_WITNESS_SIGN_FEE}
            </span>
          )}
        </label>
      </div>

      {withWitnessSign && witnessSection && (
        <div className="space-y-3 pt-2 animate-fadeIn">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
            Witness Details (2 Witnesses)
          </span>
          {witnessSection}
        </div>
      )}
    </div>
  ) : null;

  if (standaloneCards) {
    return (
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 sm:p-6">
          {planBlock}
        </div>
        {witnessBlock && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 sm:p-6">
            {witnessBlock}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {planBlock}
      {witnessBlock && (
        <>
          <div className={CHECKOUT_PAGE_SPLIT_CLASS} aria-hidden="true" />
          {witnessBlock}
        </>
      )}
      <div className={CHECKOUT_PAGE_SPLIT_CLASS} aria-hidden="true" />
    </div>
  );
};

interface CheckoutBillBreakdownProps {
  pricing: ComputedCheckoutPricing;
  stateName: string;
  luckyDiscountPercent?: LuckyDiscountPercent | null;
  onWinLuckyDiscount?: (percent: LuckyDiscountPercent) => void;
}

export const CheckoutBillBreakdown: React.FC<CheckoutBillBreakdownProps> = ({
  pricing,
  stateName,
  luckyDiscountPercent: controlledLuckyPercent,
  onWinLuckyDiscount
}) => {
  const [internalLuckyPercent, setInternalLuckyPercent] = useState<LuckyDiscountPercent | null>(null);
  const [isLuckModalOpen, setIsLuckModalOpen] = useState(false);

  const activeLuckyPercent =
    controlledLuckyPercent !== undefined ? controlledLuckyPercent : internalLuckyPercent;

  // Compute local overlay if parent didn't pass reactive pricing from luckyDiscountPercent
  const shouldApplyInternalLucky =
    controlledLuckyPercent === undefined &&
    internalLuckyPercent !== null &&
    pricing.luckyDiscountPercent === 0;

  const computedLuckyBonus = shouldApplyInternalLucky
    ? Math.max(1, Math.round(pricing.baseMargin * ((internalLuckyPercent || 0) / 100)))
    : pricing.luckyDiscountAmount;

  const effectiveTotalPayable = shouldApplyInternalLucky
    ? Math.max(pricing.stampValue, pricing.totalPayable - computedLuckyBonus)
    : pricing.totalPayable;

  const effectiveDiscountPercent = shouldApplyInternalLucky
    ? Math.round(((pricing.mrpTotal - effectiveTotalPayable) / pricing.mrpTotal) * 100)
    : pricing.discountPercent;

  const displayedLuckyPercent = shouldApplyInternalLucky
    ? internalLuckyPercent || 0
    : pricing.luckyDiscountPercent;

  const cleanState = stateName.replace(/[🔵⭐]/g, '').trim() || stateName;

  const handleLuckyWin = (pct: LuckyDiscountPercent) => {
    setInternalLuckyPercent(pct);
    onWinLuckyDiscount?.(pct);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="bg-slate-50/90 border-b border-slate-200 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Bill Breakdown &amp; Disbursements
            </span>
            <div className="flex flex-wrap items-baseline gap-2 mt-1 tabular-nums">
              <span className="text-base sm:text-lg font-extrabold text-slate-900">
                After delivery you will pay:
              </span>
              <span className="text-sm font-semibold text-slate-400 line-through">
                ₹{pricing.mrpTotal}
              </span>
              <span className="text-xl sm:text-2xl font-black text-[#15803d]">
                ₹{effectiveTotalPayable}
              </span>
            </div>
          </div>
          <div className="text-left sm:text-right flex flex-row sm:flex-col items-center sm:items-end gap-2 sm:gap-1">
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#dcfce7] border border-[#bbf7d0] text-[#15803d] text-[11px] font-extrabold">
              Flat {effectiveDiscountPercent}% OFF
            </span>
            <span className="text-xs font-bold text-[#1e40af]">Zero Upfront Payment</span>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-2 text-xs text-slate-600 tabular-nums">
          <div className="flex justify-between">
            <span>Net Drafting &amp; Service Fee:</span>
            <span className="font-semibold text-slate-900">
              <span className="text-slate-400 line-through mr-1.5 font-normal">
                ₹{pricing.listedServiceFee}
              </span>
              ₹{pricing.netServiceFee}
            </span>
          </div>

          <div className="flex justify-between">
            <span>Platform Gateway &amp; E-Stamp Execution Fee:</span>
            <span className="font-semibold text-slate-900">₹{pricing.executionHandlingFee}</span>
          </div>

          <div className="flex justify-between">
            <span>GST (18% on Services · Stamp 0% Exempt):</span>
            <span className="font-semibold text-slate-900">₹{pricing.gstAmount}</span>
          </div>

          <div className="flex justify-between">
            <span>Stamp Paper Value ({cleanState}):</span>
            <span className="font-semibold text-slate-900">₹{pricing.stampValue}</span>
          </div>

          {pricing.eSignFee > 0 && (
            <div className="flex justify-between">
              <span>Aadhaar E-Sign Charges:</span>
              <span className="font-semibold text-slate-900">₹{pricing.eSignFee}</span>
            </div>
          )}

          {pricing.witnessFee > 0 && (
            <div className="flex justify-between">
              <span>With Witness Sign:</span>
              <span className="font-semibold text-slate-900">+₹{pricing.witnessFee}</span>
            </div>
          )}

          {pricing.courierFee > 0 && (
            <div className="flex justify-between">
              <span>Physical Home Delivery / Courier:</span>
              <span className="font-semibold text-slate-900">+₹{pricing.courierFee}</span>
            </div>
          )}

          <div className="pt-2 mt-1 border-t border-slate-200/80 flex justify-between text-slate-500">
            <span>Listed MRP Subtotal:</span>
            <span className="line-through">₹{pricing.mrpTotal}</span>
          </div>

          <div className="flex justify-between text-[#15803d] font-bold">
            <span>Flat Discount:</span>
            <span>-₹{pricing.flatDiscountAmount}</span>
          </div>

          {computedLuckyBonus > 0 && displayedLuckyPercent > 0 && (
            <div className="flex justify-between text-[#15803d] font-bold">
              <span>Lucky Bonus ({displayedLuckyPercent}% OFF on Service Fee):</span>
              <span>-₹{computedLuckyBonus}</span>
            </div>
          )}

          <div className="pt-2.5 border-t border-slate-200 flex justify-between font-bold text-sm text-slate-900">
            <span>Total Amount Due (Post-Delivery):</span>
            <span className="text-[#15803d] font-black text-base">₹{effectiveTotalPayable}</span>
          </div>
        </div>
      </div>

      {/* Try Your Luck Bar right before Checkout Submit / Proceed CTA */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              activeLuckyPercent
                ? 'bg-[#dcfce7] text-[#15803d] border border-[#bbf7d0]'
                : 'bg-[#eff6ff] text-[#1e40af] border border-blue-200'
            }`}
          >
            {activeLuckyPercent ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
          </span>
          <div className="min-w-0">
            <span className="text-xs sm:text-sm font-bold text-slate-900 block">
              {activeLuckyPercent
                ? `Unlocked ${activeLuckyPercent}% Extra OFF on Service Fee (-₹${computedLuckyBonus})`
                : 'Want an extra % discount on service fee?'}
            </span>
            <span className="text-[11px] text-slate-500 block">
              {activeLuckyPercent
                ? 'Lucky bonus discount has been applied to your total above.'
                : 'Play the 3-cup lucky shuffle for an instant extra discount.'}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={Boolean(activeLuckyPercent)}
          onClick={() => setIsLuckModalOpen(true)}
          className={`inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl font-bold text-xs shrink-0 transition-all ${
            activeLuckyPercent
              ? 'bg-[#15803d] text-white cursor-default'
              : 'bg-[#1e40af] hover:bg-[#1e3a8a] active:scale-[0.98] text-white shadow-xs cursor-pointer'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{activeLuckyPercent ? `Applied ${activeLuckyPercent}% OFF` : 'Try Your Luck'}</span>
        </button>
      </div>

      <TryYourLuckModal
        isOpen={isLuckModalOpen}
        onClose={() => setIsLuckModalOpen(false)}
        onWinDiscount={handleLuckyWin}
      />
    </div>
  );
};
