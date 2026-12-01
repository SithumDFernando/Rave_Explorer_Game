// audio.js — Web Audio API synthesized chimes for game events

let audioCtx = null;

export function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function playTone(freq, startOffset, duration, type = 'sine', gainPeak = 0.12) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime + startOffset;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playChime(kind) {
  ensureAudio();
  if (!audioCtx) return;
  if (kind === 'pickup') {
    playTone(587.33, 0.0, 0.16, 'triangle', 0.11);  // D5
    playTone(880.0, 0.07, 0.22, 'sine', 0.12);       // A5
  } else if (kind === 'deposit') {
    playTone(523.25, 0.0, 0.22, 'triangle', 0.12);   // C5
    playTone(659.25, 0.06, 0.24, 'triangle', 0.11);  // E5
    playTone(783.99, 0.12, 0.30, 'sine', 0.12);      // G5
  } else if (kind === 'victory') {
    playTone(523.25, 0.0, 0.18, 'triangle', 0.13);   // C5
    playTone(659.25, 0.10, 0.18, 'triangle', 0.13);  // E5
    playTone(783.99, 0.20, 0.20, 'triangle', 0.13);  // G5
    playTone(1046.5, 0.32, 0.55, 'sine', 0.15);      // C6
  } else if (kind === 'punch1') {
    playTone(220, 0.0, 0.09, 'sawtooth', 0.08);
    playTone(140, 0.02, 0.08, 'triangle', 0.11);
  } else if (kind === 'punch2') {
    playTone(260, 0.0, 0.11, 'sawtooth', 0.10);
    playTone(120, 0.02, 0.10, 'triangle', 0.13);
  } else if (kind === 'punch3') {
    playTone(320, 0.0, 0.14, 'sawtooth', 0.12);
    playTone(520, 0.04, 0.16, 'sine', 0.10);
    playTone(100, 0.02, 0.14, 'triangle', 0.14);
  } else if (kind === 'kick') {
    playTone(280, 0.0, 0.16, 'sine', 0.11);
    playTone(170, 0.05, 0.18, 'sawtooth', 0.09);
  } else if (kind === 'slam') {
    playTone(95, 0.0, 0.32, 'triangle', 0.18);
    playTone(58, 0.02, 0.38, 'sine', 0.20);
    playTone(190, 0.0, 0.16, 'sawtooth', 0.10);
  } else if (kind === 'shield') {
    playTone(440, 0.0, 0.14, 'sine', 0.08);
    playTone(660, 0.03, 0.18, 'triangle', 0.06);
  } else if (kind === 'dodge') {
    playTone(340, 0.0, 0.12, 'triangle', 0.09);
    playTone(210, 0.05, 0.16, 'sine', 0.10);
  } else if (kind === 'mantle') {
    playTone(330, 0.0, 0.10, 'triangle', 0.09);
    playTone(494, 0.06, 0.14, 'sine', 0.10);
  } else if (kind === 'pickupObj') {
    playTone(440, 0.0, 0.09, 'triangle', 0.09);
    playTone(620, 0.05, 0.12, 'sine', 0.10);
  } else if (kind === 'throwLight') {
    playTone(380, 0.0, 0.08, 'triangle', 0.09);
    playTone(540, 0.03, 0.11, 'sine', 0.08);
  } else if (kind === 'throwHeavy') {
    playTone(150, 0.0, 0.16, 'sawtooth', 0.10);
    playTone(240, 0.04, 0.18, 'triangle', 0.11);
  } else if (kind === 'launch') {
    playTone(280, 0.0, 0.14, 'triangle', 0.11);
    playTone(460, 0.05, 0.18, 'sine', 0.12);
    playTone(740, 0.10, 0.22, 'sine', 0.10);
  } else if (kind === 'checkpoint') {
    playTone(587.33, 0.0, 0.14, 'triangle', 0.11);
    playTone(783.99, 0.06, 0.18, 'sine', 0.12);
    playTone(1046.5, 0.12, 0.24, 'sine', 0.10);
  } else if (kind === 'fall') {
    playTone(320, 0.0, 0.14, 'triangle', 0.10);
    playTone(210, 0.08, 0.22, 'sine', 0.10);
  } else if (kind === 'bullseye') {
    playTone(659.25, 0.0, 0.10, 'triangle', 0.12);
    playTone(987.77, 0.05, 0.14, 'sine', 0.13);
    playTone(1318.5, 0.10, 0.22, 'sine', 0.12);
  } else if (kind === 'explode') {
    playTone(110, 0.0, 0.28, 'sawtooth', 0.15);
    playTone(62, 0.02, 0.34, 'triangle', 0.18);
  } else if (kind === 'powerup') {
    playTone(440.0, 0.0, 0.12, 'sine', 0.11);
    playTone(554.37, 0.06, 0.14, 'sine', 0.12);
    playTone(659.25, 0.12, 0.18, 'sine', 0.12);
    playTone(880.0, 0.18, 0.30, 'triangle', 0.14);
  } else if (kind === 'unlock') {
    playTone(523.25, 0.0, 0.12, 'triangle', 0.12);
    playTone(783.99, 0.08, 0.22, 'sine', 0.14);
    playTone(1046.5, 0.16, 0.35, 'sine', 0.15);
  } else if (kind === 'switch') {
    playTone(280, 0.0, 0.08, 'square', 0.08);
    playTone(420, 0.03, 0.10, 'triangle', 0.10);
  } else if (kind === 'denied') {
    playTone(180, 0.0, 0.14, 'sawtooth', 0.12);
    playTone(150, 0.08, 0.18, 'sawtooth', 0.13);
  } else if (kind === 'laserFire') {
    playTone(760, 0.0, 0.06, 'sawtooth', 0.09);
    playTone(320, 0.02, 0.10, 'triangle', 0.10);
  } else if (kind === 'targetHit') {
    playTone(698.46, 0.0, 0.09, 'triangle', 0.11);
    playTone(1046.5, 0.04, 0.14, 'sine', 0.12);
  } else if (kind === 'decoyHit') {
    playTone(190, 0.0, 0.14, 'sawtooth', 0.13);
    playTone(130, 0.06, 0.18, 'sawtooth', 0.13);
  } else if (kind === 'ricochet') {
    playTone(520, 0.0, 0.06, 'square', 0.06);
    playTone(390, 0.03, 0.08, 'triangle', 0.07);
  } else if (kind === 'shatter') {
    playTone(620, 0.0, 0.07, 'triangle', 0.11);
    playTone(940, 0.03, 0.09, 'sine', 0.10);
    playTone(210, 0.02, 0.14, 'sawtooth', 0.09);
  } else if (kind === 'armorHit') {
    playTone(170, 0.0, 0.09, 'square', 0.10);
    playTone(290, 0.02, 0.10, 'triangle', 0.10);
  }
}
