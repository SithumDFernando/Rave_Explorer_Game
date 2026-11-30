import { boxColliders } from '../../worlds/worldState.js';

export function registerBox(minX, maxX, minY, maxY, minZ, maxZ, targetList = boxColliders) {
  const col = { minX, maxX, minY, maxY, minZ, maxZ };
  targetList.push(col);
  return col;
}

export function disableBox(col) {
  if (!col) return;
  col.minY = -99;
  col.maxY = -98;
}
