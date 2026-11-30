import * as THREE from 'three';
import { physicsCrates, throwableCubes } from '../worldState.js';

const CRATE_INITIAL_POSITIONS = [
  [-2.0, 0.36, 3.6],
  [2.2, 0.36, 3.8],
  [-1.6, 0.36, -2.2],
];

const CUBE_INITIAL_POSITIONS = [
  [1.4, 0.14, 1.6],
  [-1.5, 0.14, 1.4],
  [-3.7, 0.14, 5.8],
];

const physCrateGeo = new THREE.BoxGeometry(0.72, 0.72, 0.72);
const physCrateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
const physCrateTrimMat = new THREE.MeshStandardMaterial({
  color: 0x22d3ee,
  emissive: 0x06b6d4,
  emissiveIntensity: 1.0,
  roughness: 0.25,
});

const miniCubeGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
const miniCubeMat = new THREE.MeshStandardMaterial({
  color: 0xf59e0b,
  emissive: 0xd97706,
  emissiveIntensity: 0.75,
  roughness: 0.3,
  metalness: 0.5,
});

export function initPhysicsCrates(worldGroup) {
  for (const c of physicsCrates) {
    if (c.parent) c.parent.remove(c);
  }
  physicsCrates.length = 0;
  for (const [x, y, z] of CRATE_INITIAL_POSITIONS) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    const box = new THREE.Mesh(physCrateGeo, physCrateMat);
    box.castShadow = true;
    box.receiveShadow = true;
    grp.add(box);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.75), physCrateTrimMat);
    grp.add(band);
    grp.userData.vel = new THREE.Vector3();
    grp.userData.angVel = 0;
    grp.userData.radius = 0.48;
    grp.userData.isHeavy = true;
    grp.userData.isHeld = false;
    grp.userData.halfHeight = 0.36;
    worldGroup.add(grp);
    physicsCrates.push(grp);
  }
}

export function initThrowableCubes(worldGroup) {
  for (const c of throwableCubes) {
    if (c.parent) c.parent.remove(c);
  }
  throwableCubes.length = 0;
  for (const [x, y, z] of CUBE_INITIAL_POSITIONS) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    const mesh = new THREE.Mesh(miniCubeGeo, miniCubeMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grp.add(mesh);
    grp.userData.vel = new THREE.Vector3();
    grp.userData.angVel = 0;
    grp.userData.radius = 0.20;
    grp.userData.isHeavy = false;
    grp.userData.isHeld = false;
    grp.userData.halfHeight = 0.14;
    worldGroup.add(grp);
    throwableCubes.push(grp);
  }
}
