// audio.js — tiny WebAudio blips, no audio files. Starts on first user gesture.

let ctx = null;
function ensureContext() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.12, type = 'sine', gain = 0.08, delay = 0, slideTo = null) {
  const ac = ensureContext();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  play: () => { tone(520, 0.1, 'triangle', 0.07); tone(780, 0.12, 'triangle', 0.06, 0.06); },
  splash: () => tone(900, 0.28, 'sine', 0.09, 0, 240),
  foam: () => tone(420, 0.2, 'sine', 0.07, 0, 760),
  rain: () => { tone(1100, 0.3, 'sine', 0.05, 0, 500); tone(900, 0.3, 'sine', 0.04, 0.08, 420); },
  rescue: () => [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.08, i * 0.09)),
  perfect: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.09, i * 0.1)),
  fire: () => tone(160, 0.3, 'sawtooth', 0.05, 0, 90),
  counter: () => { tone(880, 0.1, 'square', 0.04); tone(1175, 0.16, 'square', 0.04, 0.08); },
  error: () => tone(220, 0.16, 'square', 0.05, 0, 180),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.24, 'triangle', 0.09, i * 0.13)),
  loss: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, i * 0.16)),
  draft: () => [659, 880, 1109].forEach((f, i) => tone(f, 0.16, 'triangle', 0.08, i * 0.09)),
};
