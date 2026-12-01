// config.js — Rampage demolition yard layout, target classes, slam zones, and scoring constants

export const ACCENT_AMBER = 0xf59e0b;
export const ACCENT_ORANGE = 0xf97316;
export const ACCENT_CYAN = 0x22d3ee;
export const ACCENT_RED = 0xef4444;
export const ACCENT_GREEN = 0x22c55e;

export const ROUND_DURATION = 60.0;
export const COUNTDOWN_DURATION = 2.4;
export const WIN_SCORE_THRESHOLD = 1800;
export const COMBO_WINDOW = 3.6;
export const REINFORCED_TIME_BONUS = 2.0;
export const CLEAR_TIME_BONUS_PER_SEC = 20;
export const MAX_DEBRIS_PIECES = 36;

export const ARENA = {
  minX: -13.5,
  maxX: 13.5,
  minZ: -13.5,
  maxZ: 13.5,
  wallHeight: 6.5,
};

export const SCORE_VALUES = {
  fragile: 100,
  cluster: 150,
  reinforced: 250,
  distant: 200,
};

// Interior partition bulkheads (provide aisles + genuine wall occlusion for attack checks)
export const WALL_SEGMENTS = [
  { id: 'bulkhead-west', x: -4.6, z: 0.2, w: 0.7, h: 3.6, d: 5.0 },
  { id: 'bulkhead-east', x: 4.6, z: 0.2, w: 0.7, h: 3.6, d: 5.0 },
];

// Elevated racks / platforms for distant targets (throwable or jump-accessible)
export const ELEVATED_PLATFORMS = [
  { id: 'rack-sw', x: -10.4, z: 7.4, w: 2.8, h: 2.1, d: 2.2 },
  { id: 'rack-se', x: 10.4, z: 7.4, w: 2.8, h: 2.1, d: 2.2 },
  { id: 'rack-nw', x: -5.4, z: -11.4, w: 2.8, h: 2.35, d: 2.0 },
  { id: 'rack-ne', x: 5.4, z: -11.4, w: 2.8, h: 2.35, d: 2.0 },
];

// Low step blocks beside slam zones & racks so players can climb or launch into slams easily
export const STEP_BLOCKS = [
  { x: -10.4, y: 0.45, z: 5.4, w: 1.5, h: 0.9, d: 1.3 },
  { x: 10.4, y: 0.45, z: 5.4, w: 1.5, h: 0.9, d: 1.3 },
];

