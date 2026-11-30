// config.js — Overdrive 3-lane runner constants, tuning, and authored course layout

export const LANES = [-2.2, 0, 2.2];
export const TRACK_HALF_WIDTH = 3.85;
export const COURSE_LENGTH = 780; // Rave runs from z = 0 to z = -780

export const BASE_SPEED = 12.2;
export const MAX_BASE_SPEED = 15.8;
export const BOOST_BONUS_SPEED = 4.4;
export const BOOST_DURATION = 1.65;
export const HIT_PENALTY_SPEED = 7.0;

export const MAX_SHIELDS = 3;
export const INVULN_DURATION = 1.4;
export const COUNTDOWN_DURATION = 2.4;

export const OVERDRIVE_PLAYER_HEIGHT = 1.65;
export const OVERDRIVE_ROLL_HEIGHT = 0.72;
export const OVERDRIVE_ROLL_DURATION = 0.56;
export const OVERDRIVE_JUMP_VELOCITY = 8.4;
export const OVERDRIVE_DOUBLE_JUMP_VELOCITY = 7.4;
export const OVERDRIVE_GRAVITY = -23.5;

export const ACCENT_GREEN = 0x22c55e;
export const ACCENT_ORANGE = 0xf97316;
export const ACCENT_CYAN = 0x22d3ee;
export const ACCENT_RED = 0xef4444;

