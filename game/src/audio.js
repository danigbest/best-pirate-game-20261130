// Tiny synthesized sound effects (WebAudio, no audio files, no network).
// Everything is generated: a cannon boom is filtered noise plus a low thump,
// a splash is band-passed noise, a coin is two bright sine pings.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function noiseBuffer(duration) {
  const len = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function playNoise(duration, filterFreq, gain, type = 'lowpass') {
  if (!ctx || muted) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(duration);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start();
  src.stop(ctx.currentTime + duration);
}

function playTone(freq, duration, gain, type = 'sine', slideTo = null) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(g).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export const sfx = {
  cannon() {
    playNoise(0.5, 320, 0.5);
    playTone(90, 0.35, 0.4, 'sine', 40);
  },
  splash() {
    playNoise(0.35, 900, 0.22, 'bandpass');
  },
  hit() {
    playNoise(0.18, 500, 0.35);
    playTone(180, 0.12, 0.2, 'square', 90);
  },
  coin() {
    playTone(880, 0.09, 0.16);
    setTimeout(() => playTone(1318, 0.14, 0.16), 70);
  },
  sink() {
    playNoise(0.9, 240, 0.35);
    playTone(140, 0.8, 0.25, 'sine', 45);
  },
  repair() {
    playTone(523, 0.1, 0.14);
    setTimeout(() => playTone(784, 0.16, 0.14), 90);
  },
};
