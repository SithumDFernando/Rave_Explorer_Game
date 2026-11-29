// arena.js — Floor, grid, pillars, beacon, platforms, ramps, physics crates, and energy cores
import * as THREE from 'three';
import { scene } from './scene.js';

export const ARENA_RADIUS = 12.6;
export const cylinderColliders = [];

// --- Floor & Grid ---
const floorGeo = new THREE.CircleGeometry(18, 64);
const floorMat = new THREE.MeshStandardMaterial({
  color: 0x1d2430,
  roughness: 0.85,
  metalness: 0.15,
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(32, 32, 0x3b485e, 0x262f3f);
grid.position.y = 0.005;
scene.add(grid);

// --- Arena Pillars ---
const pillarGeo = new THREE.CylinderGeometry(0.35, 0.45, 2.4, 8);
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2b3445, roughness: 0.6, metalness: 0.4 });
for (let i = 0; i < 10; i++) {
  const angle = (i / 10) * Math.PI * 2;
  const r = 12.0;
  const px = Math.cos(angle) * r;
  const pz = Math.sin(angle) * r;
  const pillar = new THREE.Mesh(pillarGeo, pillarMat);
  pillar.position.set(px, 1.2, pz);
  pillar.castShadow = true;
  pillar.receiveShadow = true;
  scene.add(pillar);
  cylinderColliders.push({ x: px, z: pz, radius: 0.45, minY: 0, maxY: 2.4 });
}

// Central Beacon core column collider
cylinderColliders.push({ x: 0, z: 0, radius: 0.45, minY: 0, maxY: 1.35 });

// --- Central Deposit Beacon ---
export const beaconGroup = new THREE.Group();
scene.add(beaconGroup);

const daisMat = new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.5, metalness: 0.6 });
const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.18, 32), daisMat);
daisBase.position.y = 0.09;
daisBase.receiveShadow = true;
daisBase.castShadow = true;
beaconGroup.add(daisBase);

export const beaconRingMat = new THREE.MeshStandardMaterial({
  color: 0x22d3ee,
  emissive: 0x06b6d4,
  emissiveIntensity: 1.4,
  roughness: 0.2,
  metalness: 0.8,
});
const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 12, 48), beaconRingMat);
beaconRing.rotation.x = Math.PI / 2;
beaconRing.position.y = 0.21;
beaconGroup.add(beaconRing);

export const beaconBeamMat = new THREE.MeshBasicMaterial({
  color: 0x22d3ee,
  transparent: true,
  opacity: 0.18,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const beaconBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.52, 4.2, 24, 1, true), beaconBeamMat);
beaconBeam.position.y = 2.25;
beaconGroup.add(beaconBeam);

export const beaconOrbMat = new THREE.MeshStandardMaterial({
  color: 0x67e8f9,
  emissive: 0x22d3ee,
  emissiveIntensity: 1.6,
  roughness: 0.15,
  metalness: 0.4,
});
export const beaconOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), beaconOrbMat);
beaconOrb.position.y = 0.85;
beaconGroup.add(beaconOrb);

// --- Platforms, Ramps & Obstacles ---
export const boxColliders = [];
export const rampColliders = [];
export const floatingPads = [];

const platformMat = new THREE.MeshStandardMaterial({ color: 0x2a3548, roughness: 0.48, metalness: 0.65 });
const crateMat = new THREE.MeshStandardMaterial({ color: 0x3b475c, roughness: 0.55, metalness: 0.45 });
const trimCyanMat = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x0284c7,
  emissiveIntensity: 1.1,
  roughness: 0.3,
});
const trimAmberMat = new THREE.MeshStandardMaterial({
  color: 0xfbbf24,
  emissive: 0xd97706,
  emissiveIntensity: 0.9,
  roughness: 0.3,
});

function addPlatformBox(cx, cy, cz, sx, sy, sz, { isFloating = false, isCrate = false, trimMat = trimCyanMat } = {}) {
  const group = new THREE.Group();
  group.position.set(cx, cy, cz);

  const body = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), isCrate ? crateMat : platformMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Glowing top rim strip
  const rim = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.04, 0.06, sz + 0.04), trimMat);
  rim.position.y = sy * 0.5 - 0.04;
  group.add(rim);

  scene.add(group);
  if (isFloating) {
    floatingPads.push({ mesh: group, baseY: cy, phase: cx * 0.7 + cz * 0.5 });
  }

  boxColliders.push({
    minX: cx - sx * 0.5,
    maxX: cx + sx * 0.5,
    minY: cy - sy * 0.5,
    maxY: cy + sy * 0.5,
    minZ: cz - sz * 0.5,
    maxZ: cz + sz * 0.5,
  });
}

