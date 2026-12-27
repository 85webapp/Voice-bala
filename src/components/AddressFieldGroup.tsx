import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Loader2 } from 'lucide-react';
import { useExampleDetails } from '../hooks/useExampleDetails';
import { lookupPincodeAsync, lookupPincodeSync } from '../utils/pincodeLookup';
import { WhiteSelect } from './WhiteSelect';
import { OptionalWord } from './TopicHeader';

// 28 States of India (Uttar Pradesh first / default)
export const INDIAN_28_STATES = [
  'Uttar Pradesh',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttarakhand',
  'West Bengal'
];

// 8 Union Territories of India
export const INDIAN_8_UTS = [
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi (NCT)',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry'
];

export interface AddressData {
  country: string;
  state: string;
  pincode: string;
  city: string;
  areaOrSociety: string;
  landmark: string;
  flatBuilding: string;
  areaStreet: string;
  fullAddressString: string;
}

interface AddressFieldGroupProps {
  label?: string;
  variant?: 'standard' | 'property';
  defaultState?: string;
  value?: string;
  externalDetails?: AddressData | null;
  onChangeAddress: (fullAddress: string, details?: AddressData) => void;
  required?: boolean;
  highlightOptionalWord?: boolean;
  className?: string;
}

const ALL_STATES_AND_UTS = [...INDIAN_28_STATES, ...INDIAN_8_UTS];

// Cache exact 7-field breakdown keyed by `${variant}|${fullAddressString}` so
// navigating Next -> Previous always restores every individual field verbatim
// across ALL forms, even when a parent only stores the composite string.
const addressDetailsCache = new Map<string, AddressData>();

function hasAnyAddressValue(d?: Partial<AddressData> | null): boolean {
  if (!d) return false;
  return Boolean(
    d.pincode?.trim() ||
      d.city?.trim() ||
      d.areaOrSociety?.trim() ||
      d.landmark?.trim() ||
      d.flatBuilding?.trim() ||
      d.areaStreet?.trim()
  );
}

function parseCompositeAddress(
  raw: string,
  variant: 'standard' | 'property',
  fallbackState: string
): AddressData {
  const empty: AddressData = {
    country: 'India',
    state: fallbackState || 'Uttar Pradesh',
    pincode: '',
    city: '',
    areaOrSociety: '',
    landmark: '',
    flatBuilding: '',
    areaStreet: '',
    fullAddressString: raw || ''
  };
  const trimmed = (raw || '').trim();
  if (!trimmed) return empty;

  // Check exact cache first
  const cached = addressDetailsCache.get(`${variant}|${trimmed}`);
  if (cached && hasAnyAddressValue(cached)) {
    return { ...cached };
  }

  // Fallback parser matching our exact output format:
  // property: [flatBuilding, streetRoad, areaOrSociety, city, state, PIN: XXXXXX]
  // standard: [flatBuilding, streetRoad, areaOrSociety, Near landmark, city, state, PIN: XXXXXX]
  const segments = trimmed.split(/\s*,\s*/).filter(Boolean);
  if (segments.length <= 1) {
    return { ...empty, flatBuilding: trimmed };
  }

  let pincode = '';
  let state = fallbackState || 'Uttar Pradesh';
  let city = '';
  let landmark = '';

  const tail = [...segments];

  // Trailing PIN
  const pinMatch = tail[tail.length - 1]?.match(/^PIN:\s*(\d{1,6})$/i);
  if (pinMatch) {
    pincode = pinMatch[1];
    tail.pop();
  }

  // Trailing State / UT
  if (tail.length > 0) {
    const candidateState = tail[tail.length - 1];
    const matchedState = ALL_STATES_AND_UTS.find(
      (s) => s.toLowerCase() === candidateState.toLowerCase()
    );
    if (matchedState) {
      state = matchedState;
      tail.pop();
    }
  }

  // Trailing City
  if (tail.length > 0 && (pincode || ALL_STATES_AND_UTS.some((s) => s.toLowerCase() === state.toLowerCase()))) {
    city = tail.pop() || '';
  }

  // Landmark for standard variant (`Near ...`)
  if (variant === 'standard' && tail.length > 0) {
    const lastPart = tail[tail.length - 1];
    if (/^Near\s+/i.test(lastPart)) {
      landmark = lastPart.replace(/^Near\s+/i, '').trim();
      tail.pop();
    }
  }

  let flatBuilding = '';
  let areaStreet = '';
  let areaOrSociety = '';

  if (tail.length >= 3) {
    areaOrSociety = tail.pop() || '';
    areaStreet = tail.pop() || '';
    flatBuilding = tail.join(', ');
  } else if (tail.length === 2) {
    flatBuilding = tail[0];
    areaStreet = tail[1];
  } else if (tail.length === 1) {
    flatBuilding = tail[0];
  }

  return {
    country: 'India',
    state,
    pincode,
    city,
    areaOrSociety,
    landmark,
    flatBuilding,
    areaStreet,
    fullAddressString: trimmed
  };
}

