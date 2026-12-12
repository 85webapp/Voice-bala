import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Lock, MapPin, Scale, Search } from 'lucide-react';
import { UP_DISTRICTS_AND_CITIES } from '../data/upDistricts';
import { TOPIC_DIVIDER_CLASS } from './OptionControl';
import { TopicHeader } from './TopicHeader';

interface UpSearchableCityInputProps {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  ariaLabel: string;
}

const UpSearchableCityInput: React.FC<UpSearchableCityInputProps> = ({
  value,
  onChange,
  placeholder,
  ariaLabel
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  const filteredDistricts = useMemo(() => {
    const q = value.toLowerCase().trim();
    if (!q) return UP_DISTRICTS_AND_CITIES;
    return UP_DISTRICTS_AND_CITIES.filter((d) => d.toLowerCase().includes(q));
  }, [value]);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
        <input
          type="text"
          value={value}
          onFocus={() => setDropdownOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setDropdownOpen(true);
          }}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-9 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1e40af]"
        />
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-label="Toggle Uttar Pradesh cities list"
          className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {dropdownOpen && (
        <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-40 max-h-52 overflow-y-auto py-1">
          {filteredDistricts.length > 0 ? (
            filteredDistricts.map((city) => {
              const isSelected = value.toLowerCase().trim() === city.toLowerCase();
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => {
                    onChange(city);
                    setDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm hover:bg-blue-50 transition-colors cursor-pointer flex items-center justify-between ${
                    isSelected ? 'font-bold text-[#1e40af] bg-blue-50/70' : 'text-slate-800'
                  }`}
                >
                  <span>{city}</span>
                  <span className="text-[10px] text-slate-400">UP</span>
                </button>
              );
            })
          ) : (
            <div className="px-3.5 py-2.5 text-xs text-slate-600">
              No list match — your custom entry &ldquo;<strong>{value}</strong>&rdquo; will be used directly.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface UpJurisdictionExecutionSectionProps {
  startingTopicNumber: number;
  courtJurisdictionCity: string;
  onCourtJurisdictionCityChange: (val: string) => void;
  placeOfExecutionCity: string;
  onPlaceOfExecutionCityChange: (val: string) => void;
}

export const UpJurisdictionExecutionSection: React.FC<UpJurisdictionExecutionSectionProps> = ({
  startingTopicNumber,
  courtJurisdictionCity,
  onCourtJurisdictionCityChange,
  placeOfExecutionCity,
  onPlaceOfExecutionCityChange
}) => {
  return (
    <>
      {/* Topic: Court Jurisdiction */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-3`}>
        <TopicHeader
          number={startingTopicNumber}
          title="Court Jurisdiction"
          question="In case of a dispute, which city/district court in Uttar Pradesh will have jurisdiction?"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              State (Locked) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select
                value="Uttar Pradesh"
                disabled
                aria-label="Court Jurisdiction State"
                className="w-full appearance-none bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 pr-8 text-xs sm:text-sm font-bold text-slate-700 cursor-not-allowed opacity-90"
              >
                <option value="Uttar Pradesh">Uttar Pradesh</option>
              </select>
              <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              City / District in Uttar Pradesh <span className="text-red-500">*</span>
            </label>
            <UpSearchableCityInput
              value={courtJurisdictionCity}
              onChange={onCourtJurisdictionCityChange}
              placeholder="Search or type UP city/district (e.g. Lucknow, Noida)"
              ariaLabel="Court Jurisdiction City or District in Uttar Pradesh"
            />
          </div>
        </div>

        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <Scale className="w-3.5 h-3.5 text-[#1e40af] shrink-0" />
          <span>Select any of Uttar Pradesh&apos;s 75 districts or type a custom city/tehsil name.</span>
        </p>
      </div>

      {/* Topic: Place of Execution */}
      <div className={`${TOPIC_DIVIDER_CLASS} space-y-3`}>
        <TopicHeader
          number={startingTopicNumber + 1}
          title="Place of Execution"
          question="In which city/district of Uttar Pradesh is this document being executed/made?"
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              State (Locked) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select
                value="Uttar Pradesh"
                disabled
                aria-label="Place of Execution State"
                className="w-full appearance-none bg-slate-100 border border-slate-300 rounded-xl px-3 py-2 pr-8 text-xs sm:text-sm font-bold text-slate-700 cursor-not-allowed opacity-90"
              >
                <option value="Uttar Pradesh">Uttar Pradesh</option>
              </select>
              <Lock className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              City / District of Execution <span className="text-red-500">*</span>
            </label>
            <UpSearchableCityInput
              value={placeOfExecutionCity}
              onChange={onPlaceOfExecutionCityChange}
              placeholder="Search or type UP execution city/district"
              ariaLabel="Place of Execution City or District in Uttar Pradesh"
            />
          </div>
        </div>

        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#1e40af] shrink-0" />
          <span>Records the exact Uttar Pradesh place of signing/execution on your legal agreement.</span>
        </p>
      </div>
    </>
  );
};
