import React, { useState, useMemo } from 'react';
import { X, Plus, Camera, Search, Check } from 'lucide-react';
import { UserGender, UserProfile } from '../types';
import { STATE_CITIES_MAP, INDIAN_STATES_LIST } from '../data/indianCities';
import { WhiteSelect } from './WhiteSelect';
import { InAppMediaUploadButton } from './InAppMediaUpload';

interface ProfileModalProps {
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => void;
  onClose: () => void;
}

function extractSevenDigits(raw?: string): string {
  if (!raw) return '';
  const clean = raw.replace(/\.ctc$/i, '').replace(/\D/g, '');
  return clean.length === 7 ? clean : '';
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  onSaveProfile,
  onClose
}) => {
  const [formData, setFormData] = useState<UserProfile>({
    ...profile,
    name: profile.name || '',
    state: profile.state || '',
    city: profile.city || '',
    gstin: profile.gstin || ''
  });
  const [sevenDigits, setSevenDigits] = useState<string>(() =>
    extractSevenDigits(profile.ctcId || profile.phone)
  );
  const [citySearch, setCitySearch] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Available cities dependent on selected state
  const availableCities = useMemo(() => {
    const stateCities = STATE_CITIES_MAP[formData.state] || [
      'Central City',
      'Civil Lines',
      'Main Market',
      'Industrial Area',
      'Metro Center'
    ];
    if (!citySearch.trim()) {
      return stateCities;
    }
    const q = citySearch.toLowerCase().trim();
    return stateCities.filter((c) => c.toLowerCase().includes(q));
  }, [formData.state, citySearch]);

  const handleStateChange = (newState: string) => {
    const newCities = STATE_CITIES_MAP[newState] || [];
    setFormData((prev) => ({
      ...prev,
      state: newState,
      city: newCities.length > 0 ? newCities[0] : ''
    }));
    setCitySearch('');
  };

  const handleLogoFile = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({
        ...prev,
        avatarUrl: reader.result as string
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!formData.name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    const cleanDigits = sevenDigits.replace(/\D/g, '').slice(0, 7);
    if (cleanDigits.length !== 7) {
      setErrorMsg('Please enter your 7 numbers.');
      return;
    }
    const fullCtcId = `${cleanDigits}.ctc`;
    const updatedProfile: UserProfile = {
      ...formData,
      name: formData.name.trim(),
      ctcId: fullCtcId,
      phone: fullCtcId,
      email: '',
      gender: formData.gender || 'male'
    };
    try {
      const savedUsers = localStorage.getItem('ctc_registered_users');
      const users = savedUsers ? JSON.parse(savedUsers) : {};
      if (users[fullCtcId]) {
        users[fullCtcId] = {
          ...users[fullCtcId],
          name: updatedProfile.name,
          ctcId: fullCtcId,
          phone: fullCtcId,
          gender: updatedProfile.gender
        };
        localStorage.setItem('ctc_registered_users', JSON.stringify(users));
      }
    } catch {}
    onSaveProfile(updatedProfile);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
          <h2 className="text-lg font-black text-black">Profile</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          {saveSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Profile saved successfully!</span>
            </div>
          )}

          {/* Profile Picture / Add Logo Area with Plus Icon */}
          <div className="flex flex-col items-center justify-center py-2">
            <div className="relative group">
              <div className="w-20 h-20 rounded-full bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden">
                {formData.avatarUrl ? (
                  <img
                    src={formData.avatarUrl}
                    alt="User Logo"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-7 h-7 text-slate-400" />
                )}
              </div>

              {/* Add Logo Plus Button */}
              <InAppMediaUploadButton
                title="Upload Profile Logo"
                imagesOnly
                helperText="Select or capture a profile photo / logo"
                ariaLabel="Upload Profile Logo"
                onFileSelected={handleLogoFile}
                className="absolute bottom-0 right-0 w-7 h-7 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-md cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
              </InAppMediaUploadButton>
            </div>
            <span className="text-xs font-semibold text-slate-600 mt-2">
              {formData.avatarUrl ? 'Change Logo' : 'Add Logo'}
            </span>
          </div>

          {/* Full Name - Completely Empty Box */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Gender */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Gender <span className="text-slate-400 font-normal">(Voice Assistant: Male / Other = LEO, Female = LUMI)</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
                { value: 'other', label: 'Other' }
              ] as const).map((g) => {
                const selected = (formData.gender || 'male') === g.value;
                return (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, gender: g.value as UserGender })}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      selected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Your (7) Numbers with automatic .ctc suffix (No Email field) */}
          <div>
            <label className="flex items-center text-xs font-bold text-slate-700 mb-1">
              <span>Your</span>
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-slate-900 text-white text-[10px] font-black mx-1">
                7
              </span>
              <span>Numbers</span>
            </label>
            <div className="relative flex items-center">
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={7}
                required
                value={sevenDigits}
                onChange={(e) => setSevenDigits(e.target.value.replace(/\D/g, '').slice(0, 7))}
                className="w-full bg-white border border-slate-300 rounded-xl pl-3.5 pr-14 py-2.5 text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute right-3.5 font-mono font-bold text-xs sm:text-sm text-[#1e40af]"
              >
                .ctc
              </span>
            </div>
          </div>

          {/* State Dropdown */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              State
            </label>
            <WhiteSelect
              value={formData.state}
              onChange={(val) => handleStateChange(val)}
              options={INDIAN_STATES_LIST}
              placeholder="Select State"
              aria-label="State"
            />
          </div>

          {/* Dynamic City Dropdown */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {formData.state ? `City (${formData.state})` : 'City'}
            </label>

            <div className="relative mb-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <WhiteSelect
              value={formData.city}
              onChange={(val) => setFormData({ ...formData, city: val })}
              options={availableCities}
              placeholder="Select City"
              aria-label={formData.state ? `City in ${formData.state}` : 'City'}
            />
          </div>

          {/* GSTIN (Optional) - Completely Empty Box */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              GSTIN (Optional)
            </label>
            <input
              type="text"
              value={formData.gstin || ''}
              onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 uppercase"
            />
          </div>

          {/* Save Button */}
          <div className="pt-3">
            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