// Authored obstacle, gap, boost, and token patterns along -Z.
// Every pattern guarantees at least one valid, reachable path.
// Types:
//   barrier : low obstacle (height 0.85) — jump over or switch lane
//   crate   : tall obstacle (height 2.1) — switch lane
//   beam    : overhead laser gate (minY 0.88..2.35) — roll under or switch lane
//   gap     : floor pit (depth 4.2) — jump over or take a non-gap lane
//   boost   : speed pad on floor
//   token   : collectible energy spark
export const COURSE_ELEMENTS = [
  // --- Sector 1: Warm-up (z = -28 to -160) ---
  { type: 'token', lane: 1, z: -20, y: 0.65 },
  { type: 'token', lane: 1, z: -24, y: 0.65 },
  { type: 'barrier', lane: 1, z: -34 },
  { type: 'token', lane: 1, z: -34, y: 1.65 }, // jump reward

  { type: 'crate', lane: 0, z: -52 },
  { type: 'token', lane: 2, z: -52, y: 0.65 },

  { type: 'crate', lane: 2, z: -70 },
  { type: 'boost', lane: 0, z: -70 },
  { type: 'token', lane: 0, z: -76, y: 0.65 },
  { type: 'token', lane: 0, z: -80, y: 0.65 },

  { type: 'beam', lane: 1, z: -96 },
  { type: 'token', lane: 1, z: -96, y: 0.48 }, // roll reward

  { type: 'barrier', lane: 0, z: -116 },
  { type: 'barrier', lane: 2, z: -116 },
  { type: 'token', lane: 1, z: -116, y: 0.65 },

  { type: 'gap', lanes: [0, 2], z: -138, length: 4.2 },
  { type: 'token', lane: 1, z: -138, y: 0.65 },

  { type: 'crate', lane: 1, z: -158 },
  { type: 'beam', lane: 0, z: -158 },
  { type: 'token', lane: 0, z: -158, y: 0.48 },

  // --- Sector 2: Conveyor & Laser Transit (z = -175 to -440) ---
  { type: 'gap', lanes: [0, 1, 2], z: -182, length: 4.0 },
  { type: 'token', lane: 1, z: -182, y: 1.55 },

  { type: 'crate', lane: 0, z: -204 },
  { type: 'crate', lane: 1, z: -204 },
  { type: 'boost', lane: 2, z: -204 },
  { type: 'token', lane: 2, z: -210, y: 0.65 },

  { type: 'beam', lane: 1, z: -228 },
  { type: 'beam', lane: 2, z: -228 },
  { type: 'token', lane: 1, z: -228, y: 0.48 },

  { type: 'barrier', lane: 1, z: -248 },
  { type: 'crate', lane: 2, z: -248 },
  { type: 'token', lane: 1, z: -248, y: 1.65 },

  { type: 'crate', lane: 0, z: -268 },
  { type: 'barrier', lane: 1, z: -272 },
  { type: 'crate', lane: 2, z: -276 },
  { type: 'token', lane: 0, z: -276, y: 0.65 },

  { type: 'gap', lanes: [1, 2], z: -298, length: 4.4 },
  { type: 'boost', lane: 0, z: -294 },
  { type: 'token', lane: 0, z: -300, y: 0.65 },

  { type: 'beam', lane: 0, z: -322 },
  { type: 'crate', lane: 1, z: -322 },
  { type: 'barrier', lane: 2, z: -322 },
  { type: 'token', lane: 0, z: -322, y: 0.48 },

  { type: 'barrier', lane: 0, z: -344 },
  { type: 'barrier', lane: 1, z: -344 },
  { type: 'barrier', lane: 2, z: -344 },
  { type: 'token', lane: 1, z: -344, y: 1.65 },

  { type: 'gap', lanes: [0, 1, 2], z: -368, length: 4.4 },
  { type: 'token', lane: 2, z: -368, y: 1.55 },

  { type: 'crate', lane: 1, z: -392 },
  { type: 'crate', lane: 2, z: -392 },
  { type: 'token', lane: 0, z: -392, y: 0.65 },

  { type: 'beam', lane: 0, z: -414 },
  { type: 'beam', lane: 1, z: -414 },
  { type: 'beam', lane: 2, z: -414 },
  { type: 'token', lane: 1, z: -414, y: 0.48 },

  { type: 'boost', lane: 1, z: -436 },
  { type: 'token', lane: 1, z: -442, y: 0.65 },
  { type: 'token', lane: 1, z: -446, y: 0.65 },

  // --- Sector 3: High-Speed Overdrive (z = -460 to -755) ---
  { type: 'crate', lane: 0, z: -466 },
  { type: 'beam', lane: 1, z: -466 },
  { type: 'crate', lane: 2, z: -466 },
  { type: 'token', lane: 1, z: -466, y: 0.48 },

  { type: 'gap', lanes: [0, 2], z: -490, length: 4.4 },
  { type: 'barrier', lane: 1, z: -492 },
  { type: 'token', lane: 1, z: -492, y: 1.65 },

  { type: 'crate', lane: 1, z: -514 },
  { type: 'crate', lane: 2, z: -514 },
  { type: 'boost', lane: 0, z: -514 },

  { type: 'barrier', lane: 0, z: -536 },
  { type: 'crate', lane: 1, z: -536 },
  { type: 'beam', lane: 2, z: -536 },
  { type: 'token', lane: 2, z: -536, y: 0.48 },

  { type: 'gap', lanes: [0, 1, 2], z: -560, length: 4.5 },
  { type: 'token', lane: 0, z: -560, y: 1.55 },

  { type: 'crate', lane: 0, z: -582 },
  { type: 'crate', lane: 1, z: -582 },
  { type: 'token', lane: 2, z: -582, y: 0.65 },

  { type: 'beam', lane: 0, z: -602 },
  { type: 'barrier', lane: 1, z: -602 },
  { type: 'crate', lane: 2, z: -602 },
  { type: 'token', lane: 0, z: -602, y: 0.48 },

  { type: 'gap', lanes: [0, 1], z: -626, length: 4.5 },
  { type: 'boost', lane: 2, z: -620 },
  { type: 'token', lane: 2, z: -626, y: 0.65 },

  { type: 'barrier', lane: 0, z: -648 },
  { type: 'barrier', lane: 1, z: -648 },
  { type: 'barrier', lane: 2, z: -648 },
  { type: 'token', lane: 1, z: -648, y: 1.65 },

  { type: 'crate', lane: 0, z: -670 },
  { type: 'beam', lane: 1, z: -670 },
  { type: 'beam', lane: 2, z: -670 },
  { type: 'token', lane: 1, z: -670, y: 0.48 },

  { type: 'gap', lanes: [0, 1, 2], z: -694, length: 4.5 },
  { type: 'token', lane: 1, z: -694, y: 1.55 },

  { type: 'boost', lane: 1, z: -714 },
  { type: 'crate', lane: 0, z: -726 },
  { type: 'crate', lane: 2, z: -726 },
  { type: 'token', lane: 1, z: -726, y: 0.65 },
  { type: 'token', lane: 1, z: -732, y: 0.65 },

  { type: 'beam', lane: 0, z: -748 },
  { type: 'beam', lane: 1, z: -748 },
  { type: 'beam', lane: 2, z: -748 },
  { type: 'token', lane: 1, z: -748, y: 0.48 },
];
