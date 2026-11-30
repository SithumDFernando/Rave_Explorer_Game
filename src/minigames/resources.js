import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function disposeObjectTree(root) {
  root.traverse((child) => {
    if (child.isMesh) {
      if (child.geometry) child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (!m) continue;
        for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
          if (m[key]) m[key].dispose();
        }
        m.dispose();
      }
    }
  });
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
