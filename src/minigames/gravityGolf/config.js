// config.js — 3-hole course definitions, lie radius, cup capture, and scoring for Gravity Golf

export const GOLF_ACCENT = 0x84cc16; // Lime green neon
export const CUP_GREEN = 0x22c55e;
export const LIE_CYAN = 0x38bdf8;

export const COURSE_HALF_W = 8.5;
export const COURSE_HALF_D = 13.0;
export const WALL_HEIGHT = 1.1;

export const BALL_RADIUS = 0.24;
export const LIE_RADIUS = 2.0; // Max carry radius around recorded lie
export const CUP_CAPTURE_RADIUS = 0.72;
export const MAX_SETTLE_WAIT = 5.0;
export const TOTAL_PAR = 8;

export const HOLES = [
  {
    id: 1,
    name: 'Hole 1: Straight Drive',
    par: 2,
    tee: { x: 0, y: 0, z: 9.2 },
    playerSpawn: { x: 0, y: 0, z: 10.6 },
    cup: { x: 0, y: 0, z: -8.5 },
    obstacles: [
      // Center bumper block
      { x: 0, y: 0, z: 0, w: 2.8, h: 0.9, d: 1.2 },
    ],
    platforms: [],
  },
  {
    id: 2,
    name: 'Hole 2: Bank & Elevated Green',
    par: 3,
    tee: { x: -4.2, y: 0, z: 9.2 },
    playerSpawn: { x: -4.2, y: 0, z: 10.6 },
    cup: { x: 4.0, y: 0.75, z: -8.2 },
    obstacles: [
      // Mid-course deflector wall
      { x: -1.8, y: 0, z: 1.2, w: 3.4, h: 1.0, d: 1.0 },
      { x: 3.5, y: 0, z: 2.5, w: 2.4, h: 1.0, d: 1.0 },
    ],
    platforms: [
      // Elevated green plateau at NE
      { x: 4.0, y: 0, z: -8.2, w: 5.6, h: 0.75, d: 5.2 },
      // Step-up ramp approach
      { x: 0.6, y: 0, z: -7.5, w: 1.6, h: 0.38, d: 2.6 },
    ],
  },
  {
    id: 3,
    name: 'Hole 3: Chicane Gauntlet',
    par: 3,
    tee: { x: 0, y: 0, z: 9.8 },
    playerSpawn: { x: 0, y: 0, z: 11.2 },
    cup: { x: 0, y: 0, z: -9.5 },
    obstacles: [
      { x: -2.4, y: 0, z: 3.6, w: 5.2, h: 1.15, d: 1.1 },
      { x: 2.4, y: 0, z: -1.2, w: 5.2, h: 1.15, d: 1.1 },
      { x: 0, y: 0, z: -5.5, w: 2.4, h: 0.85, d: 1.0 },
    ],
    platforms: [],
  },
];
