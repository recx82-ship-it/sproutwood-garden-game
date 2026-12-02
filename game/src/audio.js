// Sproutwood: tiny synthesized sounds, no audio files. One job: turn game
// events into short WebAudio tones, and stay silent when muted or unstarted.

let audioContext = null;

function context() {
  if (audioContext) return audioContext;
  const AC = window.AudioContext ?? window.webkitAudioContext;
  if (!AC) return null;
  audioContext = new AC();
  return audioContext;
}

function tone(freq, dur, type, vol, when = 0) {
  const ctx = context();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const start = ctx.currentTime + when;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(vol, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function noise(dur, vol) {
  const ctx = context();
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1200;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

/** Unlock audio on the first user gesture; browsers block it before then. */
export function unlockAudio() {
  const ctx = context();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

export const sounds = {
  plant(muted) { if (!muted) tone(320, 0.12, 'sine', 0.12); },
  water(muted) { if (!muted) noise(0.35, 0.1); },
  harvest(muted) {
    if (muted) return;
    tone(523, 0.12, 'triangle', 0.12);
    tone(659, 0.12, 'triangle', 0.12, 0.08);
    tone(784, 0.2, 'triangle', 0.12, 0.16);
  },
  coin(muted) { if (!muted) tone(988, 0.1, 'square', 0.05); },
  day(muted) {
    if (muted) return;
    tone(392, 0.14, 'sine', 0.1);
    tone(523, 0.2, 'sine', 0.1, 0.12);
  },
  error(muted) { if (!muted) tone(160, 0.15, 'sawtooth', 0.06); },
};
