import { boxColliders } from '../../worlds/worldState.js';

export function addTrackedBoxCollider(world, box) {
  boxColliders.push(box);
  world.activeBoxColliders.push(box);
  return box;
}

export function removeTrackedBoxCollider(world, box) {
  const idx = boxColliders.indexOf(box);
  if (idx !== -1) boxColliders.splice(idx, 1);
  const aIdx = world.activeBoxColliders.indexOf(box);
  if (aIdx !== -1) world.activeBoxColliders.splice(aIdx, 1);
}