// 24 authored destructible targets across 4 classes
export const TARGET_DEFS = [
  // 1. Fragile Crates (8 targets, 1 HP, 100 pts) — ideal for Punch 1-2-3 & Dash combos
  { id: 'frag-1', kind: 'fragile', x: -1.35, y: 0.46, z: 4.8, radius: 0.54, halfH: 0.46, hp: 1 },
  { id: 'frag-2', kind: 'fragile', x: 1.35, y: 0.46, z: 4.8, radius: 0.54, halfH: 0.46, hp: 1 },
  { id: 'frag-3', kind: 'fragile', x: -2.2, y: 0.46, z: 0.4, radius: 0.54, halfH: 0.46, hp: 1 },
  { id: 'frag-4', kind: 'fragile', x: 2.2, y: 0.46, z: 0.4, radius: 0.54, halfH: 0.46, hp: 1 },
  { id: 'frag-5', kind: 'fragile', x: -10.6, y: 0.46, z: 0.2, radius: 0.54, halfH: 0.46, hp: 1 },
  { id: 'frag-6', kind: 'fragile', x: 10.6, y: 0.46, z: 0.2, radius: 0.54, halfH: 0.46, hp: 1 },
  { id: 'frag-7', kind: 'fragile', x: -9.5, y: 0.46, z: -10.5, radius: 0.54, halfH: 0.46, hp: 1 },
  { id: 'frag-8', kind: 'fragile', x: 9.5, y: 0.46, z: -10.5, radius: 0.54, halfH: 0.46, hp: 1 },

  // 2. Glass Energy Tank Clusters (9 targets in 3 tight triangles, 1 HP, 150 pts) — Spin Kick sweeps!
  // West Bay Cluster
  { id: 'clus-w1', kind: 'cluster', x: -8.2, y: 0.55, z: 2.0, radius: 0.46, halfH: 0.55, hp: 1 },
  { id: 'clus-w2', kind: 'cluster', x: -9.2, y: 0.55, z: 3.1, radius: 0.46, halfH: 0.55, hp: 1 },
  { id: 'clus-w3', kind: 'cluster', x: -7.2, y: 0.55, z: 3.1, radius: 0.46, halfH: 0.55, hp: 1 },
  // East Bay Cluster
  { id: 'clus-e1', kind: 'cluster', x: 8.2, y: 0.55, z: 2.0, radius: 0.46, halfH: 0.55, hp: 1 },
  { id: 'clus-e2', kind: 'cluster', x: 7.2, y: 0.55, z: 3.1, radius: 0.46, halfH: 0.55, hp: 1 },
  { id: 'clus-e3', kind: 'cluster', x: 9.2, y: 0.55, z: 3.1, radius: 0.46, halfH: 0.55, hp: 1 },
  // North Center Cluster
  { id: 'clus-n1', kind: 'cluster', x: 0.0, y: 0.55, z: -9.2, radius: 0.46, halfH: 0.55, hp: 1 },
  { id: 'clus-n2', kind: 'cluster', x: -1.1, y: 0.55, z: -8.1, radius: 0.46, halfH: 0.55, hp: 1 },
  { id: 'clus-n3', kind: 'cluster', x: 1.1, y: 0.55, z: -8.1, radius: 0.46, halfH: 0.55, hp: 1 },

  // 3. Reinforced Slam-Zone Cores (3 targets, 3 HP / 1-hit Ground Slam, 250 pts + 2s bonus)
  { id: 'reinf-c', kind: 'reinforced', x: 0.0, y: 0.62, z: -4.2, radius: 0.66, halfH: 0.62, hp: 3 },
  { id: 'reinf-w', kind: 'reinforced', x: -8.5, y: 0.62, z: -6.2, radius: 0.66, halfH: 0.62, hp: 3 },
  { id: 'reinf-e', kind: 'reinforced', x: 8.5, y: 0.62, z: -6.2, radius: 0.66, halfH: 0.62, hp: 3 },

  // 4. Distant / Elevated Shelf Targets (4 targets, 1 HP, 200 pts) — hit by throwing scrap cubes!
  { id: 'dist-sw', kind: 'distant', x: -10.4, y: 2.62, z: 7.4, radius: 0.56, halfH: 0.52, hp: 1 },
  { id: 'dist-se', kind: 'distant', x: 10.4, y: 2.62, z: 7.4, radius: 0.56, halfH: 0.52, hp: 1 },
  { id: 'dist-nw', kind: 'distant', x: -5.4, y: 2.87, z: -11.4, radius: 0.56, halfH: 0.52, hp: 1 },
  { id: 'dist-ne', kind: 'distant', x: 5.4, y: 2.87, z: -11.4, radius: 0.56, halfH: 0.52, hp: 1 },
];

// Throwable Scrap Cubes (light 1-handed) & Heavy Physics Crates (2-handed / knockback bowling)
export const THROWABLE_SPAWNS = [
  { x: -3.0, y: 0.25, z: 7.5 },
  { x: 3.0, y: 0.25, z: 7.5 },
  { x: -6.2, y: 0.25, z: 6.4 },
  { x: 6.2, y: 0.25, z: 6.4 },
  { x: -3.2, y: 0.25, z: -6.4 },
  { x: 3.2, y: 0.25, z: -6.4 },
];

export const HEAVY_CRATE_SPAWNS = [
  { x: 0.0, y: 0.36, z: 6.8 },
  { x: -6.8, y: 0.36, z: -2.2 },
  { x: 6.8, y: 0.36, z: -2.2 },
];