function resolveInitialAddress(
  value: string,
  externalDetails: AddressData | null | undefined,
  variant: 'standard' | 'property',
  defaultState: string
): AddressData {
  if (externalDetails && hasAnyAddressValue(externalDetails)) {
    return {
      country: externalDetails.country || 'India',
      state: externalDetails.state || defaultState || 'Uttar Pradesh',
      pincode: externalDetails.pincode || '',
      city: externalDetails.city || '',
      areaOrSociety: externalDetails.areaOrSociety || '',
      landmark: externalDetails.landmark || '',
      flatBuilding: externalDetails.flatBuilding || '',
      areaStreet: externalDetails.areaStreet || '',
      fullAddressString: externalDetails.fullAddressString || value || ''
    };
  }
  return parseCompositeAddress(value, variant, defaultState);
}

function isSameFields(
  a: {
    state: string;
    pincode: string;
    city: string;
    areaOrSociety: string;
    landmark: string;
    flatBuilding: string;
    areaStreet: string;
  },
  b: {
    state: string;
    pincode: string;
    city: string;
    areaOrSociety: string;
    landmark: string;
    flatBuilding: string;
    areaStreet: string;
  }
): boolean {
  return (
    a.state === b.state &&
    a.pincode === b.pincode &&
    a.city === b.city &&
    a.areaOrSociety === b.areaOrSociety &&
    a.landmark === b.landmark &&
    a.flatBuilding === b.flatBuilding &&
    a.areaStreet === b.areaStreet
  );
}

