// Mossbell Garden — tiny sounds, all WebAudio, no audio files: a blip for
// planting, a splash for watering, a chime for harvest, coins for selling.
let ctx = null;
let muted = false;

function audioCtx() {
  if (ctx === null) {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (AC === undefined) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function blip(freq, dur, type, vol, when = 0) {
  if (muted) return;
  const ac = audioCtx();
  if (ac === null) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, ac.currentTime + when);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + dur + 0.02);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

export function soundPlant() {
  blip(320, 0.12, 'triangle', 0.12);
  blip(420, 0.1, 'triangle', 0.08, 0.06);
}

export function soundWater() {
  blip(600, 0.08, 'sine', 0.1);
  blip(500, 0.08, 'sine', 0.08, 0.07);
  blip(420, 0.1, 'sine', 0.08, 0.14);
}

export function soundHarvest() {
  blip(523, 0.12, 'triangle', 0.12);
  blip(659, 0.12, 'triangle', 0.12, 0.08);
  blip(784, 0.18, 'triangle', 0.12, 0.16);
}

export function soundCoin() {
  blip(880, 0.1, 'square', 0.05);
  blip(1318, 0.16, 'square', 0.05, 0.08);
}

export function soundDay() {
  blip(392, 0.15, 'sine', 0.1);
  blip(523, 0.2, 'sine', 0.1, 0.12);
}
