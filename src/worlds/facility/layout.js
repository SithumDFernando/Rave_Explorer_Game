// Plan rectangles are [west, east, north, south]. Solids append bottom and top.
export const decks = [
  [-6, 6, -6, 6],
  [-2, 2, -10, -6],
  [-2, 12, -14, -10],
  [8, 12, -20, -14],
  [4, 16, -28, -20],
];
export const overlook = [8, 12, -26, -24];
export const spawn = [0, 0, 1];
export const anchor = [-3, .9, -3.9];
export const cradle = [2, 5, 0, 2, 0, 2.5];
export const terminal = [-3.5, -2.5, -4.75, -4, 0, 1.6];
export const opening = [-1.5, 1.5, -6.1, -5.9, 0, 4];
export const travel = 1.6;
export const walls = [
  [-6.25, 6.25, 6, 6.25], [-6.25, -6, -6.25, 6], [6, 6.25, -6.25, 6],
  [-2.25, -2, -14, -6.25], [2, 2.25, -10, -6.25],
  [2.25, 12.25, -10, -9.75], [-2.25, 8, -14.25, -14],
  [12, 12.25, -19.75, -10], [7.75, 8, -19.75, -14.25],
];
// Pocket skins, end caps and the exposed returns beside the aperture.
export const jambs = [
  [1.5, 3.25, -5.89, -5.75], [1.5, 3.25, -6.25, -6.11],
  [3.25, 6, -6.25, -5.75],
];
export const enclosure = [
  [-14, 34, -68, -20, -24.25, -24], [-14, 34, -68, -20, 24, 24.25],
  [-14, 34, -68.25, -68, -24, 24],
  [-14.25, -14, -68, -20, -24, 24], [34, 34.25, -68, -20, -24, 24],
  [-14, 8, -20, -19.75, -24, 24], [12, 34, -20, -19.75, -24, 24],
  [8, 12, -20, -19.75, -24, -.25], [8, 12, -20, -19.75, 4.25, 24],
];
export const tower = [10, 16, -51, -45, -20, 20];
export const bridge = [-14, 10, -50, -46, -9, -8];
export const screens = [
  [3.8, 16.2, -28.2, -28], [3.8, 4, -28, -20], [16, 16.2, -28, -20],
];

export function contains([west, east, north, south], { x, z }) {
  return x >= west && x <= east && z >= north && z <= south;
}

export function collider([minX, maxX, minZ, maxZ, minY, maxY]) {
  return { minX, maxX, minZ, maxZ, minY, maxY, surface: 'metal' };
}
