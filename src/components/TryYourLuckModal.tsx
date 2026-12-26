import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { useBackStep } from '../utils/backNavigation';

export type LuckyDiscountPercent = 5 | 7.5 | 11;

interface TryYourLuckModalProps {
  isOpen: boolean;
  onClose: () => void;
  onWinDiscount: (percent: LuckyDiscountPercent) => void;
}

type GamePhase = 'ready' | 'covering' | 'shuffling' | 'pick' | 'lifting' | 'cannon' | 'won';

const BASE_BALL_VALUES: LuckyDiscountPercent[] = [5, 7.5, 11];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Generate N random pairwise column swaps so cup motion is genuinely unpredictable every round */
function generateShuffleSwaps(steps: number): Array<[number, number]> {
  const pairs: Array<[number, number]> = [
    [0, 1],
    [1, 2],
    [0, 2]
  ];
  const swaps: Array<[number, number]> = [];
  let prevIdx = -1;
  for (let i = 0; i < steps; i++) {
    let pick = Math.floor(Math.random() * pairs.length);
    if (pick === prevIdx) {
      pick = (pick + 1 + Math.floor(Math.random() * 2)) % pairs.length;
    }
    prevIdx = pick;
    swaps.push(pairs[pick]);
  }
  return swaps;
}

/** Soft tactile wood/plastic slide click when cups cover or swap */
function playCupMoveSound(pitch = 220): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  } catch {
    // Ignore audio restrictions
  }
}

/** Synthesize punchy "Pudum!" confetti cannon burst + sparkling victory chime */
function playConfettiCannonSound(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // 1. "Pu-" pre-pop impulse
    const preOsc = ctx.createOscillator();
    const preGain = ctx.createGain();
    preOsc.type = 'triangle';
    preOsc.frequency.setValueAtTime(210, now);
    preOsc.frequency.exponentialRampToValueAtTime(85, now + 0.07);
    preGain.gain.setValueAtTime(0.24, now);
    preGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    preOsc.connect(preGain);
    preGain.connect(ctx.destination);
    preOsc.start(now);
    preOsc.stop(now + 0.085);

    // 2. "-Duum!" main deep cannon boom
    const boomOsc = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(165, now + 0.075);
    boomOsc.frequency.exponentialRampToValueAtTime(42, now + 0.36);
    boomGain.gain.setValueAtTime(0.001, now + 0.075);
    boomGain.gain.linearRampToValueAtTime(0.38, now + 0.095);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    boomOsc.connect(boomGain);
    boomGain.connect(ctx.destination);
    boomOsc.start(now + 0.075);
    boomOsc.stop(now + 0.4);

    // 3. Crisp paper/confetti burst noise
    const bufferSize = Math.floor(ctx.sampleRate * 0.25);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now + 0.075);
    filter.Q.setValueAtTime(0.8, now + 0.075);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.28, now + 0.075);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    whiteNoise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    whiteNoise.start(now + 0.075);

    // 4. Uplifting victory arpeggio chime
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + 0.14 + idx * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.44);
    });
  } catch {
    // Audio playback optional if blocked
  }
}

function getBallGradientStyle(value: LuckyDiscountPercent): React.CSSProperties {
  if (value === 5) {
    return {
      background: 'radial-gradient(circle at 32% 28%, #fde68a 0%, #f59e0b 48%, #b45309 100%)'
    };
  }
  if (value === 7.5) {
    return {
      background: 'radial-gradient(circle at 32% 28%, #93c5fd 0%, #2563eb 50%, #1e3a8a 100%)'
    };
  }
  return {
    background: 'radial-gradient(circle at 32% 28%, #fda4af 0%, #e11d48 50%, #881337 100%)'
  };
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  vRot: number;
  gravity: number;
  drag: number;
  alpha: number;
}

const CONFETTI_COLORS = [
  '#15803d',
  '#16a34a',
  '#22c55e',
  '#1e40af',
  '#3b82f6',
  '#f59e0b',
  '#e11d48',
  '#fbbf24'
];

