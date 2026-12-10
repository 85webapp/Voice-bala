import React from 'react';
import { FileText, ShieldCheck, Truck, Users } from 'lucide-react';
import {
  CheckoutPlanId,
  ComputedCheckoutPricing,
  OPTIONAL_WITNESS_SIGN_FEE,
  PHYSICAL_COURIER_CHARGE
} from '../data/pricingConfig';
import { CircleIndicator, optionCardClass } from './OptionControl';

interface CheckoutPlansSectionProps {
  pricing: ComputedCheckoutPricing;
  selectedPlan: CheckoutPlanId;
  onSelectPlan: (plan: CheckoutPlanId) => void;
  withWitnessSign: boolean;
  onToggleWitnessSign: (enabled: boolean) => void;
  witnessSection?: React.ReactNode;
  shippingSection?: React.ReactNode;
}

export const CheckoutPlansSection: React.FC<CheckoutPlansSectionProps> = ({
  pricing,
  selectedPlan,
  onSelectPlan,
  withWitnessSign,
  onToggleWitnessSign,
  witnessSection,
  shippingSection
}) => {
  const { planTotals, rule } = pricing;

  const plans: Array<{
    id: CheckoutPlanId;
    title: string;
    subtitle: string;
    points: string[];
    price: number;
    badge?: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'self_sign',
      title: 'Draft + Stamp Only (Self-Sign)',
      subtitle: 'Ready Document + E-Stamp Paper (PDF)',
      points: ['Download PDF & print yourself', 'Sign manually at your convenience'],
      price: planTotals.self_sign,
      icon: (
        <FileText
          className={`w-5 h-5 ${selectedPlan === 'self_sign' ? 'text-blue-600' : 'text-slate-400'}`}
        />
      )
    },
    {
      id: 'online_esign',
      title: '100% Online (With Digital E-Sign)',
      subtitle: 'Ready Document + E-Stamp + Aadhaar E-Sign',
      points: ['Complete Aadhaar OTP E-Sign online', 'Zero printing · Ready in 1-2 hours'],
      price: planTotals.online_esign,
      badge: 'Most Popular',
      icon: (
        <ShieldCheck
          className={`w-5 h-5 ${selectedPlan === 'online_esign' ? 'text-blue-600' : 'text-slate-400'}`}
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
      price: planTotals.online_plus_physical,
      icon: (
        <Truck
          className={`w-5 h-5 ${
            selectedPlan === 'online_plus_physical' ? 'text-blue-600' : 'text-slate-400'
          }`}
        />
      )
    }
  ];

  return (
    <div className="pt-4 border-t border-slate-200 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
          Select Your Delivery &amp; Execution Plan <span className="text-red-500 font-bold">*</span>
        </span>
      </div>

      {/* 3 Simple Plan Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
              className={`relative p-4 rounded-xl border cursor-pointer transition-colors flex flex-col justify-between ${
                isSelected
                  ? 'bg-blue-50/75 border-blue-400'
                  : 'bg-white border-slate-200 hover:bg-slate-50/70'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    {plan.icon}
                    {plan.badge && (
                      <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-bold">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <CircleIndicator checked={isSelected} />
                </div>

                <h4 className="text-xs sm:text-sm font-bold text-black leading-snug">
                  {plan.title}
                </h4>
                <span className="text-[11px] text-slate-600 block mt-1 leading-snug">
                  {plan.subtitle}
                </span>

                <ul className="mt-2 space-y-0.5 text-[11px] text-slate-500 leading-snug">
                  {plan.points.map((pt) => (
                    <li key={pt}>• {pt}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-200/80 flex items-baseline justify-between">
                <span className="text-[11px] font-semibold text-slate-500">Total Payable</span>
                <span className="text-base font-black text-blue-600 tabular-nums">
                  ₹{plan.price}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Optional With Witness Sign (+₹49) Toggle */}
      {rule.witnessOptionEnabled && (
        <div className="space-y-3">
          <label
            className={optionCardClass(
              withWitnessSign,
              'p-3.5 justify-between items-center gap-3'
            )}
          >
            <input
              type="checkbox"
              checked={withWitnessSign}
              onChange={(e) => onToggleWitnessSign(e.target.checked)}
              className="sr-only"
            />
            <div className="flex items-center gap-3 min-w-0">
              <CircleIndicator checked={withWitnessSign} />
              <Users
                className={`w-4 h-4 shrink-0 ${withWitnessSign ? 'text-blue-600' : 'text-slate-400'}`}
              />
              <div className="min-w-0">
                <span className="text-xs sm:text-sm font-bold text-black block">
                  With Witness Sign (Optional Add-On)
                </span>
                <span className="text-[11px] font-normal text-slate-500 block">
                  Include 2 witness details &amp; attestation block in your document. Leave unchecked to skip.
                </span>
              </div>
            </div>

            <span className="text-xs sm:text-sm font-black text-blue-600 shrink-0 tabular-nums">
              +₹{OPTIONAL_WITNESS_SIGN_FEE}
            </span>
          </label>

          {withWitnessSign && witnessSection && (
            <div className="space-y-3 pt-1 animate-fadeIn">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                Witness Details (2 Witnesses)
              </span>
              {witnessSection}
            </div>
          )}
        </div>
      )}

      {/* Physical Courier Shipping Form (Shown only on Plan 3) */}
      {selectedPlan === 'online_plus_physical' && shippingSection}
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
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-3 border-b border-slate-200">
        <div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
            Bill Breakdown &amp; Disbursements
          </span>
          <div className="text-xl sm:text-2xl font-black text-black mt-0.5 tabular-nums">
            After delivery you will pay:{' '}
            <span className="text-blue-600">₹{pricing.totalPayable}</span>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <span className="text-xs font-bold text-emerald-700">Zero Upfront Payment</span>
        </div>
      </div>

      <div className="space-y-1.5 text-xs text-slate-600 tabular-nums">
        <div className="flex justify-between">
          <span>Drafting &amp; Service Fee:</span>
          <span className="font-semibold text-slate-900">₹{pricing.baseMargin}</span>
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
          <div className="flex justify-between text-blue-700 font-semibold">
            <span>With Witness Sign:</span>
            <span>+₹{pricing.witnessFee}</span>
          </div>
        )}

        {pricing.courierFee > 0 && (
          <div className="flex justify-between text-blue-700 font-semibold">
            <span>Physical Home Delivery / Courier:</span>
            <span>+₹{pricing.courierFee}</span>
          </div>
        )}

        <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm text-black">
          <span>Total Amount Due (Post-Delivery):</span>
          <span className="text-blue-600">₹{pricing.totalPayable}</span>
        </div>
      </div>
    </div>
  );
};
