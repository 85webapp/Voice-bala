import React, { useState } from 'react';
import { X, Hash, User, Lock, CheckCircle2 } from 'lucide-react';
import { UserGender, UserProfile } from '../types';
import { playConfirmationChime } from '../services/encryptionService';
import { unlockAudioForPlayback, prefetchAgentWelcomeVoice } from '../services/googleVoiceGuidance';

interface AuthModalProps {
  onClose: () => void;
  onLoginSuccess: (user: Partial<UserProfile>) => void;
}

interface StoredRegisteredUser {
  name: string;
  ctcId?: string;
  phone?: string;
  passwordHash?: string;
  password?: string;
  gender?: UserGender;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onClose, onLoginSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login form state (7-digit number -> automatically appended with .ctc)
  const [loginDigits, setLoginDigits] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state (Name, Gender, Select Any 7 Numbers -> .ctc, Password, Confirm Password)
  const [regName, setRegName] = useState('');
  const [regGender, setRegGender] = useState<UserGender | ''>('');
  const [regDigits, setRegDigits] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Feedback states
  const [successBanner, setSuccessBanner] = useState<{ visible: boolean; message: string }>({
    visible: false,
    message: ''
  });
  const [errorMsg, setErrorMsg] = useState('');

  const getRegisteredUsers = (): Record<string, StoredRegisteredUser> => {
    try {
      const saved = localStorage.getItem('ctc_registered_users');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  };

  const hashPassword = async (password: string): Promise<string> => {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const data = new TextEncoder().encode(password);
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    return '';
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanDigits = regDigits.replace(/\D/g, '').slice(0, 7);
    if (!regName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!regGender) {
      setErrorMsg('Please select your gender.');
      return;
    }
    if (cleanDigits.length !== 7) {
      setErrorMsg('Please enter any 7 numbers of your choice.');
      return;
    }
    if (!regPassword || regPassword.length < 4) {
      setErrorMsg('Password must be at least 4 characters long.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match. Please verify.');
      return;
    }

    const fullCtcId = `${cleanDigits}.ctc`;

    try {
      const passwordHash = await hashPassword(regPassword);
      const users = getRegisteredUsers();
      users[fullCtcId] = {
        name: regName.trim(),
        ctcId: fullCtcId,
        phone: fullCtcId,
        passwordHash,
        gender: regGender
      };
      localStorage.setItem('ctc_registered_users', JSON.stringify(users));
    } catch (err) {
      console.warn('Could not write user to localStorage:', err);
    }

    playConfirmationChime();
    setSuccessBanner({
      visible: true,
      message: `Registered successfully as ${fullCtcId}`
    });

    setTimeout(() => {
      setSuccessBanner({ visible: false, message: '' });
      setLoginDigits(cleanDigits);
      setLoginPassword('');
      setMode('login');
    }, 1200);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanDigits = loginDigits.replace(/\D/g, '').slice(0, 7);
    if (cleanDigits.length !== 7) {
      setErrorMsg('Please enter your 7 numbers.');
      return;
    }
    if (!loginPassword) {
      setErrorMsg('Please enter your password.');
      return;
    }

    const fullCtcId = `${cleanDigits}.ctc`;
    const users = getRegisteredUsers();
    const existingUser = users[fullCtcId];

    if (existingUser) {
      const incomingHash = await hashPassword(loginPassword);
      const matches = existingUser.passwordHash
        ? existingUser.passwordHash === incomingHash
        : existingUser.password === loginPassword;
      if (!matches) {
        setErrorMsg('Incorrect password. Please try again.');
        return;
      }
      if (!existingUser.passwordHash && incomingHash) {
        try {
          users[fullCtcId] = {
            name: existingUser.name,
            ctcId: fullCtcId,
            phone: fullCtcId,
            passwordHash: incomingHash,
            gender: existingUser.gender
          };
          localStorage.setItem('ctc_registered_users', JSON.stringify(users));
        } catch {}
      }
    }

    const resolvedName = existingUser?.name || 'Verified Member';
    const resolvedGender: UserGender = existingUser?.gender || 'female';

    unlockAudioForPlayback();
    prefetchAgentWelcomeVoice(resolvedName === 'Verified Member' ? '' : resolvedName, resolvedGender);

    playConfirmationChime();
    setSuccessBanner({
      visible: true,
      message: `Successfully Logged In (${fullCtcId})!`
    });

    setTimeout(() => {
      onLoginSuccess({
        name: resolvedName,
        ctcId: fullCtcId,
        phone: fullCtcId,
        gender: resolvedGender,
        isLoggedIn: true
      });
      onClose();
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Modal Top Header with Close */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2">
            <span className="text-lg font-black text-black">
              {mode === 'login' ? 'Account Login' : 'Create Account'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Tab Bar: Login / Register */}
        <div className="flex border-b border-slate-200 px-6 pt-2">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
              setSuccessBanner({ visible: false, message: '' });
            }}
            className={`flex-1 py-3 text-sm font-bold transition-all cursor-pointer border-b-2 text-center ${
              mode === 'login'
                ? 'border-blue-600 text-blue-600 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
              setSuccessBanner({ visible: false, message: '' });
            }}
            className={`flex-1 py-3 text-sm font-bold transition-all cursor-pointer border-b-2 text-center ${
              mode === 'register'
                ? 'border-blue-600 text-blue-600 font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Register
          </button>
        </div>

        {/* Form Body */}
        <div className="px-6 py-5">
          {errorMsg && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 animate-fadeIn">
              {errorMsg}
            </div>
          )}

          {successBanner.visible && (
            <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2.5 animate-fadeIn shadow-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="text-sm">{successBanner.message}</span>
            </div>
          )}

          {/* TAB 1: LOGIN */}
          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="flex items-center text-xs font-bold text-slate-700 mb-1">
                  <span>Your</span>
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-slate-900 text-white text-[10px] font-black mx-1">
                    7
                  </span>
                  <span>Numbers</span>
                </label>
                <div className="relative flex items-center">
                  <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={7}
                    required
                    value={loginDigits}
                    onChange={(e) => setLoginDigits(e.target.value.replace(/\D/g, '').slice(0, 7))}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-14 py-2.5 text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute right-3.5 font-mono font-bold text-xs sm:text-sm text-[#1e40af]"
                  >
                    .ctc
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#15803d] hover:bg-[#166534] text-white font-bold text-sm rounded-xl transition-all cursor-pointer shadow-md shadow-emerald-700/20 active:scale-98 mt-2"
              >
                Login
              </button>
            </form>
          ) : (
            /* TAB 2: REGISTER */
            <form onSubmit={handleRegister} className="space-y-3.5">
              {/* 1. Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {/* 1b. Gender */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Gender <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { value: 'male', label: 'Male' },
                    { value: 'female', label: 'Female' },
                    { value: 'other', label: 'Other' }
                  ] as const).map((g) => {
                    const selected = regGender === g.value;
                    return (
                      <button
                        key={g.value}
                        type="button"
                        onClick={() => setRegGender(g.value)}
                        className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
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

              {/* 2. Choose Any 7 Numbers (.ctc auto-appended) */}
              <div>
                <label className="flex items-center text-xs font-bold text-slate-700 mb-0.5">
                  <span>Select Your</span>
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-slate-900 text-white text-[10px] font-black mx-1">
                    7
                  </span>
                  <span>Numbers</span>
                </label>
                <p className="text-[11px] text-slate-500 mb-1.5">
                  Create any 7 random numbers for your account ID (.ctc will attach automatically)
                </p>
                <div className="relative flex items-center">
                  <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={7}
                    required
                    value={regDigits}
                    onChange={(e) => setRegDigits(e.target.value.replace(/\D/g, '').slice(0, 7))}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-14 py-2 text-xs sm:text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute right-3.5 font-mono font-bold text-xs sm:text-sm text-[#1e40af]"
                  >
                    .ctc
                  </span>
                </div>
              </div>

              {/* 3. Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {/* 4. Confirm Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#15803d] hover:bg-[#166534] text-white font-bold text-sm rounded-xl transition-all cursor-pointer shadow-md shadow-emerald-700/20 active:scale-98 mt-2"
              >
                Register
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
