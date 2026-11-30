import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';
import { boxColliders, physicsCrates, throwableCubes } from '../worldState.js';

export function loadGLB(base, path) {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(base + path, resolve, undefined, reject);
  });
}

export function groundAndShadows(root, scale = 1.0) {
  root.scale.setScalar(scale);
  root.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (isFinite(box.min.y)) {
    root.position.y -= box.min.y;
  }
  root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(root);
}

export function addBoxCollider(minX, maxX, minY, maxY, minZ, maxZ) {
  const col = { minX, maxX, minY, maxY, minZ, maxZ };
  boxColliders.push(col);
  return col;
}

export function registerPropCollider(root, pad = 0.02, minHeight = 0.5) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (!isFinite(box.min.x)) return null;
  return addBoxCollider(
    box.min.x - pad,
    box.max.x + pad,
    box.min.y,
    Math.max(box.max.y, box.min.y + minHeight),
    box.min.z - pad,
    box.max.z + pad
  );
}

export function spawnDynamicGLB(world, base, file, x, z, { scale = 1.0, isHeavy = false, extraY = 0, rotY = 0 } = {}) {
  const epoch = world.mountEpoch;
  return loadGLB(base, file).then((gltf) => {
    if (!world.mounted || epoch !== world.mountEpoch || !world.group) return null;
    const model = gltf.scene;
    model.scale.setScalar(scale);
    model.rotation.y = rotY;
    model.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    // Center geometry around wrapper origin (0,0,0)
    model.position.sub(center);

    const grp = new THREE.Group();
    const halfH = Math.max(0.14, size.y * 0.5);
    const radius = isHeavy ? 0.44 : Math.max(0.18, Math.min(0.36, Math.max(size.x, size.z) * 0.5));
    grp.position.set(x, halfH + extraY, z);
    grp.add(model);
    grp.userData = {
      vel: new THREE.Vector3(),
      angVel: 0,
      radius,
      isHeavy,
      isHeld: false,
      halfHeight: halfH,
      spawnPos: grp.position.clone(),
    };
    world.group.add(grp);
    if (isHeavy) physicsCrates.push(grp);
    else throwableCubes.push(grp);
    return grp;
  });
}
