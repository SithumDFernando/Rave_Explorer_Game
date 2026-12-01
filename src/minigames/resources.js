import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function disposeObjectTree(root) {
  const resources = new Set();
  root.traverse((child) => {
    if (child.isLight && child.shadow) resources.add(child.shadow);
    if (child.isMesh) {
      if (child.isInstancedMesh) resources.add(child);
      if (child.geometry) resources.add(child.geometry);
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (!m) continue;
        for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
          if (m[key]) resources.add(m[key]);
        }
        resources.add(m);
      }
    }
  });
  for (const resource of resources) resource.dispose();
}

export function trackGeo(world, geo) {
  world.disposableGeos.push(geo);
  return geo;
}

export function trackMat(world, mat) {
  world.disposableMats.push(mat);
  return mat;
}

export function trackTex(world, tex) {
  world.disposableTexs.push(tex);
  return tex;
}

export function loadGLTF(basePath, file) {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(basePath + file, resolve, undefined, reject);
  });
}
