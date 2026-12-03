import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';
import { boxColliders, cylinderColliders } from '../worldState.js';
import { ASSET_KITS } from '../assetPaths.js';
import { disposeObjectTree } from '../../minigames/resources.js';

function loadModel(basePath, file, resourcePath = null) {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    if (resourcePath) loader.setResourcePath(resourcePath);
    loader.load(basePath + file, resolve, undefined, reject);
  });
}

function registerBox(mesh, shrink = 0) {
  mesh.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(mesh);
  if (shrink > 0) b.expandByScalar(-shrink);
  const entry = {
    minX: b.min.x,
    maxX: b.max.x,
    minY: b.min.y,
    maxY: b.max.y,
    minZ: b.min.z,
    maxZ: b.max.z,
  };
  boxColliders.push(entry);
  return entry;
}

export function registerCylinderFromLocal(parentGroup, localX, localZ, radius, minY, maxY) {
  parentGroup.updateMatrixWorld(true);
  const wp = new THREE.Vector3(localX, 0, localZ).applyMatrix4(parentGroup.matrixWorld);
  const entry = { x: wp.x, z: wp.z, radius, minY, maxY };
  cylinderColliders.push(entry);
  return entry;
}

export function registerBoxFromLocal(parentGroup, localX, localY, localZ, halfW, halfH, halfD) {
  parentGroup.updateMatrixWorld(true);
  const wp = new THREE.Vector3(localX, localY, localZ).applyMatrix4(parentGroup.matrixWorld);
  // Account for Y rotation by using max horizontal extent
  const ry = parentGroup.rotation.y || 0;
  const c = Math.abs(Math.cos(ry));
  const s = Math.abs(Math.sin(ry));
  const extX = halfW * c + halfD * s;
  const extZ = halfW * s + halfD * c;
  const entry = {
    minX: wp.x - extX,
    maxX: wp.x + extX,
    minY: wp.y - halfH,
    maxY: wp.y + halfH,
    minZ: wp.z - extZ,
    maxZ: wp.z + extZ,
  };
  boxColliders.push(entry);
  return entry;
}

export function loadHubProps(world, epoch) {
  // Central Progress Kiosk computer
  loadModel(ASSET_KITS.SCIFI_PROPS, 'prop_computer.gltf')
    .then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch || !world.group) {
        disposeObjectTree(gltf.scene);
        return;
      }
      const comp = gltf.scene;
      comp.position.set(0, 0.14, 0);
      comp.scale.setScalar(0.95);
      comp.traverse((c) => {
        if (c.isMesh) {
          c.customDepthMaterial = world.propDepth;
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      world.group.add(comp);
      registerBox(comp, 0.04);
    })
    .catch(() => {
      // Fallback procedural kiosk pedestal if asset fails
      if (!world.mounted || epoch !== world.mountEpoch || !world.group) return;
      const fallback = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 1.2, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      );
      fallback.position.set(0, 0.74, 0);
      world.group.add(fallback);
      registerBox(fallback);
    });

  // Friendly decorative QuadShell bot beside kiosk
  loadModel(ASSET_KITS.ROBOTS, 'enemy_quadshell.gltf')
    .then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch || !world.group) {
        disposeObjectTree(gltf.scene);
        return;
      }
      const bot = gltf.scene;
      bot.position.set(2.0, 0.14, 0.8);
      bot.rotation.y = -Math.PI * 0.35;
      bot.scale.setScalar(0.85);
      bot.traverse((c) => {
        if (c.isMesh) {
          c.customDepthMaterial = world.propDepth;
          c.castShadow = true;
        }
      });
      world.group.add(bot);
      cylinderColliders.push({ x: 2.0, z: 0.8, radius: 0.55, minY: 0.14, maxY: 1.45 });
    })
    .catch(() => {});
}
