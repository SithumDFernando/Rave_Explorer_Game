import { Matrix4, PCFShadowMap, PMREMGenerator, Vector3 } from 'three';
import { isDodging, isGrounded, isMantling } from './motionState.js';
import { visualRoot } from './rig.js';
import { dirLight } from '../scene.js';

export function softenPreviewShadows(renderer) {
  // Use filtered samples across several texels for a softer contact edge.
  renderer.shadowMap.type = PCFShadowMap;
  dirLight.shadow.radius = 2.4;
  dirLight.shadow.intensity = 0.78;
  dirLight.shadow.normalBias = 0.012;
}

// The arena's direct lighting leaves the metallic visor frame in deep shadow.
export async function lightShapePreview(renderer) {
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const room = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  try {
    const reflection = generator.fromScene(room, 0.14);
    visualRoot.traverse((object) => {
      if (!object.isMesh || !object.material.isMeshStandardMaterial) return;
      object.material.envMap = reflection.texture;
      object.material.envMapIntensity = 0.64;
      object.material.needsUpdate = true;
    });
    // The player and its materials persist across all world switches.
    visualRoot.addEventListener('removed', () => reflection.dispose());
  } finally {
    room.dispose();
    generator.dispose();
  }
}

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
