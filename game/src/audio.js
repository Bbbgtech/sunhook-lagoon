// Sunhook Lagoon: synthesized WebAudio sounds. No audio files, no network.
// Gentle water loop, cast whoosh, plop, bite blip, reel clicks, catch chime.

let ctx = null;
let master = null;
let enabled = true;
let waterNodes = null;

export function setSoundEnabled(on) {
  enabled = on;
  if (master) master.gain.value = on ? 0.9 : 0;
}

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = enabled ? 0.9 : 0;
  master.connect(ctx.destination);
  startWater();
  return ctx;
}

export function unlockAudio() { ensure(); }

function startWater() {
  // Filtered noise, slowly breathing, reads as lagoon water.
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 520;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
  waterNodes = { src, gain };
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, freq, vol, type = 'bandpass') {
  if (!ensure()) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = freq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start();
}

export const sfx = {
  cast()    { noiseBurst(0.35, 1400, 0.12); tone(520, 0.3, 'sine', 0.05, 980); },
  plop()    { tone(340, 0.18, 'sine', 0.18, 90); noiseBurst(0.12, 700, 0.08, 'lowpass'); },
  nibble()  { tone(880, 0.07, 'triangle', 0.08); },
  bite()    { tone(1180, 0.12, 'square', 0.10); tone(1560, 0.16, 'square', 0.10, null, 0.09); noiseBurst(0.2, 900, 0.14); },
  hook()    { tone(660, 0.14, 'triangle', 0.16, 990); noiseBurst(0.25, 1100, 0.16); },
  reelTick(){ tone(2100, 0.03, 'square', 0.025); },
  splash(big = false) { noiseBurst(big ? 0.5 : 0.28, big ? 650 : 900, big ? 0.22 : 0.13, 'lowpass'); },
  snap()    { noiseBurst(0.08, 3200, 0.2, 'highpass'); tone(220, 0.4, 'sawtooth', 0.08, 70); },
  escape()  { tone(520, 0.45, 'sine', 0.12, 180); },
  caught(rarity) {
    const base = rarity === 'Legendary' || rarity === 'Epic' ? 523 : 440;
    [0, 4, 7, 12].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.34, 'triangle', 0.15, null, i * 0.09));
    noiseBurst(0.4, 800, 0.12, 'lowpass');
  },
  coin()    { tone(1320, 0.09, 'square', 0.07); tone(1760, 0.16, 'square', 0.07, null, 0.07); },
  buy()     { tone(784, 0.12, 'triangle', 0.14); tone(1046, 0.2, 'triangle', 0.14, null, 0.1); },
  denied()  { tone(196, 0.22, 'square', 0.08); },
  click()   { tone(740, 0.05, 'triangle', 0.06); },
};
