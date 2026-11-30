import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';
import { boxColliders } from '../worldState.js';

export function loadModel(basePath, file, resourcePath = null) {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    if (resourcePath) loader.setResourcePath(resourcePath);
    loader.load(
      basePath + file,
      (gltf) => resolve(gltf),
      undefined,
      (err) => reject(err)
    );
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
  const box = new THREE.Box3().setFromObject(root);
  if (isFinite(box.min.y)) {
    root.position.y -= box.min.y;
  }
  return new THREE.Box3().setFromObject(root);
}

export function addBoxCollider(minX, maxX, minY, maxY, minZ, maxZ) {
  const col = { minX, maxX, minY, maxY, minZ, maxZ };
  boxColliders.push(col);
  return col;
}

export function registerPropCollider(root, pad = 0.0) {
  const box = new THREE.Box3().setFromObject(root);
  if (!isFinite(box.min.x)) return null;
  return addBoxCollider(
    box.min.x - pad, box.max.x + pad,
    box.min.y, box.max.y,
    box.min.z - pad, box.max.z + pad
  );
}
