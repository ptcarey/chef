import { load, update } from './storage';

/**
 * Placeholder sound effects made with Web Audio, so there are no sound files
 * yet. Swap for a CC0 pack (e.g. Kenney) later without changing callers.
 */
let ctx: AudioContext | null = null;
let muted = load().muted;

export function unlockAudio(): void {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

export const isMuted = () => muted;
export function toggleMute(): boolean {
  muted = !muted;
  update((s) => (s.muted = muted));
  return muted;
}

function tone(freq: number, to: number, dur: number, type: OscillatorType = 'sine', vol = 0.25, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol = 0.2, freq = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  tap: () => tone(600, 900, 0.08, 'triangle', 0.2),
  catchGood: () => tone(500, 1100, 0.14, 'triangle', 0.25),
  catchBad: () => tone(300, 90, 0.35, 'square', 0.12),
  poo: () => {
    tone(140, 60, 0.5, 'sawtooth', 0.15);
    noise(0.4, 0.15, 300);
  },
  bonk: () => {
    tone(180, 60, 0.15, 'square', 0.25);
    noise(0.12, 0.3, 800);
  },
  sizzle: () => noise(0.9, 0.18, 4000),
  ding: () => {
    tone(1320, 1320, 0.6, 'sine', 0.2);
    tone(1980, 1980, 0.5, 'sine', 0.08, 0.02);
  },
  plop: () => tone(260, 520, 0.09, 'sine', 0.22),
  chomp: (delay = 0) => noise(0.12, 0.35, 900, delay),
  yay: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.2, i * 0.1)),
  bleh: () => {
    tone(220, 110, 0.6, 'sawtooth', 0.12);
    tone(233, 100, 0.6, 'sawtooth', 0.08, 0.05);
  },
  hmm: () => tone(330, 260, 0.4, 'triangle', 0.18),
  shiver: () => {
    for (let i = 0; i < 10; i++) tone(i % 2 ? 420 : 460, i % 2 ? 420 : 460, 0.06, 'triangle', 0.15, i * 0.07);
  },
  count: () => tone(880, 880, 0.12, 'sine', 0.18),
  go: () => tone(660, 1320, 0.25, 'triangle', 0.22),
};
