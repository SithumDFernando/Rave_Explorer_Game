export const LAYOUTS = [
  {
    name: 'Layout 1: Open Proving Range',
    hint: 'Grab ammo [G], Hold Right-Click + Drag to aim, Scroll for pitch!',
    targets: [
      { id: 'L1-T1', x: 0.0, y: 1.85, z: -2.2, radius: 1.15 },
      { id: 'L1-T2', x: -4.0, y: 1.65, z: -0.6, radius: 1.15 },
      { id: 'L1-T3', x: 4.0, y: 2.15, z: -3.4, radius: 1.15 },
    ],
    destructibles: [
      { id: 'L1-D1', x: -1.2, y: 0.42, z: 0.5, kind: 'crate' },
      { id: 'L1-D2', x: 1.2, y: 0.42, z: 0.5, kind: 'crate' },
      { id: 'L1-D3', x: 0.0, y: 0.42, z: 0.5, kind: 'barrel' },
      { id: 'L1-D4', x: 0.0, y: 1.26, z: 0.5, kind: 'crate' },
    ],
    structures: [],
  },
  {
    name: 'Layout 2: Elevated Towers',
    hint: 'Scroll UP for high launch arcs or smash the center support stack!',
    targets: [
      { id: 'L2-T1', x: -3.8, y: 3.15, z: -2.6, radius: 1.1 },
      { id: 'L2-T2', x: 0.0, y: 2.35, z: -1.2, radius: 1.05, supportedByIds: ['L2-D1', 'L2-D2', 'L2-D3'] },
      { id: 'L2-T3', x: 3.8, y: 3.65, z: -4.2, radius: 1.1 },
    ],
    destructibles: [
      { id: 'L2-D1', x: -0.45, y: 0.42, z: -1.2, kind: 'crate' },
      { id: 'L2-D2', x: 0.45, y: 0.42, z: -1.2, kind: 'crate' },
      { id: 'L2-D3', x: 0.0, y: 1.26, z: -1.2, kind: 'crate' },
      { id: 'L2-D4', x: -2.8, y: 1.80, z: -2.0, kind: 'barrel' },
    ],
    structures: [
      { x: -3.8, topY: 2.1, z: -2.6, w: 2.6, h: 2.1, d: 2.6, kind: 'tower' },
      { x: 3.8, topY: 2.6, z: -4.2, w: 2.6, h: 2.6, d: 2.6, kind: 'tower' },
    ],
  },
  {
    name: 'Layout 3: Armored Cover',
    hint: 'Lob high arcs over steel barriers or throw Blast Canisters nearby!',
    targets: [
      { id: 'L3-T1', x: -3.4, y: 1.65, z: -2.6, radius: 1.1 },
      { id: 'L3-T2', x: 0.0, y: 1.85, z: -3.6, radius: 1.1 },
      { id: 'L3-T3', x: 3.4, y: 1.65, z: -2.6, radius: 1.1 },
    ],
    destructibles: [
      { id: 'L3-D1', x: -1.8, y: 0.42, z: -2.0, kind: 'barrel' },
      { id: 'L3-D2', x: 1.8, y: 0.42, z: -2.0, kind: 'barrel' },
      { id: 'L3-D3', x: -3.4, y: 0.42, z: -1.6, kind: 'crate' },
      { id: 'L3-D4', x: 3.4, y: 0.42, z: -1.6, kind: 'crate' },
    ],
    structures: [
      { x: -3.4, topY: 1.85, z: 0.2, w: 2.8, h: 1.85, d: 0.45, kind: 'cover' },
      { x: 0.0, topY: 2.05, z: -0.6, w: 3.0, h: 2.05, d: 0.45, kind: 'cover' },
      { x: 3.4, topY: 1.85, z: 0.2, w: 2.8, h: 1.85, d: 0.45, kind: 'cover' },
    ],
  },
];
