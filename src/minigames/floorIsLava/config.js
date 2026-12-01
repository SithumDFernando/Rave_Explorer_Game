// config.js — Floor Is Lava arena dimensions, tile grid constants, and wave patterns

export const GRID_SIZE = 5;
export const TILE_SIZE = 2.6;
export const TILE_HALF = TILE_SIZE * 0.5;
export const TILE_HEIGHT = 0.45;
export const TILE_SPACING = 3.1;

export const SURVIVAL_TARGET_SECONDS = 45.0;
export const GRACE_SECONDS = 3.0;
export const LAVA_SURFACE_Y = -1.85;
export const LAVA_HAZARD_Y = -1.2;

export const ARENA_WALL_BOUND = 9.3;

export const LAVA_ACCENT = 0xef4444;
export const LAVA_ORANGE = 0xf97316;
export const SAFE_TRIM_COLOR = 0x38bdf8;
export const WARN_TRIM_COLOR = 0xfef08a;

/**
 * Deterministic wave pattern generators on a 5x5 (row 0..4, col 0..4) grid.
 * Each returns true for tiles that will WARN and disappear in that wave.
 * Every pattern guarantees connected/jumpable safe tiles remain.
 */
export const WAVE_PATTERNS = [
  {
    name: 'Checkerboard A',
    shouldWarn: (r, c) => (r + c) % 2 === 0,
  },
  {
    name: 'Outer Ring',
    shouldWarn: (r, c) => r === 0 || r === 4 || c === 0 || c === 4,
  },
  {
    name: 'Inner Cross',
    shouldWarn: (r, c) => r === 2 || c === 2,
  },
  {
    name: 'Even Rows',
    shouldWarn: (r) => r % 2 === 0,
  },
  {
    name: 'Checkerboard B',
    shouldWarn: (r, c) => (r + c) % 2 === 1,
  },
  {
    name: 'Odd Columns',
    shouldWarn: (_r, c) => c % 2 === 1,
  },
  {
    name: 'Diagonal Split',
    shouldWarn: (r, c) => r === c || r + c === 4 || (r === 2 && c === 0) || (r === 2 && c === 4),
  },
  {
    name: 'Perimeter Pinch',
    shouldWarn: (r, c) => (r + c) % 2 === 0 || r === 0 || r === 4,
  },
];
