import { LAYOUTS } from './layouts.js';

export const SHOTS_PER_LAYOUT = 5;
export const TOTAL_LAYOUTS = LAYOUTS.length;
export const LAUNCH_Z_MIN = 4.4;
export const LAUNCH_Z_MAX = 11.4;
export const LAUNCH_X_LIMIT = 7.4;
export const RANGE_Z_MIN = -16.5;
export const DISPENSER_SLOTS = [
  { kind: 'orb', label: 'Energy Orb (Fast)', x: -2.4, z: 8.4, isHeavy: false, isExplosive: false, color: 0x38bdf8 },
  { kind: 'crate', label: 'Heavy Crate (Impact)', x: 0.0, z: 8.4, isHeavy: true, isExplosive: false, color: 0xf97316 },
  { kind: 'canister', label: 'Blast Canister (AOE)', x: 2.4, z: 8.4, isHeavy: false, isExplosive: true, color: 0xef4444 },
];
