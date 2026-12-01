// config.js — Constants, bin definitions, and package types for Factory Frenzy

export const ROUND_DURATION = 60;
export const WIN_SCORE_THRESHOLD = 600;
export const MAX_ACTIVE_PACKAGES = 6;

export const BELT_Y = 0.40;
export const BELT_Z = -3.8;
export const BELT_START_X = -6.6;
export const BELT_END_X = 6.7;

export const HALL_BOUNDS = {
  minX: -10.5,
  maxX: 10.5,
  minZ: -8.5,
  maxZ: 8.5,
};

export const PACKAGE_TYPES = [
  {
    id: 'cube',
    label: 'Alpha Cube',
    colorHex: '#38bdf8',
    colorInt: 0x38bdf8,
    halfHeight: 0.24,
    radius: 0.24,
  },
  {
    id: 'cylinder',
    label: 'Beta Cylinder',
    colorHex: '#ec4899',
    colorInt: 0xec4899,
    halfHeight: 0.26,
    radius: 0.24,
  },
  {
    id: 'prism',
    label: 'Gamma Prism',
    colorHex: '#22c55e',
    colorInt: 0x22c55e,
    halfHeight: 0.28,
    radius: 0.26,
  },
];

export const BIN_LAYOUTS = [
  {
    typeId: 'cube',
    label: 'Alpha Cube Bin',
    colorHex: '#38bdf8',
    colorInt: 0x38bdf8,
    x: -5.2,
    z: 3.4,
  },
  {
    typeId: 'cylinder',
    label: 'Beta Cylinder Bin',
    colorHex: '#ec4899',
    colorInt: 0xec4899,
    x: 0.0,
    z: 3.4,
  },
  {
    typeId: 'prism',
    label: 'Gamma Prism Bin',
    colorHex: '#22c55e',
    colorInt: 0x22c55e,
    x: 5.2,
    z: 3.4,
  },
];