export const AddressFieldGroup: React.FC<AddressFieldGroupProps> = ({
  label = 'Complete Address',
  variant = 'standard',
  defaultState = 'Uttar Pradesh',
  value = '',
  externalDetails = null,
  onChangeAddress,
  required = true,
  highlightOptionalWord = false,
  className = ''
}) => {
  const { getPlaceholder } = useExampleDetails();
  const initialDataRef = useRef<AddressData | null>(null);
  if (initialDataRef.current === null) {
    initialDataRef.current = resolveInitialAddress(value, externalDetails, variant, defaultState);
  }

  const [state, setState] = useState<string>(initialDataRef.current.state || defaultState || 'Uttar Pradesh');
  const [pincode, setPincode] = useState<string>(initialDataRef.current.pincode);
  const [city, setCity] = useState<string>(initialDataRef.current.city);
  const [areaOrSociety, setAreaOrSociety] = useState<string>(initialDataRef.current.areaOrSociety);
  const [landmark, setLandmark] = useState<string>(initialDataRef.current.landmark);
  const [flatBuilding, setFlatBuilding] = useState<string>(initialDataRef.current.flatBuilding);
  const [streetRoad, setStreetRoad] = useState<string>(initialDataRef.current.areaStreet);
  const [isLookingUpPin, setIsLookingUpPin] = useState<boolean>(false);

  const onChangeRef = useRef(onChangeAddress);
  onChangeRef.current = onChangeAddress;
  const latestPinRef = useRef<string>(initialDataRef.current.pincode);
  const lastEmittedRef = useRef<string>(initialDataRef.current.fullAddressString || value || '');
  const hasMountedEmitRef = useRef<boolean>(false);

  // Keep local state synced when externalDetails explicitly changes (e.g. "Same residential address")
  useEffect(() => {
    if (!externalDetails) return;
    const next = {
      state: externalDetails.state || defaultState || 'Uttar Pradesh',
      pincode: externalDetails.pincode || '',
      city: externalDetails.city || '',
      areaOrSociety: externalDetails.areaOrSociety || '',
      landmark: externalDetails.landmark || '',
      flatBuilding: externalDetails.flatBuilding || '',
      areaStreet: externalDetails.areaStreet || ''
    };
    const current = {
      state,
      pincode,
      city,
      areaOrSociety,
      landmark,
      flatBuilding,
      areaStreet: streetRoad
    };
    if (isSameFields(current, next)) return;
    // Ignore empty externalDetails reset when we already hydrated a real composite value
    if (!hasAnyAddressValue(next) && hasAnyAddressValue(current)) return;
    setState(next.state);
    setPincode(next.pincode);
    setCity(next.city);
    setAreaOrSociety(next.areaOrSociety);
    setLandmark(next.landmark);
    setFlatBuilding(next.flatBuilding);
    setStreetRoad(next.areaStreet);
  }, [externalDetails, defaultState]); // eslint-disable-line react-hooks/exhaustive-deps

  // If parent populates `value` asynchronously after mount (and differs from what we last emitted), hydrate it safely
  useEffect(() => {
    const trimmed = (value || '').trim();
    if (!trimmed) return;
    if (trimmed === lastEmittedRef.current.trim()) return;
    const hasLocal =
      pincode.trim().length > 0 ||
      city.trim().length > 0 ||
      areaOrSociety.trim().length > 0 ||
      landmark.trim().length > 0 ||
      flatBuilding.trim().length > 0 ||
      streetRoad.trim().length > 0;
    if (hasLocal) return;

    const parsed = parseCompositeAddress(trimmed, variant, defaultState);
    setState(parsed.state || defaultState || 'Uttar Pradesh');
    setPincode(parsed.pincode);
    setCity(parsed.city);
    setAreaOrSociety(parsed.areaOrSociety);
    setLandmark(parsed.landmark);
    setFlatBuilding(parsed.flatBuilding);
    setStreetRoad(parsed.areaStreet);
    lastEmittedRef.current = trimmed;
  }, [value, variant, defaultState, pincode, city, areaOrSociety, landmark, flatBuilding, streetRoad]);

  const handlePincodeChange = async (rawPin: string) => {
    const cleanPin = rawPin.replace(/\D/g, '').slice(0, 6);
    setPincode(cleanPin);
    latestPinRef.current = cleanPin;

    if (cleanPin.length === 6) {
      // 1. Instant synchronous lookup
      const syncResult = lookupPincodeSync(cleanPin);
      if (syncResult) {
        if (syncResult.state) setState(syncResult.state);
        if (syncResult.city) setCity(syncResult.city);
      }

      // 2. Live API lookup for exact city/district & state
      setIsLookingUpPin(true);
      try {
        const asyncResult = await lookupPincodeAsync(cleanPin);
        if (latestPinRef.current === cleanPin && asyncResult) {
          if (asyncResult.state) setState(asyncResult.state);
          if (asyncResult.city) setCity(asyncResult.city);
        }
      } finally {
        if (latestPinRef.current === cleanPin) {
          setIsLookingUpPin(false);
        }
      }
    } else {
      setIsLookingUpPin(false);
    }
  };

  // Emit combined formatted address whenever user-entered components update
  useEffect(() => {
    const hasMeaningfulInput =
      pincode.trim().length > 0 ||
      city.trim().length > 0 ||
      areaOrSociety.trim().length > 0 ||
      landmark.trim().length > 0 ||
      flatBuilding.trim().length > 0 ||
      streetRoad.trim().length > 0;

    if (!hasMountedEmitRef.current) {
      hasMountedEmitRef.current = true;
      // Avoid overwriting parent state with empty values on mount if parent already has data
      if (!hasMeaningfulInput) return;
    }

    if (!hasMeaningfulInput) {
      lastEmittedRef.current = '';
      onChangeRef.current('', {
        country: 'India',
        state,
        pincode: '',
        city: '',
        areaOrSociety: '',
        landmark: '',
        flatBuilding: '',
        areaStreet: '',
        fullAddressString: ''
      });
      return;
    }

    const parts =
      variant === 'property'
        ? [
            flatBuilding.trim(),
            streetRoad.trim(),
            areaOrSociety.trim(),
            city.trim(),
            state.trim(),
            pincode.trim() ? `PIN: ${pincode.trim()}` : ''
          ]
        : [
            flatBuilding.trim(),
            streetRoad.trim(),
            areaOrSociety.trim(),
            landmark.trim() ? `Near ${landmark.trim()}` : '',
            city.trim(),
            state.trim(),
            pincode.trim() ? `PIN: ${pincode.trim()}` : ''
          ];

    const fullStr = parts.filter(Boolean).join(', ');
    const payload: AddressData = {
      country: 'India',
      state,
      pincode,
      city,
      areaOrSociety,
      landmark,
      flatBuilding,
      areaStreet: streetRoad,
      fullAddressString: fullStr
    };

    // Save exact 7 fields in session cache for perfect restoration across remounts
    addressDetailsCache.set(`${variant}|${fullStr}`, { ...payload });
    lastEmittedRef.current = fullStr;
    onChangeRef.current(fullStr, payload);
  }, [variant, state, pincode, city, areaOrSociety, landmark, flatBuilding, streetRoad]);

  return (
    <div className={`space-y-3 p-4 bg-slate-50/80 border border-slate-200/90 rounded-2xl ${className}`}>
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2">
        <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
        <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
          {label} {required && <span className="text-red-500 font-bold">*</span>}
        </span>
      </div>

      {/* 1. State (Default: Uttar Pradesh, customizable) & 2. PIN Code (Auto-fills State & City) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            State / Union Territory {required && <span className="text-red-500">*</span>}
          </label>
          <WhiteSelect
            variant="compact"
            value={state}
            onChange={(val) => setState(val)}
            options={[
              ...INDIAN_28_STATES.map((s) => ({
                value: s,
                label: s,
                group: '28 Indian States'
              })),
              ...INDIAN_8_UTS.map((ut) => ({
                value: ut,
                label: ut,
                group: '8 Union Territories'
              }))
            ]}
            aria-label="State or Union Territory"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            PIN Code {required && <span className="text-red-500">*</span>}
          </label>
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              required={required}
              value={pincode}
              onChange={(e) => handlePincodeChange(e.target.value)}
              placeholder={getPlaceholder('6-Digit PIN Code')}
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {isLookingUpPin && (
              <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
            )}
          </div>
        </div>
      </div>

      {/* 3. City & 4. Area (standard) or Society Name / Locality (property) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            City {required && <span className="text-red-500">*</span>}
          </label>
          <input
            type="text"
            required={required}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder={getPlaceholder('City / District')}
            className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            {variant === 'property' ? 'Society Name / Locality' : 'Area'}{' '}
            {required && <span className="text-red-500">*</span>}
          </label>
          <input
            type="text"
            required={required}
            value={areaOrSociety}
            onChange={(e) => setAreaOrSociety(e.target.value)}
            placeholder={getPlaceholder(
              variant === 'property'
                ? 'e.g. Gaur City / Sector 62 / Gomti Nagar'
                : 'e.g. Sector / Colony / Mohalla / Village'
            )}
            className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* 5. Landmark (only for standard address) */}
      {variant === 'standard' && (
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Landmark <OptionalWord highlight={highlightOptionalWord} />
          </label>
          <input
            type="text"
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            placeholder={getPlaceholder('e.g. Near Metro Station / City Park')}
            className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      )}

      {/* 6. House No. / Flat No. / Building Name & 7. Street / Road Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            {variant === 'property'
              ? 'House No. / Flat No. / Building No.'
              : 'House No. / Flat No. / Building Name'}{' '}
            {required && <span className="text-red-500">*</span>}
          </label>
          <input
            type="text"
            required={required}
            value={flatBuilding}
            onChange={(e) => setFlatBuilding(e.target.value)}
            placeholder={getPlaceholder('e.g. Flat 304, Tower B')}
            className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            Street / Road Name {required && <span className="text-red-500">*</span>}
          </label>
          <input
            type="text"
            required={required}
            value={streetRoad}
            onChange={(e) => setStreetRoad(e.target.value)}
            placeholder={getPlaceholder('e.g. MG Road / Main Link Road')}
            className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>
    </div>
  );
};
