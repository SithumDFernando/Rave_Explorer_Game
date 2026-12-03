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
export const court = [-14, 34, -68, -20];
export const courtY = -8;
export const roofY = 19;
export const landing = [16, 30, -26, -22];
export const stairs = [26, 30, -54, -26];
export const stairCount = 32;
export const freightEntry = [18, 24, -20, -11];
export const freightTurn = [24, 32, -15, -11];

export function onFacilityRoute(position) {
  if (position.y < courtY - 1) return false;
  if (position.y < -1) {
    return [court, freightEntry, freightTurn].some(rect => contains(rect, position));
  }
  return [...decks, landing, stairs].some(rect => contains(rect, position));
}

export function contains([west, east, north, south], { x, z }) {
  return x >= west && x <= east && z >= north && z <= south;
}

export function collider([minX, maxX, minZ, maxZ, minY, maxY]) {
  return { minX, maxX, minZ, maxZ, minY, maxY, surface: 'metal' };
}
