// config.js — Constants, grid positions, and scoring for Bot Bash

export const ROUND_DURATION = 45;
export const WIN_SCORE_THRESHOLD = 700;

export const ARENA_HALF_EXTENT = 7.5;
export const BOT_BASH_ACCENT = 0xf43f5e;
export const WARN_AMBER = 0xf59e0b;
export const STANDARD_CYAN = 0x38bdf8;
export const HEAVY_GOLD = 0xfacc15;

export const SOCKET_COORDS = [
  [-3.2, -3.2], [0.0, -3.2], [3.2, -3.2],
  [-3.2,  0.0], [0.0,  0.0], [3.2,  0.0],
  [-3.2,  3.2], [0.0,  3.2], [3.2,  3.2],
];

// Deterministic socket activation pattern (indices into SOCKET_COORDS)
export const SPAWN_PATTERN = [4, 1, 7, 3, 5, 0, 8, 2, 6, 4, 1, 5, 7, 3, 0, 2, 8, 6];
