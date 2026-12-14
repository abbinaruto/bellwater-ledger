// Bellwater Ledger — every sound is synthesised in WebAudio: the cast whoosh,
// the bobber's plop, nibble blips, the bite splash, reel clicks, the catch
// chime, and the drowned bell itself, a low bronze partial stack that rings
// at dawn and dusk. No audio files, no network.

let ctx = null;
let master = null;
let ambientStarted = false;

export function ensureAudio(state) {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  master = ctx.createGain();
  master.gain.value = state.muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startAmbient();
}

export function setMuted(state) {
  if (master) master.gain.value = state.muted ? 0 : 0.55;
}

// A slow wash of filtered noise for the lake surface, swelling like small
// waves against the dock piles.
function startAmbient() {
  if (ambientStarted || !ctx) return;
  ambientStarted = true;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, vol, type = 'bandpass') {
  if (!ctx) return;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start();
}

// The drowned bell: inharmonic bronze partials over a deep fundamental,
// muffled as if heard through fathoms of lake water.
function bellToll() {
  const base = 98;
  for (const [mult, vol, dur] of [[1, 0.32, 3.4], [2.02, 0.2, 2.6], [2.74, 0.13, 1.9], [3.76, 0.08, 1.3], [5.4, 0.04, 0.8]]) {
    tone(base * mult, dur, 'sine', vol);
  }
  noiseBurst(0.25, 300, 0.05, 'lowpass');
}

export function playEvent(name) {
  if (!ctx) return;
  switch (name) {
    case 'cast': noiseBurst(0.32, 1400, 0.12); tone(620, 0.28, 'sine', 0.05, 240); break;
    case 'plop': tone(340, 0.16, 'sine', 0.22, 90); noiseBurst(0.12, 700, 0.1, 'lowpass'); break;
    case 'nibble': tone(880, 0.07, 'triangle', 0.08, 660); break;
    case 'bite': noiseBurst(0.3, 900, 0.22); tone(520, 0.22, 'triangle', 0.16, 980); break;
    case 'hook': tone(196, 0.3, 'triangle', 0.2, 392); noiseBurst(0.2, 1100, 0.14); break;
    case 'reel': tone(1500 + Math.random() * 500, 0.03, 'square', 0.025); break;
    case 'telegraph': tone(233, 0.4, 'sawtooth', 0.045, 262); break;
    case 'surge': noiseBurst(0.45, 600, 0.2); tone(147, 0.45, 'triangle', 0.14, 98); break;
    case 'snap': tone(1200, 0.18, 'sawtooth', 0.14, 180); noiseBurst(0.25, 2000, 0.16, 'highpass'); break;
    case 'scare': noiseBurst(0.18, 800, 0.1); break;
    case 'catch':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, null, i * 0.09));
      noiseBurst(0.4, 900, 0.12);
      break;
    case 'quest': [784, 988, 1319].forEach((f, i) => tone(f, 0.45, 'sine', 0.14, null, i * 0.08)); break;
    case 'bell': bellToll(); break;
    case 'buy': tone(1319, 0.16, 'triangle', 0.14); tone(1760, 0.24, 'triangle', 0.12, null, 0.07); break;
    case 'travel': noiseBurst(0.5, 500, 0.08, 'lowpass'); break;
    case 'weather': noiseBurst(0.6, 400, 0.05, 'lowpass'); break;
    default: break;
  }
}
