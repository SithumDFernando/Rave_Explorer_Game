export const FALL_PLANE_Y = -4.5;
export const SKY_ACCENT = 0x38bdf8;
export const SKY_ACCENT_BRIGHT = 0x7dd3fc;
export const STATIC_PLATFORMS = [
  // Practice & Start Deck
  { x: 0.0, topY: 0.0, z: 12.5, w: 7.6, h: 0.8, d: 9.0, style: 'deck' },
  { x: -2.3, topY: 0.7, z: 13.0, w: 1.8, h: 0.7, d: 2.0, style: 'stone' }, // Practice hop

  // Section 1: Stepping Ruins -> CP1
  { x: 0.0, topY: 0.8, z: 4.4, w: 3.4, h: 0.6, d: 3.2, style: 'stone' },
  { x: -2.8, topY: 1.8, z: 0.4, w: 3.2, h: 0.6, d: 3.0, style: 'stone' },
  { x: 3.0, topY: 1.7, z: 1.0, w: 2.0, h: 0.6, d: 2.0, style: 'shortcut' }, // Advanced shortcut 1S
  { x: 1.0, topY: 2.6, z: -3.5, w: 3.8, h: 0.6, d: 3.6, style: 'checkpoint' }, // CP1

  // Section 2: Ruined Aqueduct -> CP2 + Launch Bay
  { x: 1.0, topY: 3.2, z: -8.3, w: 2.8, h: 0.5, d: 4.2, style: 'bridge' },
  { x: -2.6, topY: 4.2, z: -12.8, w: 3.2, h: 0.6, d: 3.2, style: 'stone' },
  { x: -2.6, topY: 5.2, z: -17.8, w: 3.8, h: 0.6, d: 3.8, style: 'checkpoint' }, // CP2
  { x: 0.6, topY: 5.2, z: -17.8, w: 2.6, h: 0.6, d: 2.6, style: 'launch' }, // Launch Pad 1 bay

  // Section 3: High Sky Terrace -> Moving Skyway -> CP4
  { x: 5.4, topY: 8.2, z: -17.8, w: 4.2, h: 0.6, d: 4.2, style: 'checkpoint' }, // CP3
  { x: -2.2, topY: 10.6, z: -4.0, w: 3.8, h: 0.6, d: 3.8, style: 'checkpoint' }, // CP4

  // Section 4: Sky-Bridge Gauntlet -> CP5 -> Summit
  { x: -2.2, topY: 11.2, z: 0.8, w: 2.4, h: 0.45, d: 4.2, style: 'bridge' },
  { x: -5.6, topY: 11.5, z: 0.6, w: 2.0, h: 0.5, d: 2.0, style: 'shortcut' }, // Advanced shortcut 4S
  { x: -5.2, topY: 12.0, z: 4.8, w: 2.8, h: 0.5, d: 2.8, style: 'stone' },
  { x: -5.2, topY: 12.8, z: 9.2, w: 3.8, h: 0.6, d: 3.6, style: 'checkpoint' }, // CP5 + Launch 2

  // Summit Sanctuary
  { x: -5.2, topY: 15.8, z: 16.2, w: 6.2, h: 0.8, d: 6.2, style: 'summit' },
];

export const CHECKPOINT_DEFS = [
  { index: 1, x: 1.0, y: 2.6, z: -3.5, yaw: Math.PI, triggerRadius: 1.65 },
  { index: 2, x: -2.8, y: 5.2, z: -17.8, yaw: Math.PI * 0.5, triggerRadius: 1.65 },
  { index: 3, x: 5.4, y: 8.2, z: -18.0, yaw: 0, triggerRadius: 1.8 },
  { index: 4, x: -2.2, y: 10.6, z: -4.0, yaw: 0, triggerRadius: 1.65 },
  { index: 5, x: -5.2, y: 12.8, z: 8.6, yaw: 0, triggerRadius: 1.65 },
];

export const LAUNCH_PAD_DEFS = [
  { x: 0.8, y: 5.2, z: -17.8, radius: 0.95, vy: 12.6, label: 'Launch Pad 1' },
  { x: -5.2, y: 12.8, z: 10.3, radius: 0.9, vy: 13.2, label: 'Summit Launch Pad' },
];

export const SHARD_DEFS = [
  { x: -2.3, y: 1.45, z: 13.0 },   // Practice deck hop
  { x: 3.0, y: 2.45, z: 1.0 },     // Shortcut 1S
  { x: -3.4, y: 4.95, z: -13.4 },  // Terrace 2B corner
  { x: 2.5, y: 9.25, z: -17.8 },   // Launch 1 arc
  { x: -5.6, y: 12.25, z: 0.6 },   // Shortcut 4S
  { x: -5.2, y: 16.4, z: 12.2 },   // Summit Launch 2 arc
];
