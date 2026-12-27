import React from 'react';

export type OptionAccent = 'blue' | 'green' | 'royalBlue';

interface CircleIndicatorProps {
  checked: boolean;
  className?: string;
  accent?: OptionAccent;
}

export const CircleIndicator: React.FC<CircleIndicatorProps> = ({
  checked,
  className = '',
  accent = 'blue'
}) => {
  const borderClass = checked
    ? accent === 'green'
      ? 'border-[#15803d]'
      : accent === 'royalBlue'
      ? 'border-[#1e40af]'
      : 'border-slate-400'
    : 'border-slate-300';

  const dotClass =
    accent === 'green'
      ? 'bg-[#15803d]'
      : accent === 'royalBlue'
      ? 'bg-[#1e40af]'
      : 'bg-blue-600';

  return (
    <span
      aria-hidden="true"
      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors bg-white ${borderClass} ${className}`}
    >
      {checked && <span className={`w-2 h-2 rounded-full ${dotClass}`} />}
    </span>
  );
};

export function optionCardClass(
  selected: boolean,
  extraClasses = '',
  alignTop = false,
  accent: OptionAccent = 'blue'
): string {
  const selectedClasses =
    accent === 'green'
      ? 'bg-[#f0fdf4] border-[#15803d] text-slate-900 font-semibold'
      : accent === 'royalBlue'
      ? 'bg-[#eff6ff] border-2 border-[#1e40af] text-slate-900 font-semibold'
      : 'bg-blue-50/75 border-slate-200 text-slate-900 font-semibold';

  return `flex ${alignTop ? 'items-start' : 'items-center'} gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm cursor-pointer transition-colors select-none ${
    selected
      ? selectedClasses
      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50/70'
  } ${extraClasses}`.trim();
}

export const TOPIC_DIVIDER_CLASS = 'topic-taper-divider -mx-5 px-5 sm:-mx-7 sm:px-7 mt-7 pt-7';
export const SUBQUESTION_DIVIDER_CLASS = 'border-t border-slate-200/80 pt-5 mt-5';
