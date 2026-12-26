import { data } from './store.js';

// No audio files: every sound is played by the browser's synthesizer.
let ctx, out, room, analyser;

export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function audio() {
  if (!window.AudioContext) return null;
  if (!ctx) {
    ctx = new AudioContext();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.7;
    out = ctx.createDynamicsCompressor();
    out.connect(ctx.destination);
    analyser.connect(out);
    // A soft hall: noise that fades away.
    room = ctx.createConvolver();
    const n = ctx.sampleRate * 2.6,
      hall = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = hall.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    }
    room.buffer = hall;
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    room.connect(wet).connect(out);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return { ctx, out, room, analyser };
}

function tone(freq, at, length, { type = 'sine', level = 0.1, attack = 0.005, hall = 0, slide = 0, cutoff = 0, detune = 0 } = {}) {
  const t = ctx.currentTime + at,
    o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.detune.value = detune;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + length);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(level, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  let last = o.connect(g);
  if (cutoff) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cutoff * 0.35, t);
    f.frequency.linearRampToValueAtTime(cutoff, t + attack * 1.3);
    last = g.connect(f);
  }
  last.connect(out);
  if (hall) {
    const s = ctx.createGain();
    s.gain.value = hall;
    last.connect(s).connect(room);
  }
  o.start(t);
  o.stop(t + length + 0.05);
}

const bell = (midi, at, level = 0.07, length = 2.2) => {
  tone(hz(midi), at, length, { level, hall: 0.6 });
  tone(hz(midi) * 2.01, at, length * 0.45, { level: level * 0.35, hall: 0.6 });
  tone(hz(midi) * 3.98, at, length * 0.18, { level: level * 0.18, hall: 0.4 });
};
const pad = (notes, at, length, level = 0.042, attack = 0.9) => {
  for (const n of notes) for (const detune of [-7, 6]) tone(hz(n), at, length, { type: 'sawtooth', level, attack, detune, cutoff: 1700, hall: 0.5 });
};

const sounds = {
  // Two warm chords and a few bells. Written for RetroOS.
  startup() {
    pad([43, 55, 62, 69], 0, 2.9);
    pad([48, 55, 64, 71], 1.55, 3);
    pad([43, 59, 66, 69, 74], 2.95, 4.2, 0.038, 0.6);
    [
      [74, 0.2],
      [79, 0.5],
      [81, 0.8],
      [86, 1.15],
      [83, 1.75],
      [79, 2.1],
      [76, 2.45],
      [78, 3.0],
      [83, 3.18],
      [90, 3.4],
    ].forEach(([n, t], i) => bell(n, t, i > 6 ? 0.06 : 0.07, i > 6 ? 3.4 : 2));
  },
  shutdown() {
    pad([55, 62, 66, 69], 0, 2, 0.028, 0.25);
    pad([48, 55, 64], 0.95, 2.6, 0.028, 0.4);
    [
      [86, 0],
      [83, 0.22],
      [78, 0.46],
      [76, 0.95],
      [71, 1.25],
    ].forEach(([n, t]) => bell(n, t, 0.06));
  },
  login() {
    [
      [67, 0],
      [74, 0.1],
      [79, 0.2],
    ].forEach(([n, t]) => bell(n, t, 0.06, 1.2));
  },
  error() {
    bell(57, 0, 0.13, 0.9);
    bell(63, 0, 0.09, 0.9);
  },
  notify() {
    bell(79, 0, 0.06, 0.9);
    bell(86, 0.09, 0.05, 1);
  },
  open() {
    tone(520, 0, 0.07, { type: 'triangle', level: 0.05, slide: 780 });
  },
  close() {
    tone(620, 0, 0.08, { type: 'triangle', level: 0.045, slide: 330 });
  },
  click() {
    tone(1400, 0, 0.025, { type: 'square', level: 0.012 });
  },
  post() {
    tone(980, 0, 0.16, { type: 'square', level: 0.03 });
  },
  star() {
    tone(900, 0, 0.09, { type: 'square', level: 0.03, slide: 1350 });
  },
  boom() {
    tone(150, 0, 0.5, { type: 'sawtooth', level: 0.12, slide: 32, cutoff: 900 });
    tone(70, 0, 0.6, { type: 'square', level: 0.08, slide: 28, cutoff: 500 });
  },
  win() {
    [72, 76, 79, 84].forEach((n, i) => tone(hz(n), i * 0.1, 0.25, { type: 'square', level: 0.035, hall: 0.3 }));
  },
  meow() {
    tone(620, 0, 0.16, { type: 'sawtooth', level: 0.05, attack: 0.04, slide: 900, cutoff: 2200 });
    tone(900, 0.13, 0.3, { type: 'sawtooth', level: 0.05, attack: 0.03, slide: 480, cutoff: 1900 });
  },
};

export function play(name) {
  if (!data.sound || !audio()) return;
  try {
    sounds[name]?.();
  } catch {
    /* a sound is never worth an error */
  }
}
