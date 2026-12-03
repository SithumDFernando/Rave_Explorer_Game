import { Matrix4, Vector3 } from 'three';
import { isDodging, isGrounded, isMantling } from './motionState.js';
import { visualRoot } from './rig.js';

// Cache the rigid boots in ankle space so the soles follow the final mixed pose.
export function createBootGrounding() {
  const feet = new Map();
  visualRoot.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    const { position, skinIndex } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const index = skinIndex.getX(i);
      const bone = mesh.skeleton.bones[index];
      if (bone.name !== 'FootL' && bone.name !== 'FootR') continue;
      if (!feet.has(bone)) feet.set(bone, []);
      const point = new Vector3().fromBufferAttribute(position, i)
        .applyMatrix4(mesh.bindMatrix)
        .applyMatrix4(mesh.skeleton.boneInverses[index]);
      feet.get(bone).push(point);
    }
  });

  const local = new Matrix4();
  const inverse = new Matrix4();
  return function groundBoots() {
    if (!isGrounded || isDodging || isMantling) return;
    visualRoot.updateWorldMatrix(true, false);
    inverse.copy(visualRoot.matrixWorld).invert();
    let lowest = 0;
    for (const [bone, points] of feet) {
      bone.updateWorldMatrix(true, false);
      const m = local.multiplyMatrices(inverse, bone.matrixWorld).elements;
      for (const point of points) {
        lowest = Math.min(lowest, m[1] * point.x + m[5] * point.y + m[9] * point.z + m[13]);
      }
    }
    visualRoot.position.y = -lowest;
  };
}
