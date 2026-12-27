import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { getActiveVoiceAiPersona, stopServiceVoice } from '../services/googleVoiceGuidance';

export const NAME_CHANGE_PRESENT_NAME_AUDIO = {
  lumi: '/assets/aistudio/ElevenLabs_2026-12-23T13_14_38_Monika_Sogam_-_Calm_and_Natural_pvc_s50_sim75_v4_1fd77da9.mp3',
  leo: '/assets/aistudio/ElevenLabs_2026-12-23T13_13_50_Prashant_-_Warm__Clear_Hindi_Explainer_pvc_s50_sim75_v4_91bf9caa.mp3'
} as const;

interface FieldAudioSpeakerButtonProps {
  autoPlay?: boolean;
  label?: string;
  onAutoPlayHandled?: () => void;
}

export const FieldAudioSpeakerButton: React.FC<FieldAudioSpeakerButtonProps> = ({
  autoPlay = false,
  label = 'Play guidance for Present Name / Full Legal Name',
  onAutoPlayHandled
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onAutoPlayHandledRef = useRef(onAutoPlayHandled);
  onAutoPlayHandledRef.current = onAutoPlayHandled;
  const hasAutoTriggeredRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const stopAudio = useCallback(() => {
    const el = audioRef.current;
    if (el) {
      try {
        el.pause();
        el.currentTime = 0;
      } catch {}
    }
    setIsPlaying(false);
  }, []);

  const playAudio = useCallback(() => {
    // Always stop the upper form/service voice assistant before playing this field audio
    stopServiceVoice();

    const persona = getActiveVoiceAiPersona();
    const src = persona === 'leo' ? NAME_CHANGE_PRESENT_NAME_AUDIO.leo : NAME_CHANGE_PRESENT_NAME_AUDIO.lumi;

    let el = audioRef.current;
    if (!el) {
      el = new Audio(src);
      el.preload = 'auto';
      el.onended = () => setIsPlaying(false);
      el.onerror = () => setIsPlaying(false);
      audioRef.current = el;
    } else if (!el.src.endsWith(src)) {
      el.src = src;
    }

    el.currentTime = 0;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(true);
    }
  }, []);

  useEffect(() => {
    if (autoPlay && !hasAutoTriggeredRef.current) {
      hasAutoTriggeredRef.current = true;
      onAutoPlayHandledRef.current?.();
      playAudio();
    }
    const handleGlobalStop = () => stopAudio();
    window.addEventListener('ctc-stop-all-voice', handleGlobalStop);
    return () => {
      window.removeEventListener('ctc-stop-all-voice', handleGlobalStop);
      stopAudio();
    };
  }, [autoPlay, playAudio, stopAudio]);

  const handleToggle = () => {
    onAutoPlayHandledRef.current?.();
    if (isPlaying) {
      stopAudio();
    } else {
      playAudio();
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isPlaying ? 'Pause audio guidance' : label}
      title={isPlaying ? 'Tap to mute' : 'Tap to listen'}
      className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black text-white hover:bg-neutral-800 active:scale-95 transition-all cursor-pointer shadow-sm shrink-0 ${
        isPlaying ? 'ring-2 ring-neutral-400' : ''
      }`}
    >
      {isPlaying ? (
        <Volume2 className="w-3.5 h-3.5 text-white animate-pulse" />
      ) : (
        <VolumeX className="w-3.5 h-3.5 text-white/90" />
      )}
      <span className="text-[11px] font-bold tracking-tight leading-none">
        {isPlaying ? 'Playing' : 'Listen'}
      </span>
    </button>
  );
};
