// config.js — Layout, pad definitions, timing windows, and beat chart for Beat Circuit

export const BEAT_ACCENT = 0xc026d3;
export const ARENA_HALF_SIZE = 8;
export const WALL_HEIGHT = 3.2;

export const BPM = 90;
export const BEAT_INTERVAL = 60 / BPM; // 0.6667s per beat
export const COUNTDOWN_BEATS = 3;
export const LEAD_IN_SECONDS = COUNTDOWN_BEATS * BEAT_INTERVAL; // 2.0s lead-in

export const PERFECT_WINDOW = 0.14; // ±140ms
export const GOOD_WINDOW = 0.28; // ±280ms
export const WIN_SCORE_THRESHOLD = 900;

export const PAD_DEFS = [
  { id: 'N', label: 'NORTH', x: 0, z: -2.2, color: 0x38bdf8, rotY: 0 },
  { id: 'E', label: 'EAST', x: 2.2, z: 0, color: 0xec4899, rotY: -Math.PI / 2 },
  { id: 'S', label: 'SOUTH', x: 0, z: 2.2, color: 0xf59e0b, rotY: Math.PI },
  { id: 'W', label: 'WEST', x: -2.2, z: 0, color: 0xa855f7, rotY: Math.PI / 2 },
];

// Deterministic 20-cue chart; consecutive cues always target different pads so movement is required
const CHART_SEQUENCE = [
  'N', 'E', 'S', 'W',
  'N', 'S', 'E', 'W',
  'S', 'N', 'W', 'E',
  'N', 'E', 'W', 'S',
  'E', 'N', 'S', 'N',
];

export function buildBeatChart() {
  const cues = [];
  for (let i = 0; i < CHART_SEQUENCE.length; i++) {
    // Each cue lands every 2 beats (1.333s) after the 3-beat countdown
    const beatTime = LEAD_IN_SECONDS + (i + 1) * (BEAT_INTERVAL * 2);
    cues.push({
      index: i,
      padId: CHART_SEQUENCE[i],
      targetTime: beatTime,
      resolved: false,
      rating: null,
    });
  }
  return cues;
}
