// config.js — Layout, cover geometry, patrol routes, scanner tuning, and constants for Ghost Protocol

export const GHOST_ACCENT = 0x6366f1;
export const SCAN_CYAN = 0x38bdf8;
export const WARN_AMBER = 0xf59e0b;
export const ALARM_RED = 0xef4444;
export const SAFE_GREEN = 0x22c55e;

export const ARENA_HALF_W = 12;
export const ARENA_HALF_D = 13;
export const WALL_HEIGHT = 4.2;

export const SPAWN_POS = { x: 0, y: 0, z: 10.6 };
export const EXTRACTION_POS = { x: 0, y: 0, z: 8.2 };
export const OVERRIDE_TERMINAL_POS = { x: 0, y: 0, z: 2.3 };
export const OVERRIDE_DURATION = 8.0;
export const OVERRIDE_COOLDOWN = 14.0;

export const DETECT_FILL_RATE = 85; // % per second when exposed
export const DETECT_DECAY_RATE = 45; // % per second when hidden
export const DETECT_HOLD_TIME = 0.25; // seconds before meter starts decaying

// Tall cover blocks (h >= 2.0m) that physically block Rave AND occlude scanner raycasts
export const COVER_BLOCKS = [
  // South spawn cover wall (protects extraction & spawn)
  { x: 0, z: 4.0, w: 3.6, d: 1.4, h: 2.2, kind: 'pillar' },
  { x: -6.2, z: 5.0, w: 2.2, d: 2.2, h: 2.2, kind: 'crate' },
  { x: 6.2, z: 5.0, w: 2.2, d: 2.2, h: 2.2, kind: 'crate' },

  // Mid-warehouse stealth cover crates
  { x: -4.2, z: 0.2, w: 2.2, d: 2.2, h: 2.2, kind: 'crate' },
  { x: 4.2, z: 0.2, w: 2.2, d: 2.2, h: 2.2, kind: 'crate' },
  { x: -9.0, z: -0.5, w: 2.0, d: 2.4, h: 2.4, kind: 'pillar' },
  { x: 9.0, z: -0.5, w: 2.0, d: 2.4, h: 2.4, kind: 'pillar' },

  // Central divider & north cover alcoves
  { x: 0, z: -3.2, w: 2.6, d: 2.6, h: 2.6, kind: 'pillar' },
  { x: -5.2, z: -6.0, w: 2.2, d: 2.2, h: 2.2, kind: 'crate' },
  { x: 5.2, z: -6.0, w: 2.2, d: 2.2, h: 2.2, kind: 'crate' },
  { x: -8.8, z: -5.8, w: 1.8, d: 1.8, h: 2.1, kind: 'crate' },
  { x: 8.8, z: -5.8, w: 1.8, d: 1.8, h: 2.1, kind: 'crate' },

  // North-wing cover near energy cells
  { x: -4.5, z: -10.2, w: 2.0, d: 1.6, h: 2.2, kind: 'pillar' },
  { x: 4.5, z: -10.2, w: 2.0, d: 1.6, h: 2.2, kind: 'pillar' },
];

export const CELL_DEFS = [
  {
    id: 'alpha',
    label: 'Energy Cell Alpha',
    color: 0x38bdf8,
    x: -9.2,
    y: 0.95,
    z: -10.2,
  },
  {
    id: 'beta',
    label: 'Energy Cell Beta',
    color: 0xa855f7,
    x: 9.2,
    y: 0.95,
    z: -10.2,
  },
];

export const DRONE_DEFS = [
  {
    id: 'drone-west',
    speed: 2.6,
    range: 7.4,
    halfAngle: Math.PI / 7,
    pitchDown: 0.28,
    hoverY: 2.05,
    waypoints: [
      { x: -7.5, z: 2.4 },
      { x: -2.2, z: 2.4 },
      { x: -2.2, z: -8.2 },
      { x: -7.5, z: -8.2 },
    ],
  },
  {
    id: 'drone-east',
    speed: 2.6,
    range: 7.4,
    halfAngle: Math.PI / 7,
    pitchDown: 0.28,
    hoverY: 2.05,
    waypoints: [
      { x: 7.5, z: -8.2 },
      { x: 2.2, z: -8.2 },
      { x: 2.2, z: 2.4 },
      { x: 7.5, z: 2.4 },
    ],
  },
];

export const CAMERA_DEFS = [
  {
    id: 'cam-north',
    x: 0,
    y: 3.1,
    z: -12.3,
    baseYaw: 0, // faces +Z (South into warehouse)
    sweepAmp: 0.65,
    sweepSpeed: 0.75,
    pitchDown: 0.34,
    range: 8.6,
    halfAngle: Math.PI / 8,
  },
  {
    id: 'cam-center',
    x: 0,
    y: 2.75,
    z: -1.8,
    baseYaw: 0, // faces +Z toward mid-lane
    sweepAmp: 0.72,
    sweepSpeed: 0.9,
    pitchDown: 0.36,
    range: 6.8,
    halfAngle: Math.PI / 8,
  },
];
