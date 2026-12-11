import React from 'react';
import { FileText, ShieldCheck, Truck, Users } from 'lucide-react';
import {
  CheckoutPlanId,
  ComputedCheckoutPricing,
  OPTIONAL_WITNESS_SIGN_FEE,
  PHYSICAL_COURIER_CHARGE
} from '../data/pricingConfig';
import { CircleIndicator, optionCardClass } from './OptionControl';

export const CHECKOUT_PAGE_SPLIT_CLASS =
  '-mx-5 sm:-mx-7 bg-[#f8fafc] border-y border-slate-200 h-4 my-6';

interface CheckoutPlansSectionProps {
  pricing: ComputedCheckoutPricing;
  selectedPlan: CheckoutPlanId;
  onSelectPlan: (plan: CheckoutPlanId) => void;
  withWitnessSign: boolean;
  onToggleWitnessSign: (enabled: boolean) => void;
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
  witnessSection,
  shippingSection,
  standaloneCards = false
}) => {
  const { planSummaries, rule } = pricing;
  const isSelfSign = selectedPlan === 'self_sign';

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
                      <span className="px-2 py-0.5 rounded-md bg-[#15803d] text-white text-[10px] font-bold">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <CircleIndicator checked={isSelected} accent="green" />
                </div>

                <h4 className="text-xs sm:text-sm font-bold text-black leading-snug">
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
                  <span className="text-[10px] font-bold text-[#15803d] bg-[#dcfce7] px-1.5 py-0.5 rounded">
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
          <Users
            className={`w-4 h-4 shrink-0 mt-0.5 ${
              withWitnessSign ? 'text-[#15803d]' : 'text-slate-500'
            }`}
          />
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
          <span className="text-xs sm:text-sm font-black text-[#15803d] shrink-0 tabular-nums">
            +₹{OPTIONAL_WITNESS_SIGN_FEE}
          </span>
        )}
      </div>

      {/* Clean Yes / No Option Cards */}
      <div className="grid grid-cols-2 gap-3">
        <label
          className={optionCardClass(!withWitnessSign, 'p-3.5 justify-between', false, 'green')}
        >
          <span className="flex items-center gap-2.5">
            <input
              type="radio"
              name="withWitnessSignChoice"
              checked={!withWitnessSign}
              onChange={() => onToggleWitnessSign(false)}
              className="sr-only"
            />
            <CircleIndicator checked={!withWitnessSign} accent="green" />
            <span className="text-xs sm:text-sm font-bold text-black">No</span>
          </span>
        </label>

        <label
          className={optionCardClass(withWitnessSign, 'p-3.5 justify-between', false, 'green')}
        >
          <span className="flex items-center gap-2.5">
            <input
              type="radio"
              name="withWitnessSignChoice"
              checked={withWitnessSign}
              onChange={() => onToggleWitnessSign(true)}
              className="sr-only"
            />
            <CircleIndicator checked={withWitnessSign} accent="green" />
            <span className="text-xs sm:text-sm font-bold text-black">Yes</span>
          </span>
          {!isSelfSign && (
            <span className="text-[11px] font-extrabold text-[#15803d] tabular-nums">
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
}

export const CheckoutBillBreakdown: React.FC<CheckoutBillBreakdownProps> = ({
  pricing,
  stateName
}) => {
  const cleanState = stateName.replace(/[🔵⭐]/g, '').trim() || stateName;

  return (
    <div className="bg-[#f0fdf4]/45 border border-[#bbf7d0] rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
            Bill Breakdown &amp; Disbursements
          </span>
          <div className="flex flex-wrap items-baseline gap-2 mt-1 tabular-nums">
            <span className="text-base sm:text-xl font-black text-black">
              After delivery you will pay:
            </span>
            <span className="text-sm font-semibold text-slate-400 line-through">
              ₹{pricing.mrpTotal}
            </span>
            <span className="text-xl sm:text-2xl font-black text-[#15803d]">
              ₹{pricing.totalPayable}
            </span>
          </div>
        </div>
        <div className="text-left sm:text-right flex flex-row sm:flex-col items-center sm:items-end gap-2 sm:gap-1">
          <span className="inline-block px-2 py-0.5 rounded-md bg-[#dcfce7] text-[#15803d] text-[11px] font-extrabold">
            Flat {pricing.discountPercent}% OFF
          </span>
          <span className="text-xs font-bold text-[#15803d]">Zero Upfront Payment</span>
        </div>
      </div>

      <div className="space-y-1.5 text-xs text-slate-600 tabular-nums">
        <div className="flex justify-between">
          <span>Standard Drafting &amp; Service Fee:</span>
          <span className="font-semibold text-slate-900">
            <span className="text-slate-400 line-through mr-1.5 font-normal">
              ₹{pricing.listedServiceFee}
            </span>
            ₹{pricing.baseMargin}
          </span>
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
          <div className="flex justify-between text-[#15803d] font-semibold">
            <span>With Witness Sign:</span>
            <span>+₹{pricing.witnessFee}</span>
          </div>
        )}

        {pricing.courierFee > 0 && (
          <div className="flex justify-between text-[#15803d] font-semibold">
            <span>Physical Home Delivery / Courier:</span>
            <span>+₹{pricing.courierFee}</span>
          </div>
        )}

        <div className="pt-1.5 border-t border-slate-200/70 flex justify-between text-slate-500">
          <span>Listed MRP Subtotal:</span>
          <span className="line-through">₹{pricing.mrpTotal}</span>
        </div>

        <div className="flex justify-between text-[#15803d] font-bold">
          <span>Flat Discount ({pricing.discountPercent}% OFF):</span>
          <span>-₹{pricing.flatDiscountAmount}</span>
        </div>

        <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm text-black">
          <span>Total Amount Due (Post-Delivery):</span>
          <span className="text-[#15803d] font-black text-base">₹{pricing.totalPayable}</span>
        </div>
      </div>
    </div>
  );
};
