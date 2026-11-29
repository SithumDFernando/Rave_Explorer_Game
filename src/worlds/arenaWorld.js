// arenaWorld.js — Original circular platforming & core-deposit arena
import * as THREE from 'three';
import { scene } from '../scene.js';
import { playChime } from '../audio.js';
import { spawnBurst } from '../effects.js';
import {
  boxColliders, rampColliders, cylinderColliders,
  physicsCrates, throwableCubes,
} from './worldState.js';

export const ARENA_RADIUS = 12.6;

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

const CORE_POSITIONS = [
  [3.2, 1.65, -2.5],   // Top of Deck A1
  [0.6, 2.48, -5.0],   // Floating Pad A2
  [-2.8, 3.30, -5.2],  // High Tower A3
  [-5.8, 2.30, -1.6],  // Elevated Platform B2
  [3.2, 2.38, 5.2],    // Floating Pad C2
];

let worldGroup = null;
const floatingPads = [];
const cores = [];

let beaconRingMat = null;
let beaconBeamMat = null;
let beaconOrbMat = null;
let beaconOrb = null;

// Shared geometries/materials for dynamic objects & cores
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

const coreGeo = new THREE.OctahedronGeometry(0.24, 0);
const coreMat = new THREE.MeshStandardMaterial({
  color: 0xffc400,
  emissive: 0xff9800,
  emissiveIntensity: 1.3,
  roughness: 0.25,
  metalness: 0.6,
});

