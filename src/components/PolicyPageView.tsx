import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  MessageCircle,
  Phone,
  Scale,
  ShieldCheck
} from 'lucide-react';
import { PolicySection } from '../types';
import { POLICIES_DATA } from '../data/policiesData';
import { useBackStep } from '../utils/backNavigation';

const DeskOperationsModal = lazy(() =>
  import('./DeskOperationsModal').then((module) => ({ default: module.DeskOperationsModal }))
);

const TRIGGER_SEGMENT = 'or leases exceeding 11 months / 1 year under';

interface PolicyPageViewProps {
  policy: PolicySection;
  onBack: () => void;
}

export const PolicyPageView: React.FC<PolicyPageViewProps> = ({ policy, onBack }) => {
  const [selectedPolicy, setSelectedPolicy] = useState<PolicySection>(policy);
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(false);
  const tapCountRef = useRef(0);
  const tapResetTimerRef = useRef<number | null>(null);

  useBackStep(isWorkspaceOpen, () => {
    setIsWorkspaceOpen(false);
  });

  useEffect(() => {
    setSelectedPolicy(policy);
    tapCountRef.current = 0;
  }, [policy]);

  useEffect(() => {
    return () => {
      if (tapResetTimerRef.current !== null) {
        window.clearTimeout(tapResetTimerRef.current);
      }
    };
  }, []);

  const handleSegmentTap = () => {
    if (tapResetTimerRef.current !== null) {
      window.clearTimeout(tapResetTimerRef.current);
    }
    const nextCount = tapCountRef.current + 1;
    if (nextCount >= 7) {
      tapCountRef.current = 0;
      setIsWorkspaceOpen(true);
      return;
    }
    tapCountRef.current = nextCount;
    tapResetTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
      tapResetTimerRef.current = null;
    }, 2500);
  };

  const renderPolicyPoint = (point: string) => {
    if (selectedPolicy.id !== 'legal-registration-policy') {
      return point;
    }
    const idx = point.indexOf(TRIGGER_SEGMENT);
    if (idx === -1) {
      return point;
    }
    const before = point.slice(0, idx);
    const after = point.slice(idx + TRIGGER_SEGMENT.length);
    return (
      <>
        {before}
        <span onClick={handleSegmentTap}>{TRIGGER_SEGMENT}</span>
        {after}
      </>
    );
  };

  const legalPolicies = POLICIES_DATA.filter((p) => p.id !== 'check-steps');

  const handleSelectTab = (nextPolicy: PolicySection) => {
    setSelectedPolicy(nextPolicy);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 pb-24 animate-fadeIn font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#1e40af] hover:text-[#1e3a8a] transition-colors py-1.5 px-3 rounded-lg hover:bg-[#eff6ff] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <span className="text-xs font-semibold text-slate-500">
          Cotrix Tax &amp; Compliance Group · Binding Platform Policies
        </span>
      </div>

      {/* Interactive Policy Switcher Tabs */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-5 scrollbar-thin"
        role="tablist"
        aria-label="Platform Legal Policies"
      >
        {legalPolicies.map((item) => {
          const isActive = item.id === selectedPolicy.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectTab(item)}
              className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#1e40af] text-white border-[#1e40af] shadow-2xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#1e40af] hover:text-[#1e40af]'
              }`}
            >
              {item.title}
            </button>
          );
        })}
      </div>

      {/* Policy Page Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs mb-6 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#1e40af] uppercase tracking-wider">
          <Scale className="w-4 h-4 shrink-0" />
          <span>Cotrix Tax &amp; Compliance Group — Official Legal Policy</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
          {selectedPolicy.title}
        </h1>

        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          {selectedPolicy.summary}
        </p>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <span>Active Production Policy</span>
            <span aria-hidden="true">·</span>
            <span>IT Act Sec. 79 Intermediary &amp; Proprietor Immunity</span>
            <span aria-hidden="true">·</span>
            <span>Exclusive Jurisdiction: Uttar Pradesh, India</span>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="text-xs font-bold text-[#1e40af] hover:underline cursor-pointer print:hidden"
          >
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Prominent Statutory Verification & Caution Notice Box */}
      <div
        role="note"
        aria-label="Statutory Verification and Compliance Precaution Notice"
        className="mb-6 bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 text-xs sm:text-sm text-amber-950"
      >
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong className="font-extrabold text-amber-950 block">
            Mandatory Statutory Verification &amp; Compliance Notice
          </strong>
          <p className="text-amber-900 leading-relaxed text-xs sm:text-sm">
            Statutory rules, non-judicial stamp duty denominations, notarization and Sub-Registrar registration mandates, government/authority procedures, fees, and compliance requirements vary significantly by document type, State/Union Territory jurisdiction, transaction value, and factual circumstances. Users must independently verify exact legal, stamp duty, and procedural requirements directly with the relevant government authority or a qualified legal/compliance professional prior to execution or filing.
          </p>
        </div>
      </div>

      {/* Structured Numbered Policy Clauses */}
      <div className="space-y-4">
        {selectedPolicy.content.map((section) => (
          <section
            key={section.heading}
            className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-3.5"
          >
            <h2 className="text-base sm:text-lg font-black text-slate-900 pb-2.5 border-b border-slate-100">
              {section.heading}
            </h2>

            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
              {section.points.map((point, idx) => (
                <li key={idx} className="leading-relaxed">
                  {renderPolicyPoint(point)}
                </li>
              ))}
            </ul>

            {section.legalNote && (
              <div className="mt-3 rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-start gap-2.5 text-xs text-slate-800">
                <ShieldCheck className="w-4 h-4 text-[#1e40af] shrink-0 mt-0.5" />
                <p className="leading-relaxed font-semibold">{section.legalNote}</p>
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Pre-Order Executive Clarification & Direct Support Bar */}
      <div className="mt-8 bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <strong className="text-sm font-bold text-slate-900 block">
            Need Clarification Before Submitting Your Order?
          </strong>
          <p className="text-xs text-slate-600 leading-relaxed">
            Verify stamp denomination, pricing, delivery timelines, or format suitability with our compliance desk prior to confirmation. Once started or completed, orders are strictly non-refundable.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="tel:+919286596391"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1e40af] hover:bg-[#1e3a8a] text-white font-bold text-xs transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call Support</span>
          </a>
          <a
            href="https://wa.me/919286596391?text=Hello%20Cotrix%20Tax%20%26%20Compliance%20Group,%20I%20would%20like%20to%20verify%20policy%20or%20order%20details%20before%20proceeding."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-bold text-xs transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp Desk</span>
          </a>
        </div>
      </div>

      {/* Bottom Back Button */}
      <div className="mt-8 pt-2 flex justify-center">
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-2.5 bg-[#1e40af] hover:bg-[#1e3a8a] text-white font-bold text-sm rounded-xl transition-colors cursor-pointer shadow-xs"
        >
          Back to Home
        </button>
      </div>

      {isWorkspaceOpen && (
        <Suspense fallback={null}>
          <DeskOperationsModal onClose={() => setIsWorkspaceOpen(false)} />
        </Suspense>
      )}
    </div>
  );
};
