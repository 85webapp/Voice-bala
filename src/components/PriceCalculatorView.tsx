import React, { useMemo, useState } from 'react';
import { ArrowRight, Calculator, FileText, IndianRupee, Sparkles } from 'lucide-react';
import { LegalDocument } from '../types';
import { INITIAL_FRONT_DOCUMENTS } from '../data/documentsData';
import {
  CheckoutPlanId,
  calculateDocumentPricing,
  getDocumentPricingRule
} from '../data/pricingConfig';
import { WhiteSelect } from './WhiteSelect';
import { CheckoutBillBreakdown, CheckoutPlansSection } from './CheckoutPlansSection';
import { LuckyDiscountPercent } from './TryYourLuckModal';

interface PriceCalculatorViewProps {
  onSelectDocument: (doc: LegalDocument) => void;
}

const STAMP_QUICK_AMOUNTS = [10, 20, 50, 100, 200, 500, 1000];

export const PriceCalculatorView: React.FC<PriceCalculatorViewProps> = ({
  onSelectDocument
}) => {
  const [selectedDocId, setSelectedDocId] = useState<string>(
    INITIAL_FRONT_DOCUMENTS[0]?.id || 'used-electronics-gadget-sales-purchase'
  );
  const [customStampInput, setCustomStampInput] = useState<string>('');
  const [selectedPlan, setSelectedPlan] = useState<CheckoutPlanId>('online_esign');
  const [withWitnessSign, setWithWitnessSign] = useState<boolean>(false);
  const [luckyDiscountPercent, setLuckyDiscountPercent] = useState<LuckyDiscountPercent | null>(null);

  const selectedDoc = useMemo(
    () =>
      INITIAL_FRONT_DOCUMENTS.find((d) => d.id === selectedDocId) ||
      INITIAL_FRONT_DOCUMENTS[0],
    [selectedDocId]
  );

  const docRule = useMemo(
    () => getDocumentPricingRule(selectedDoc?.title || selectedDocId),
    [selectedDoc, selectedDocId]
  );

  const parsedCustomStamp = useMemo(() => {
    const clean = Number(customStampInput.trim());
    if (!Number.isFinite(clean) || clean < 10) return null;
    return Math.min(100000, Math.round(clean));
  }, [customStampInput]);

  const effectiveStampValue = parsedCustomStamp ?? docRule.stampValue;

  const pricing = useMemo(
    () =>
      calculateDocumentPricing({
        docTitleOrId: selectedDoc?.title || selectedDocId,
        planId: selectedPlan,
        stampOverride: parsedCustomStamp,
        withWitnessSign,
        luckyDiscountPercent
      }),
    [selectedDoc, selectedDocId, selectedPlan, parsedCustomStamp, withWitnessSign, luckyDiscountPercent]
  );

  const documentOptions = useMemo(
    () =>
      INITIAL_FRONT_DOCUMENTS.map((doc) => ({
        value: doc.id,
        label: doc.title,
        group: doc.category
      })),
    []
  );

  const handleSelectDoc = (nextDocId: string) => {
    setSelectedDocId(nextDocId);
    setCustomStampInput('');
    setWithWitnessSign(false);
  };

  return (
    <div className="space-y-5 mb-8 animate-fadeIn">
      {/* Configuration Card: Document + Stamp Duty */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#eff6ff] border border-blue-200 text-[#1e40af] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-black text-black">
                Configure Document &amp; Stamp Paper
              </h3>
              <p className="text-[11px] text-slate-500">
                Select any document and stamp denomination to calculate exact post-delivery charges.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#15803d] bg-[#dcfce7] border border-[#bbf7d0] px-2.5 py-1 rounded-lg shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-[#15803d]" />
            Flat {pricing.discountPercent}% OFF Applied
          </span>
        </div>

        {/* 1. Document Selector */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1.5">
            Select Document Type <span className="text-red-500">*</span>
          </label>
          <WhiteSelect
            value={selectedDocId}
            onChange={handleSelectDoc}
            options={documentOptions}
            aria-label="Select Document Type for Price Calculation"
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              Category: <strong className="text-slate-700">{selectedDoc?.category}</strong>
            </span>
            <span>
              Recommended Stamp:{' '}
              <strong className="text-[#1e40af] tabular-nums">₹{docRule.stampValue}</strong>
            </span>
          </div>
        </div>

        {/* 2. Stamp Paper Denomination (Quick Presets + Custom Input) */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-slate-800 block">
                Stamp Paper Value
              </span>
              <span className="text-[11px] text-slate-500 block">
                Choose a preset or enter custom stamp duty (₹10 to ₹1,00,000)
              </span>
            </div>
            <span className="text-xl font-black text-[#1e40af] tabular-nums shrink-0">
              ₹{effectiveStampValue}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {STAMP_QUICK_AMOUNTS.map((amount) => {
              const isSelected = effectiveStampValue === amount;
              return (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setCustomStampInput(amount === docRule.stampValue ? '' : String(amount))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer tabular-nums ${
                    isSelected
                      ? 'bg-[#1e40af] text-white border-[#1e40af] shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-[#1e40af] hover:text-[#1e40af]'
                  }`}
                >
                  ₹{amount}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5 items-center">
            <div className="relative">
              <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="number"
                inputMode="numeric"
                min={10}
                max={100000}
                step={10}
                value={customStampInput}
                onChange={(e) => setCustomStampInput(e.target.value)}
                placeholder="Enter custom stamp value (e.g. ₹1414)"
                aria-label="Custom Stamp Paper Amount"
                className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1e40af] tabular-nums"
              />
            </div>

            {customStampInput && (
              <button
                type="button"
                onClick={() => setCustomStampInput('')}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer transition-colors shrink-0"
              >
                Reset to ₹{docRule.stampValue}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Plans + Witness Sign Toggle */}
      <CheckoutPlansSection
        pricing={pricing}
        selectedPlan={selectedPlan}
        onSelectPlan={setSelectedPlan}
        withWitnessSign={withWitnessSign}
        onToggleWitnessSign={setWithWitnessSign}
        standaloneCards={true}
      />

      {/* Exact Bill Breakdown + Try Your Luck + Proceed CTA */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 sm:p-6 space-y-4">
        <CheckoutBillBreakdown
          pricing={pricing}
          stateName="All India E-Stamp"
          luckyDiscountPercent={luckyDiscountPercent}
          onWinLuckyDiscount={setLuckyDiscountPercent}
        />

        {selectedDoc && (
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <FileText className="w-4 h-4 text-[#1e40af] shrink-0" />
              <span>
                Ready to draft <strong className="text-slate-900">{selectedDoc.title}</strong>?
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSelectDocument(selectedDoc)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#15803d] hover:bg-[#166534] active:bg-[#14532d] text-white font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer shrink-0"
            >
              <span>Proceed with Form</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