function initPhysicsCrates() {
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

function initThrowableCubes() {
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

export function createArenaWorld() {
  let carriedCount = 0;
  let depositedCount = 0;
  let victoryTriggered = false;

  function buildGeometry() {
    worldGroup = new THREE.Group();
    floatingPads.length = 0;

    // Floor & Grid
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(18, 64),
      new THREE.MeshStandardMaterial({ color: 0x1d2430, roughness: 0.85, metalness: 0.15 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    worldGroup.add(floor);

    const grid = new THREE.GridHelper(32, 32, 0x3b485e, 0x262f3f);
    grid.position.y = 0.005;
    worldGroup.add(grid);

    // Arena Pillars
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
      worldGroup.add(pillar);
      cylinderColliders.push({ x: px, z: pz, radius: 0.45, minY: 0, maxY: 2.4 });
    }
    cylinderColliders.push({ x: 0, z: 0, radius: 0.45, minY: 0, maxY: 1.35 });

    // Central Deposit Beacon
    const beaconGroup = new THREE.Group();
    worldGroup.add(beaconGroup);

    const daisMat = new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.5, metalness: 0.6 });
    const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.18, 32), daisMat);
    daisBase.position.y = 0.09;
    daisBase.receiveShadow = true;
    daisBase.castShadow = true;
    beaconGroup.add(daisBase);

    beaconRingMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.4, roughness: 0.2, metalness: 0.8,
    });
    const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 12, 48), beaconRingMat);
    beaconRing.rotation.x = Math.PI / 2;
    beaconRing.position.y = 0.21;
    beaconGroup.add(beaconRing);

    beaconBeamMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false,
    });
    const beaconBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.52, 4.2, 24, 1, true), beaconBeamMat);
    beaconBeam.position.y = 2.25;
    beaconGroup.add(beaconBeam);

    beaconOrbMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 1.6, roughness: 0.15, metalness: 0.4,
    });
    beaconOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), beaconOrbMat);
    beaconOrb.position.y = 0.85;
    beaconGroup.add(beaconOrb);

    // Platforms & Ramps
    const platformMat = new THREE.MeshStandardMaterial({ color: 0x2a3548, roughness: 0.48, metalness: 0.65 });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x3b475c, roughness: 0.55, metalness: 0.45 });
    const trimCyanMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.1, roughness: 0.3,
    });
    const trimAmberMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.9, roughness: 0.3,
    });

    function addPlatformBox(cx, cy, cz, sx, sy, sz, { isFloating = false, isCrate = false, trimMat = trimCyanMat } = {}) {
      const group = new THREE.Group();
      group.position.set(cx, cy, cz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), isCrate ? crateMat : platformMat);
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.04, 0.06, sz + 0.04), trimMat);
      rim.position.y = sy * 0.5 - 0.04;
      group.add(rim);
      worldGroup.add(group);
      if (isFloating) {
        floatingPads.push({ mesh: group, baseY: cy, phase: cx * 0.7 + cz * 0.5 });
      }
      boxColliders.push({
        minX: cx - sx * 0.5, maxX: cx + sx * 0.5,
        minY: cy - sy * 0.5, maxY: cy + sy * 0.5,
        minZ: cz - sz * 0.5, maxZ: cz + sz * 0.5,
      });
    }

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
      worldGroup.add(rampGroup);
      rampColliders.push({ minX: cx - width * 0.5, maxX: cx + width * 0.5, zStart, zEnd, yStart, yEnd });
    }

    addRamp(3.2, 2.0, 2.2, -1.2, 0.0, 1.0);
    addPlatformBox(3.2, 0.5, -2.5, 2.8, 1.0, 2.6, { trimMat: trimCyanMat });
    addPlatformBox(0.6, 1.75, -5.0, 2.2, 0.26, 2.2, { isFloating: true, trimMat: trimCyanMat });
    addPlatformBox(-2.8, 1.35, -5.2, 2.4, 2.7, 2.4, { trimMat: trimAmberMat });

    addPlatformBox(-4.2, 0.42, 1.0, 1.5, 0.84, 1.5, { isCrate: true, trimMat: trimAmberMat });
    addPlatformBox(-5.8, 0.85, -1.6, 2.4, 1.7, 2.4, { trimMat: trimCyanMat });

    addPlatformBox(5.4, 0.45, 2.0, 2.0, 0.9, 2.0, { trimMat: trimCyanMat });
    addPlatformBox(3.2, 1.65, 5.2, 2.2, 0.26, 2.2, { isFloating: true, trimMat: trimAmberMat });

    addPlatformBox(0.0, 0.35, 6.2, 2.8, 0.7, 0.6, { isCrate: true, trimMat: trimAmberMat });

    scene.add(worldGroup);
  }

  function updateHudState(ui) {
    ui.carriedCountEl.textContent = `${carriedCount}`;
    ui.coreCountEl.textContent = `${depositedCount} / ${CORE_POSITIONS.length}`;
    if (depositedCount === CORE_POSITIONS.length) {
      ui.objectiveEl.textContent = 'Objective Complete! All Cores Deposited!';
      ui.victoryBannerEl.classList.remove('hidden');
    } else if (carriedCount > 0) {
      ui.objectiveEl.textContent = `Return to Central Beacon to deposit (${carriedCount} carried)`;
      ui.victoryBannerEl.classList.add('hidden');
    } else {
      ui.objectiveEl.textContent = 'Collect Energy Cores & deposit at the Beacon';
      ui.victoryBannerEl.classList.add('hidden');
    }

    const progress = depositedCount / CORE_POSITIONS.length;
    if (beaconBeamMat && beaconOrbMat) {
      beaconBeamMat.opacity = 0.16 + progress * 0.38;
      beaconOrbMat.emissiveIntensity = 1.4 + progress * 1.8;
      if (depositedCount === CORE_POSITIONS.length) {
        beaconRingMat.color.setHex(0xffc400);
        beaconRingMat.emissive.setHex(0xff9800);
        beaconBeamMat.color.setHex(0xffc400);
        beaconOrbMat.color.setHex(0xffd54f);
        beaconOrbMat.emissive.setHex(0xff9800);
      } else {
        beaconRingMat.color.setHex(0x22d3ee);
        beaconRingMat.emissive.setHex(0x06b6d4);
        beaconBeamMat.color.setHex(0x22d3ee);
        beaconOrbMat.color.setHex(0x67e8f9);
        beaconOrbMat.emissive.setHex(0x22d3ee);
      }
    }
  }

  return {
    id: 'arena',
    name: 'Arena Prototype',
    spawnPosition: new THREE.Vector3(0, 0, 3.0),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Reset Cores',

    mount(ui) {
      scene.background = new THREE.Color(0x141a24);
      scene.fog = new THREE.Fog(0x141a24, 16, 42);
      buildGeometry();
      this.reset(ui);
    },

    unmount() {
      if (worldGroup) {
        scene.remove(worldGroup);
        worldGroup = null;
      }
      cores.length = 0;
      floatingPads.length = 0;
    },

    reset(ui) {
      for (const c of cores) {
        if (c.parent) c.parent.remove(c);
      }
      cores.length = 0;
      carriedCount = 0;
      depositedCount = 0;
      victoryTriggered = false;

      for (const [x, y, z] of CORE_POSITIONS) {
        const mesh = new THREE.Mesh(coreGeo, coreMat);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.userData.baseY = y;
        mesh.userData.collected = false;
        worldGroup.add(mesh);
        cores.push(mesh);
      }

      initPhysicsCrates();
      initThrowableCubes();
      updateHudState(ui);
    },

    clampPosition(pos) {
      const dist = Math.hypot(pos.x, pos.z);
      if (dist > ARENA_RADIUS) {
        pos.x *= ARENA_RADIUS / dist;
        pos.z *= ARENA_RADIUS / dist;
      }
    },

    clampDynamicObject(obj) {
      const dist = Math.hypot(obj.position.x, obj.position.z);
      if (dist > ARENA_RADIUS - 0.5) {
        obj.position.x *= (ARENA_RADIUS - 0.5) / dist;
        obj.position.z *= (ARENA_RADIUS - 0.5) / dist;
        obj.userData.vel.x *= -0.4;
        obj.userData.vel.z *= -0.4;
      }
    },

    update(dt, elapsed, raveObj, ui, onVictory) {
      for (const pad of floatingPads) {
        pad.mesh.position.y = pad.baseY + Math.sin(elapsed * 2.0 + pad.phase) * 0.04;
      }
      if (beaconOrb) {
        beaconOrb.rotation.y += dt * 1.6;
        beaconOrb.position.y = 0.85 + Math.sin(elapsed * 2.6) * 0.08;
      }
      for (const c of cores) {
        if (!c.userData.collected) {
          c.rotation.y += dt * 1.8;
          c.position.y = c.userData.baseY + Math.sin(elapsed * 2.5 + c.position.x) * 0.08;
        }
      }

      if (!raveObj) return;

      for (const c of cores) {
        if (!c.userData.collected) {
          const dx = raveObj.position.x - c.position.x;
          const dy = (raveObj.position.y + 0.65) - c.position.y;
          const dz = raveObj.position.z - c.position.z;
          if (dx * dx + dy * dy + dz * dz < 0.95 * 0.95) {
            c.userData.collected = true;
            c.visible = false;
            carriedCount++;
            playChime('pickup');
            spawnBurst(c.position, 0xffc400, 18, 3.8);
            updateHudState(ui);
          }
        }
      }

      if (carriedCount > 0 && raveObj.position.y < 0.6) {
        const distBeacon = Math.hypot(raveObj.position.x, raveObj.position.z);
        if (distBeacon < 1.85) {
          depositedCount += carriedCount;
          carriedCount = 0;
          spawnBurst(new THREE.Vector3(0, 0.9, 0), 0x22d3ee, 22, 4.2);
          updateHudState(ui);

          if (depositedCount === CORE_POSITIONS.length && !victoryTriggered) {
            victoryTriggered = true;
            onVictory();
          } else {
            playChime('deposit');
          }
        }
      }
    },
  };
}