/** Full-screen dual-corner Left + Right Confetti Cannon Canvas */
const FullscreenConfettiCannon: React.FC<{ active: boolean; percent: LuckyDiscountPercent }> = ({
  active,
  percent
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const particles: ConfettiParticle[] = [];
    const spawnCannon = (originX: number, originY: number, dirX: number) => {
      for (let i = 0; i < 85; i++) {
        const angleSpread = (Math.random() * 0.72 + 0.38); // upward & inward arc
        const speed = 13 + Math.random() * 14;
        particles.push({
          x: originX,
          y: originY,
          vx: dirX * Math.cos(angleSpread) * speed + (Math.random() - 0.5) * 2.5,
          vy: -Math.sin(angleSpread) * speed * (1.05 + Math.random() * 0.3),
          w: 7 + Math.random() * 7,
          h: 4 + Math.random() * 5,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.25,
          gravity: 0.32 + Math.random() * 0.14,
          drag: 0.985,
          alpha: 1
        });
      }
    };

    // Fire simultaneously from bottom-left and bottom-right corners
    spawnCannon(12, height - 16, 1);
    spawnCannon(width - 12, height - 16, -1);

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;
        if (p.y > height * 0.85) {
          p.alpha = Math.max(0, p.alpha - 0.03);
        }

        if (p.alpha <= 0.01 || p.y > height + 40) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-white/90 backdrop-blur-md pointer-events-none animate-fadeIn"
      aria-live="assertive"
    >
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" />
      <div className="relative z-10 flex items-center justify-center animate-confetti-pop">
        <span className="text-7xl sm:text-9xl font-black text-[#15803d] tabular-nums tracking-tight drop-shadow-sm">
          {percent}%
        </span>
      </div>
    </div>
  );
};

