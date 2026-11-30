// config.js — Deadeye target gallery constants, chamber bounds, and deterministic target waves

export const ACCENT_MAGENTA = 0xec4899;
export const ACCENT_CYAN = 0x22d3ee;
export const ACCENT_AMBER = 0xf59e0b;
export const ACCENT_CRIMSON = 0xef4444;

export const ROUND_DURATION = 45.0;
export const COUNTDOWN_DURATION = 2.4;
export const MAX_AMMO = 20;
export const WIN_SCORE_THRESHOLD = 600;
export const FIRE_COOLDOWN = 0.22;
export const MAX_RANGE = 65;

export const SCORE_VALUES = {
  static: 100,
  drone: 150,
  bonus: 200,
  decoy: -75,
};

// Mounted turret pivot & FPS camera eye position
export const TURRET_POS = { x: 0, y: 1.55, z: 8.6 };
export const CONSOLE_POS = { x: 1.55, y: 0, z: 9.1 };

// Aiming angular limits (radians)
export const YAW_LIMIT = 0.72;     // ~41 deg left/right
export const PITCH_MIN = -0.32;    // ~18 deg down
export const PITCH_MAX = 0.44;     // ~25 deg up

// Chamber dimensions
export const CHAMBER = {
  minX: -12.5,
  maxX: 12.5,
  minZ: -28.0,
  maxZ: 18.0,
  height: 10.5,
  bayMinZ: 7.5,
  bayHalfWidth: 7.5,
};

// Occluding barriers (register both raycast occluders and world colliders)
export const OCCLUDER_DEFS = [
  { id: 'occ-left-near', x: -4.2, y: 1.3, z: -0.5, w: 2.2, h: 2.6, d: 0.7, moveAmp: 0, moveSpeed: 0 },
  { id: 'occ-right-near', x: 4.2, y: 1.3, z: -0.5, w: 2.2, h: 2.6, d: 0.7, moveAmp: 0, moveSpeed: 0 },
  { id: 'occ-center-mid', x: 0.0, y: 1.5, z: -8.5, w: 2.6, h: 3.0, d: 0.8, moveAmp: 3.4, moveSpeed: 1.15, phase: 0 },
  { id: 'occ-far-gate', x: -3.2, y: 2.4, z: -16.5, w: 2.4, h: 3.6, d: 0.8, moveAmp: 3.8, moveSpeed: 0.95, phase: 1.6 },
];

// Deterministic target slots across 4 range depths
export const TARGET_SLOTS = [
  // Near-mid static bullseyes
  { id: 'slot-1', kind: 'static', x: -6.8, y: 2.2, z: -4.5, radius: 0.85 },
  { id: 'slot-2', kind: 'static', x: 0.0, y: 2.6, z: -5.0, radius: 0.82 },
  { id: 'slot-3', kind: 'static', x: 6.8, y: 2.2, z: -4.5, radius: 0.85 },

  // Mid-range moving rail drones
  { id: 'slot-4', kind: 'drone', x: -3.8, y: 3.1, z: -11.5, radius: 0.82, axis: 'x', amp: 3.6, speed: 1.6, phase: 0.0 },
  { id: 'slot-5', kind: 'drone', x: 4.0, y: 2.1, z: -12.5, radius: 0.82, axis: 'x', amp: 3.8, speed: 1.9, phase: 2.1 },
  { id: 'slot-6', kind: 'drone', x: 0.0, y: 3.4, z: -14.0, radius: 0.80, axis: 'y', amp: 1.4, speed: 2.0, phase: 1.0 },

  // Far-range static & precision bonus targets
  { id: 'slot-7', kind: 'static', x: -7.5, y: 3.5, z: -19.5, radius: 0.88 },
  { id: 'slot-8', kind: 'static', x: 7.5, y: 3.5, z: -19.5, radius: 0.88 },
  { id: 'slot-9', kind: 'bonus', x: 0.0, y: 4.5, z: -23.5, radius: 0.65, axis: 'x', amp: 5.5, speed: 2.4, phase: 0.5 },

  // Decoy hazard panels (penalty if shot)
  { id: 'slot-10', kind: 'decoy', x: -2.6, y: 2.0, z: -6.5, radius: 0.78, axis: 'x', amp: 1.8, speed: 1.3, phase: 0.7 },
  { id: 'slot-11', kind: 'decoy', x: 3.4, y: 2.9, z: -15.5, radius: 0.78, axis: 'x', amp: 2.6, speed: 1.5, phase: 2.5 },
];