// Ramp sloping upward along -Z (from zStart @ yStart to zEnd @ yEnd)
function addRamp(cx, width, zStart, zEnd, yStart, yEnd) {
  const dz = Math.abs(zEnd - zStart);
  const dy = yEnd - yStart;
  const length = Math.hypot(dz, dy);
  const angle = Math.atan2(dy, dz);

  const rampGroup = new THREE.Group();
  rampGroup.position.set(cx, (yStart + yEnd) * 0.5, (zStart + zEnd) * 0.5);

  const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, length), platformMat);
  plank.rotation.x = angle;
  plank.castShadow = true;
  plank.receiveShadow = true;
  rampGroup.add(plank);

  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, length), trimAmberMat);
  railL.position.set(-width * 0.5 + 0.04, 0.08, 0);
  railL.rotation.x = angle;
  rampGroup.add(railL);

  const railR = railL.clone();
  railR.position.x = width * 0.5 - 0.04;
  rampGroup.add(railR);

  scene.add(rampGroup);

  rampColliders.push({
    minX: cx - width * 0.5,
    maxX: cx + width * 0.5,
    zStart,
    zEnd,
    yStart,
    yEnd,
  });
}

// Course A: Ramp -> Deck A1 -> Floating Pad A2 -> High Tower A3
addRamp(3.2, 2.0, 2.2, -1.2, 0.0, 1.0);
addPlatformBox(3.2, 0.5, -2.5, 2.8, 1.0, 2.6, { trimMat: trimCyanMat });
addPlatformBox(0.6, 1.75, -5.0, 2.2, 0.26, 2.2, { isFloating: true, trimMat: trimCyanMat });
addPlatformBox(-2.8, 1.35, -5.2, 2.4, 2.7, 2.4, { trimMat: trimAmberMat });

// Course B: Crate Obstacle B1 -> Elevated Platform B2
addPlatformBox(-4.2, 0.42, 1.0, 1.5, 0.84, 1.5, { isCrate: true, trimMat: trimAmberMat });
addPlatformBox(-5.8, 0.85, -1.6, 2.4, 1.7, 2.4, { trimMat: trimCyanMat });

// Course C: Stepping Pad C1 -> Floating Pad C2
addPlatformBox(5.4, 0.45, 2.0, 2.0, 0.9, 2.0, { trimMat: trimCyanMat });
addPlatformBox(3.2, 1.65, 5.2, 2.2, 0.26, 2.2, { isFloating: true, trimMat: trimAmberMat });

// Ground obstacle barrier
addPlatformBox(0.0, 0.35, 6.2, 2.8, 0.7, 0.6, { isCrate: true, trimMat: trimAmberMat });

// --- Movable Physics Crates (Combat & Heavy Carry Targets) ---
export const physicsCrates = [];
export const CRATE_INITIAL_POSITIONS = [
  [-2.0, 0.36, 3.6],
  [2.2, 0.36, 3.8],
  [-1.6, 0.36, -2.2],
];
const physCrateGeo = new THREE.BoxGeometry(0.72, 0.72, 0.72);
const physCrateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
const physCrateTrimMat = new THREE.MeshStandardMaterial({
  color: 0x22d3ee,
  emissive: 0x06b6d4,
  emissiveIntensity: 1.0,
  roughness: 0.25,
});

export function initPhysicsCrates() {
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
    scene.add(grp);
    physicsCrates.push(grp);
  }
}

// --- Light Throwable Mini-Cubes (One-Handed Carry & Toss) ---
export const throwableCubes = [];
export const CUBE_INITIAL_POSITIONS = [
  [1.4, 0.14, 1.6],
  [-1.5, 0.14, 1.4],
  [-3.7, 0.14, 5.8],
];
const miniCubeGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
const miniCubeMat = new THREE.MeshStandardMaterial({
  color: 0xf59e0b,
  emissive: 0xd97706,
  emissiveIntensity: 0.75,
  roughness: 0.3,
  metalness: 0.5,
});

export function initThrowableCubes() {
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
    scene.add(grp);
    throwableCubes.push(grp);
  }
}

// --- Collectible Energy Cores ---
export const CORE_POSITIONS = [
  [3.2, 1.65, -2.5],   // Top of Deck A1
  [0.6, 2.48, -5.0],   // Floating Pad A2
  [-2.8, 3.30, -5.2],  // High Tower A3
  [-5.8, 2.30, -1.6],  // Elevated Platform B2
  [3.2, 2.38, 5.2],    // Floating Pad C2
];
export const cores = [];

const coreGeo = new THREE.OctahedronGeometry(0.24, 0);
export const coreMat = new THREE.MeshStandardMaterial({
  color: 0xffc400,
  emissive: 0xff9800,
  emissiveIntensity: 1.3,
  roughness: 0.25,
  metalness: 0.6,
});
