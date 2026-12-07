// Backstreet Strikers — synthesized sound.
// Every sound is made with the Web Audio API: no audio files, no network.
// The crowd is filtered noise that swells on a goal; the whistle, the kick
// and the goal cheer are short oscillator and noise bursts.

let audioCtx = null;
let crowdGain = null;
let crowdSource = null;

function ensureAudio() {
  if (audioCtx) return audioCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = new AC();
  // A looped noise buffer through a low-pass filter is the crowd murmur.
  const length = audioCtx.sampleRate * 2;
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  crowdSource = audioCtx.createBufferSource();
  crowdSource.buffer = buffer;
  crowdSource.loop = true;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  crowdGain = audioCtx.createGain();
  crowdGain.gain.value = 0.015;
  crowdSource.connect(filter).connect(crowdGain).connect(audioCtx.destination);
  crowdSource.start();
  return audioCtx;
}

// Call from a user gesture (kickoff, a click) so the browser allows sound.
export function unlockAudio() {
  const ctx = ensureAudio();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

// The crowd's volume follows the match's excitement, 0..1.
export function setCrowdLevel(level) {
  if (!crowdGain || !audioCtx) return;
  crowdGain.gain.setTargetAtTime(0.015 + level * 0.12, audioCtx.currentTime, 0.2);
}

function tone(freq, dur, type, vol, when = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, freq) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export function playKick() {
  noiseBurst(0.08, 0.5, 300);
  tone(140, 0.08, 'sine', 0.3);
}

export function playPass() {
  noiseBurst(0.05, 0.3, 500);
}

export function playWhistle(long = false) {
  tone(2350, long ? 0.9 : 0.25, 'square', 0.12);
  if (long) tone(2350, 0.5, 'square', 0.12, 0.5);
}

export function playGoalCheer() {
  // A rising cheer: noise swell plus a little three-note riff.
  noiseBurst(0.9, 0.5, 900);
  tone(523, 0.18, 'triangle', 0.2);
  tone(659, 0.18, 'triangle', 0.2, 0.16);
  tone(784, 0.4, 'triangle', 0.25, 0.32);
}

export function playClick() {
  tone(880, 0.05, 'sine', 0.15);
}
