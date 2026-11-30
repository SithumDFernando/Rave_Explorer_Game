import { boxColliders } from '../../worlds/worldState.js';
import * as THREE from 'three';

export function registerBoxCollider(cx, topY, cz, w, h, d) {
  const col = {
    minX: cx - w * 0.5,
    maxX: cx + w * 0.5,
    minY: topY - h,
    maxY: topY,
    minZ: cz - d * 0.5,
    maxZ: cz + d * 0.5,
  };
  boxColliders.push(col);
  return col;
}

export function registerPropBoxFromObject(root, pad = 0.02) {
  root.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(root);
  if (!isFinite(b.min.x)) return;
  boxColliders.push({
    minX: b.min.x - pad,
    maxX: b.max.x + pad,
    minY: b.min.y,
    maxY: b.max.y,
    minZ: b.min.z - pad,
    maxZ: b.max.z + pad,
  });
}
