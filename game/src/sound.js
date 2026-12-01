// Gardenkeeper sound: tiny WebAudio bleeps, synthesised at run time, no assets.
// A single AudioContext is created on the first user gesture; everything after
// that is a short oscillator blip. M toggles mute. Silence is the fallback:
// if audio is unavailable the game plays exactly the same.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function blip(freq, dur, type, vol) {
  if (!ctx || muted) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Sound never breaks the game.
  }
}

export function playPlant() { blip(520, 0.12, 'sine', 0.12); }
export function playWater() { blip(300, 0.25, 'triangle', 0.1); setTimeout(() => blip(240, 0.2, 'triangle', 0.08), 90); }
export function playHarvest() { blip(660, 0.1, 'sine', 0.14); setTimeout(() => blip(880, 0.16, 'sine', 0.14), 90); }
export function playCoin() { blip(990, 0.08, 'square', 0.05); setTimeout(() => blip(1320, 0.14, 'square', 0.05), 70); }
export function playError() { blip(160, 0.18, 'sawtooth', 0.06); }
export function playDayEnd() { blip(440, 0.15, 'sine', 0.1); setTimeout(() => blip(554, 0.15, 'sine', 0.1), 130); setTimeout(() => blip(659, 0.25, 'sine', 0.1), 260); }
