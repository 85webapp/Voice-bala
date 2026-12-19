import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, UserCheck, Bot, Mic } from 'lucide-react';
import { UserGender } from '../types';
import {
  AGENT_WELCOME_SEQ_LEO_KEY,
  AGENT_WELCOME_SEQ_LUMI_KEY,
  VoiceAiPersona,
  playAgentWelcomeVoice,
  setStoredVoiceAiPersona,
  stopServiceVoice,
  subscribeVoiceState
} from '../services/googleVoiceGuidance';

const LEO_AVATAR_SRC = '/assets/aistudio/1795442631701_fbedbf59.png';
const LUMI_AVATAR_SRC = '/assets/aistudio/1795442672751_ff465ce1.png';

interface AgentWelcomeModalProps {
  userName: string;
  gender?: UserGender;
  onContinueSelf: () => void;
  onContinueWithAgent: (selectedPersona: VoiceAiPersona) => void;
}

export const AgentWelcomeModal: React.FC<AgentWelcomeModalProps> = ({
  userName,
  gender = 'female',
  onContinueSelf,
  onContinueWithAgent
}) => {
  const trimmedName = (userName || '').trim();
  const hasRealName = Boolean(trimmedName && trimmedName !== 'Verified Member' && trimmedName !== 'Member');
  const displayName = hasRealName ? trimmedName : '';

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeSpeaker, setActiveSpeaker] = useState<VoiceAiPersona>('lumi');
  const [lumiImgFailed, setLumiImgFailed] = useState(false);
  const [leoImgFailed, setLeoImgFailed] = useState(false);

  const isLeoActive = activeSpeaker === 'leo';
  const avatarSrc = isLeoActive ? LEO_AVATAR_SRC : LUMI_AVATAR_SRC;
  const imgFailed = isLeoActive ? leoImgFailed : lumiImgFailed;
  const agentLabel = isLeoActive ? 'LEO' : 'LUMI';

  useEffect(() => {
    const unsub = subscribeVoiceState((speaking, serviceKey) => {
      const isSeqLumi = serviceKey === AGENT_WELCOME_SEQ_LUMI_KEY;
      const isSeqLeo = serviceKey === AGENT_WELCOME_SEQ_LEO_KEY;
      if (isSeqLeo) {
        setActiveSpeaker('leo');
      } else if (isSeqLumi) {
        setActiveSpeaker('lumi');
      }
      setIsSpeaking(speaking && (isSeqLumi || isSeqLeo));
    });

    // Always play combined Lumi -> Leo sequence regardless of user gender
    playAgentWelcomeVoice(displayName, gender);

    return () => {
      unsub();
    };
  }, [displayName, gender]);

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopServiceVoice();
    } else {
      setActiveSpeaker('lumi');
      playAgentWelcomeVoice(displayName, gender);
    }
  };

  const handleSelectPersona = (persona: VoiceAiPersona) => {
    stopServiceVoice();
    setStoredVoiceAiPersona(persona);
    onContinueWithAgent(persona);
  };

  const handleContinueSelf = () => {
    stopServiceVoice();
    onContinueSelf();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-slate-900/10 overflow-hidden">
        {/* Top Cartoon Showcase Band — dynamically swaps between LUMI and LEO as each speaks */}
        <div
          className={`px-6 pt-8 pb-5 text-center relative transition-colors duration-300 ${
            isLeoActive
              ? 'bg-gradient-to-b from-sky-50 via-blue-50/40 to-white'
              : 'bg-gradient-to-b from-emerald-50 via-teal-50/40 to-white'
          }`}
        >
          {/* Voice replay / mute toggle */}
          <button
            type="button"
            onClick={handleToggleSpeech}
            aria-label={isSpeaking ? 'Stop welcome voice' : 'Play welcome voice'}
            className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white border border-slate-200 text-slate-700 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
          >
            {isSpeaking ? (
              <>
                <span className="flex items-end gap-0.5 h-3" aria-hidden="true">
                  <span className="w-0.5 h-2 bg-rose-600 rounded-full animate-eq-bar" style={{ animationDelay: '0ms' }} />
                  <span className="w-0.5 h-3 bg-rose-600 rounded-full animate-eq-bar" style={{ animationDelay: '150ms' }} />
                  <span className="w-0.5 h-2 bg-rose-600 rounded-full animate-eq-bar" style={{ animationDelay: '300ms' }} />
                </span>
                <VolumeX className="w-3.5 h-3.5 text-rose-600" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Replay</span>
              </>
            )}
          </button>

          {/* Cartoon Framework Card showing active speaker's photo + floating Mic indicator */}
          <div className="mx-auto w-44 h-44 sm:w-48 sm:h-48 relative flex items-center justify-center">
            <div
              className={`w-full h-full rounded-[28px] p-1.5 border-[3px] shadow-[0_8px_0_0_rgba(15,23,42,0.12)] transition-all duration-300 ${
                isLeoActive
                  ? 'bg-white border-blue-900'
                  : 'bg-white border-emerald-900'
              } ${isSpeaking ? 'animate-agent-bob' : ''}`}
            >
              <div
                className={`w-full h-full rounded-[20px] overflow-hidden flex items-center justify-center transition-colors duration-300 ${
                  isLeoActive ? 'bg-sky-50' : 'bg-emerald-50'
                }`}
              >
                {!imgFailed ? (
                  <img
                    key={avatarSrc}
                    src={avatarSrc}
                    alt={`${agentLabel} Voice Agent`}
                    referrerPolicy="no-referrer"
                    onError={() => {
                      if (isLeoActive) setLeoImgFailed(true);
                      else setLumiImgFailed(true);
                    }}
                    className="w-full h-full object-contain bg-[#e2e2e2] select-none transition-opacity duration-300"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 text-slate-600">
                    <Bot className="w-14 h-14" />
                    <span className="text-sm font-bold">{agentLabel}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Active Speaker Mic Badge */}
            <div
              className={`absolute -bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-2 border-white shadow-md text-[11px] font-black tracking-wide transition-colors duration-300 ${
                isLeoActive
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#15803d] text-white'
              }`}
            >
              <Mic className={`w-3.5 h-3.5 shrink-0 ${isSpeaking ? 'animate-pulse' : ''}`} />
              <span data-display-language-ignore>{agentLabel}</span>
              {isSpeaking && (
                <span className="flex items-end gap-0.5 h-2.5 ml-0.5" aria-hidden="true">
                  <span className="w-0.5 h-1.5 bg-white rounded-full animate-eq-bar" style={{ animationDelay: '0ms' }} />
                  <span className="w-0.5 h-2.5 bg-white rounded-full animate-eq-bar" style={{ animationDelay: '150ms' }} />
                  <span className="w-0.5 h-1.5 bg-white rounded-full animate-eq-bar" style={{ animationDelay: '300ms' }} />
                </span>
              )}
            </div>
          </div>

          <p className="mt-6 text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
            Welcome to CTC Legal App.
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Choose your preferred voice assistant below
          </p>
        </div>

        {/* BOTH Agent Options side-by-side underneath (LUMI & LEO) + Continue with Myself */}
        <div className="px-5 pb-6 pt-2 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectPersona('lumi')}
              className={`w-full py-3 px-3 rounded-xl text-white font-bold text-xs sm:text-sm transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow-md ${
                !isLeoActive
                  ? 'bg-[#15803d] hover:bg-[#166534] ring-2 ring-emerald-400 ring-offset-1 shadow-emerald-700/25'
                  : 'bg-[#15803d]/90 hover:bg-[#15803d] shadow-emerald-700/15'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-emerald-100 shrink-0" />
                <span data-display-language-ignore>LUMI</span>
              </span>
              <span className="text-[10px] font-semibold text-emerald-100">Female Voice</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectPersona('leo')}
              className={`w-full py-3 px-3 rounded-xl text-white font-bold text-xs sm:text-sm transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow-md ${
                isLeoActive
                  ? 'bg-blue-600 hover:bg-blue-700 ring-2 ring-blue-300 ring-offset-1 shadow-blue-600/25'
                  : 'bg-blue-600/90 hover:bg-blue-600 shadow-blue-600/15'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-blue-100 shrink-0" />
                <span data-display-language-ignore>LEO</span>
              </span>
              <span className="text-[10px] font-semibold text-blue-100">Male Voice</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleContinueSelf}
            className="w-full py-2.5 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
          >
            <UserCheck className="w-4 h-4 text-slate-600 shrink-0" />
            <span>Continue with Myself</span>
          </button>
        </div>
      </div>
    </div>
  );
};