export const TryYourLuckModal: React.FC<TryYourLuckModalProps> = ({
  isOpen,
  onClose,
  onWinDiscount
}) => {
  const [phase, setPhase] = useState<GamePhase>('ready');
  // cupPrizes[cupIdx] is the true ball under cupIdx throughout the round
  const [cupPrizes, setCupPrizes] = useState<[LuckyDiscountPercent, LuckyDiscountPercent, LuckyDiscountPercent]>([
    5, 7.5, 11
  ]);
  // slotOrder[cupIdx] = current visual column (0, 1, or 2)
  const [slotOrder, setSlotOrder] = useState<[number, number, number]>([0, 1, 2]);
  const [selectedCup, setSelectedCup] = useState<number | null>(null);
  const [wonPercent, setWonPercent] = useState<LuckyDiscountPercent>(7.5);
  const [swapDurationMs, setSwapDurationMs] = useState<number>(520);
  const timersRef = useRef<number[]>([]);

  useBackStep(isOpen, onClose);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      return;
    }

    // Fresh random ball arrangement each time modal opens; wait for user to click "Next"
    const initialBalls = shuffleArray(BASE_BALL_VALUES) as [
      LuckyDiscountPercent,
      LuckyDiscountPercent,
      LuckyDiscountPercent
    ];
    setCupPrizes(initialBalls);
    setSlotOrder([0, 1, 2]);
    setSelectedCup(null);
    setPhase('ready');

    return () => clearTimers();
  }, [isOpen]);

  if (!isOpen) return null;

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const handleStartCoverAndShuffle = () => {
    if (phase !== 'ready') return;
    clearTimers();

    // Step 1: Drop all 3 cups down over the balls
    setPhase('covering');
    playCupMoveSound(190);

    // Step 2: Execute genuine random cup swaps: start slow -> gently speed up -> stop cleanly
    // Keeps true cupPrizes[cupIdx] attached to the exact physical cup the entire time!
    const swapCount = 9;
    const swaps = generateShuffleSwaps(swapCount);
    let currentOrder: [number, number, number] = [0, 1, 2];

    // Progressive step durations (ms): starts calm & slow (680ms), builds to moderate speed (320ms)
    const stepDurations = [680, 620, 560, 500, 440, 390, 355, 330, 320];

    schedule(() => {
      setPhase('shuffling');
    }, 520);

    let elapsed = 600;
    swaps.forEach(([posA, posB], idx) => {
      const duration = stepDurations[idx] ?? 320;
      const delay = elapsed;
      elapsed += duration + 70; // small crisp breathing pause between swaps so user can visually follow
      schedule(() => {
        setSwapDurationMs(duration);
        const cupAtA = currentOrder.indexOf(posA);
        const cupAtB = currentOrder.indexOf(posB);
        const nextOrder: [number, number, number] = [...currentOrder] as [number, number, number];
        nextOrder[cupAtA] = posB;
        nextOrder[cupAtB] = posA;
        currentOrder = nextOrder;
        setSlotOrder(nextOrder);
        playCupMoveSound(220 + (idx % 3) * 30);
      }, delay);
    });

    // Step 3: Stop shuffling cleanly after last swap finishes and show "Select This One" buttons
    schedule(() => {
      setPhase('pick');
    }, elapsed + 260);
  };

  const handleCupSelect = (cupIndex: number) => {
    if (phase !== 'pick') return;
    clearTimers();

    // True outcome is whichever ball actually sits under the chosen cup!
    const actualPrize = cupPrizes[cupIndex];
    setSelectedCup(cupIndex);
    setWonPercent(actualPrize);

    // Lift ONLY the clicked cup for 1 full second so the ball underneath is clearly revealed
    setPhase('lifting');
    playCupMoveSound(320);

    // Trigger full-screen confetti cannon + big green % + "Pudum!" sound
    schedule(() => {
      setPhase('cannon');
      playConfettiCannonSound();
    }, 1000);

    // Return to modal showing all 3 lifted cups & Apply button
    schedule(() => {
      setPhase('won');
    }, 2850);
  };

  const handleClaim = () => {
    onWinDiscount(wonPercent);
    onClose();
  };

  const isBallStageVisible = phase !== 'cannon';

  return (
    <>
      <FullscreenConfettiCannon active={phase === 'cannon'} percent={wonPercent} />

      <div
        className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4 animate-fadeIn ${
          phase === 'cannon' ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Try Your Luck Extra Service Fee Discount"
      >
        <div className="relative w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
          {/* Clean Solid Deep Royal Blue Header (No blue+green gradient clash) */}
          <div className="bg-[#1e3a8a] px-5 py-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-amber-300" />
              </span>
              <div>
                <h3 className="text-base font-black leading-tight">Try Your Luck</h3>
                <p className="text-[11px] text-blue-100">
                  Win an instant extra % off on Service Fee
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close popup"
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive 3-Ball & 3-Cup Stage */}
          {isBallStageVisible && (
            <div className="p-5 sm:p-6 space-y-5">
              <div className="text-center space-y-1">
                <p className="text-xs sm:text-sm font-bold text-slate-900">
                  {phase === 'ready' && 'Track your favorite ball, then tap Next to cover & shuffle'}
                  {phase === 'covering' && 'Cups are covering the 3 balls...'}
                  {phase === 'shuffling' && 'Shuffling randomly — keep your eyes on the cups!'}
                  {phase === 'pick' && 'Stopped! Pick any cup to reveal your bonus discount'}
                  {phase === 'lifting' && 'Opening your selected cup...'}
                  {phase === 'won' && 'All 3 cups revealed — bonus unlocked!'}
                </p>
                {phase !== 'won' && (
                  <p className="text-[11px] text-slate-500">
                    Each ball hides <strong className="text-amber-600">5%</strong>,{' '}
                    <strong className="text-[#1e40af]">7.5%</strong>, or{' '}
                    <strong className="text-rose-600">11%</strong> off on your service fee.
                  </p>
                )}
              </div>

              {/* 3-Slot Stage */}
              <div className="relative h-52 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden">
                {[0, 1, 2].map((cupIdx) => {
                  const slot = slotOrder[cupIdx];
                  const ballVal = cupPrizes[cupIdx];
                  const isChosenCup = selectedCup === cupIdx;

                  const isCupDown =
                    phase === 'covering' ||
                    phase === 'shuffling' ||
                    phase === 'pick' ||
                    (phase === 'lifting' && !isChosenCup);

                  const isCupLiftedUp =
                    (phase === 'lifting' && isChosenCup) || phase === 'won';

                  const showCup = phase !== 'ready';

                  const isBallVisible =
                    phase === 'ready' ||
                    (phase === 'lifting' && isChosenCup) ||
                    phase === 'won';

                  return (
                    <div
                      key={cupIdx}
                      style={{
                        width: '33.3333%',
                        transform: `translateX(${slot * 100}%)`,
                        transition: `transform ${swapDurationMs}ms cubic-bezier(0.37, 0, 0.63, 1)`
                      }}
                      className="absolute inset-y-0 left-0 flex flex-col items-center justify-end pb-3 px-1.5"
                    >
                      {/* Glossy 3D Ball sitting on pad */}
                      <div
                        style={getBallGradientStyle(ballVal)}
                        className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 ${
                          isBallVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
                        } ${
                          phase === 'won' && isChosenCup
                            ? 'ring-4 ring-[#15803d] ring-offset-2 ring-offset-slate-50'
                            : ''
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute top-2 left-3 w-4 h-2.5 rounded-full bg-white/40 -rotate-[25deg] pointer-events-none"
                        />
                        <span className="text-sm sm:text-base font-black text-white drop-shadow-xs tabular-nums">
                          {ballVal}%
                        </span>
                      </div>

                      {/* Floor shadow under ball */}
                      <div
                        className={`w-12 h-2 rounded-full bg-slate-300/80 blur-[1px] mt-1 transition-opacity ${
                          isBallVisible ? 'opacity-100' : 'opacity-0'
                        }`}
                      />

                      {/* Royal Navy Metallic Cup */}
                      <button
                        type="button"
                        disabled={phase !== 'pick'}
                        onClick={() => handleCupSelect(cupIdx)}
                        style={{
                          transform: isCupLiftedUp
                            ? 'translateY(-78px) scale(0.92)'
                            : isCupDown
                            ? 'translateY(-10px) scale(1)'
                            : 'translateY(-140px) scale(0.9)',
                          transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease'
                        }}
                        className={`absolute bottom-10 inset-x-1 flex flex-col items-center justify-center ${
                          showCup ? 'opacity-100' : 'opacity-0 pointer-events-none'
                        } ${phase === 'pick' ? 'cursor-pointer group' : 'cursor-default'}`}
                      >
                        <svg
                          viewBox="0 0 80 72"
                          className={`w-20 h-20 drop-shadow-md transition-transform ${
                            phase === 'pick' ? 'group-hover:-translate-y-1.5' : ''
                          }`}
                          aria-hidden="true"
                        >
                          <defs>
                            <linearGradient id={`luckCup-${cupIdx}`} x1="0" y1="0" x2="1" y2="1">
                              <stop offset="0%" stopColor="#3b82f6" />
                              <stop offset="55%" stopColor="#1e40af" />
                              <stop offset="100%" stopColor="#172554" />
                            </linearGradient>
                          </defs>
                          <path
                            d="M18 12 Q40 4 62 12 L70 58 Q40 66 10 58 Z"
                            fill={`url(#luckCup-${cupIdx})`}
                            stroke="#bfdbfe"
                            strokeWidth="2"
                          />
                          <ellipse cx="40" cy="12" rx="22" ry="5" fill="#60a5fa" />
                          <path
                            d="M24 22 L28 48"
                            stroke="rgba(255,255,255,0.35)"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />
                        </svg>
                      </button>

                      {/* Bottom Slot Action / Label */}
                      <div className="h-7 flex items-center justify-center mt-1">
                        {phase === 'pick' && (
                          <button
                            type="button"
                            onClick={() => handleCupSelect(cupIdx)}
                            className="px-2.5 py-1 rounded-lg bg-[#1e40af] hover:bg-[#1e3a8a] active:scale-95 text-white text-[10px] font-bold shadow-xs whitespace-nowrap cursor-pointer transition-all"
                          >
                            Select This One
                          </button>
                        )}
                        {phase === 'won' && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap ${
                              isChosenCup
                                ? 'bg-[#dcfce7] text-[#15803d] border border-[#bbf7d0]'
                                : 'text-slate-400'
                            }`}
                          >
                            {isChosenCup ? 'Your Pick' : `Ball ${cupIdx + 1}`}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Phase-Specific Primary Action Below Stage */}
              {phase === 'ready' && (
                <button
                  type="button"
                  onClick={handleStartCoverAndShuffle}
                  className="w-full py-3 px-6 rounded-xl bg-[#1e40af] hover:bg-[#1e3a8a] active:scale-[0.99] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {phase === 'won' && (
                <div className="space-y-3 animate-fadeIn">
                  <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-2xl px-4 py-3 text-center">
                    <div className="text-lg sm:text-xl font-black text-[#15803d] tabular-nums">
                      Get flat {wonPercent}% off in service fees
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleClaim}
                    className="w-full py-3 px-6 rounded-xl bg-[#15803d] hover:bg-[#166534] active:scale-[0.99] text-white font-bold text-sm shadow-md transition-all cursor-pointer"
                  >
                    Apply {wonPercent}% service fees discount
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
