import confetti from 'canvas-confetti';
import { animate } from 'motion';

const SOUND_KEY = 'lm_tactile_sound';
let audioCtx: AudioContext | null = null;
let clickListenerBound = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (localStorage.getItem(SOUND_KEY) === 'off') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  if (typeof localStorage === 'undefined') return true;
  return localStorage.getItem(SOUND_KEY) !== 'off';
}

export function toggleSoundEnabled(): boolean {
  const next = !isSoundEnabled();
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(SOUND_KEY, next ? 'on' : 'off');
  }
  if (next) playClickTick();
  return next;
}

function scheduleTick(ctx: AudioContext, freqStart = 680, freqEnd = 260): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(freqEnd, now + 0.04);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.05);
}

export function playClickTick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().then(() => scheduleTick(ctx)).catch(() => undefined);
  } else {
    scheduleTick(ctx);
  }
}

/** Balatro-inspired escalating pitch tick for consecutive flow combos */
export function playComboTick(comboCount: number): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const step = Math.min(8, Math.max(1, comboCount));
  const startFreq = Math.round(520 * Math.pow(1.075, step));
  const endFreq = Math.round(startFreq * 0.45);
  if (ctx.state === 'suspended') {
    void ctx.resume().then(() => scheduleTick(ctx, startFreq, endFreq)).catch(() => undefined);
  } else {
    scheduleTick(ctx, startFreq, endFreq);
  }
}

export function bindGlobalTactileClicks(): void {
  if (clickListenerBound || typeof document === 'undefined') return;
  clickListenerBound = true;
  document.addEventListener(
    'click',
    (e) => {
      if (!isSoundEnabled()) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('#top-sound')) return;
      if (
        target.closest(
          '.v4-dock-btn, .v4-mobile-btn, .studio-tab, .mode-switch-btn, .btn-primary, .pill, .pipe-predict-card, .cal-cell',
        )
      ) {
        playClickTick();
      }
    },
    { passive: true },
  );
}

export function playSuccessChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const play = () => {
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(0.12, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.2);
    });
  };
  if (ctx.state === 'suspended') {
    void ctx.resume().then(play).catch(() => undefined);
  } else {
    play();
  }
}

export function celebrateMilestone(): void {
  playSuccessChime();
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  void confetti({
    particleCount: 55,
    spread: 62,
    origin: { y: 0.65 },
    colors: ['#00A9B5', '#E5A93C', '#34D399', '#60A5FA'],
  });
}

export function animatePopIn(el: HTMLElement | null): void {
  if (!el || typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  animate(
    el,
    { opacity: [0, 1], transform: ['translateY(6px) scale(0.99)', 'translateY(0px) scale(1)'] },
    { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
  );
}
