// config.js — Gravity Ball court dimensions, hoop definitions, and scoring rules

export const TOTAL_SHOTS = 10;
export const WIN_SCORE_THRESHOLD = 200;
export const BALL_RADIUS = 0.24;
export const BALL_SPAWN = [0, 0.26, 6.2];

export const COURT_HALF_W = 10.5;
export const COURT_HALF_D = 12.5;

export const HOOP_DEFS = [
  {
    id: 'near',
    label: 'Near Hoop',
    x: -3.6,
    y: 2.1,
    z: 0.5,
    apertureRadius: 1.05,
    points: 100,
    colorHex: '#22d3ee',
    colorInt: 0x22d3ee,
  },
  {
    id: 'far',
    label: 'Far Hoop',
    x: 0.0,
    y: 2.7,
    z: -4.0,
    apertureRadius: 1.0,
    points: 200,
    colorHex: '#f97316',
    colorInt: 0xf97316,
  },
  {
    id: 'trick',
    label: 'Trick Hoop',
    x: 3.8,
    y: 3.2,
    z: -1.8,
    apertureRadius: 0.95,
    points: 300,
    colorHex: '#ec4899',
    colorInt: 0xec4899,
  },
];
