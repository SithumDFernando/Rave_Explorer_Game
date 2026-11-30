// catapultWorld.js — Wave 1 Mini-game 02: Catapult (Slingshot Range)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene, camera, controls, setAtmosphere, resetAtmosphere } from '../scene.js';
import { playChime } from '../audio.js';
import { spawnBurst, spawnShockwave } from '../effects.js';
import {
  clearHeldObject,
  getRave,
  resetPlayer,
  setThrowObserver,
} from '../player.js';
import {
  boxColliders,
  cylinderColliders,
  interactables,
  physicsCrates,
  throwableCubes,
} from '../worlds/worldState.js';
import { ASSET_KITS } from '../worlds/assetPaths.js';

const SHOTS_PER_LAYOUT = 5;
const TOTAL_LAYOUTS = 3;
const LAUNCH_Z_MIN = 4.6;
const LAUNCH_Z_MAX = 11.4;
const LAUNCH_X_LIMIT = 7.4;
const RANGE_Z_MIN = -16.5;

const DISPENSER_SLOTS = [
  { kind: 'orb', label: 'Energy Orb (Fast)', x: -2.4, z: 8.4, isHeavy: false, isExplosive: false, color: 0x38bdf8 },
  { kind: 'crate', label: 'Heavy Crate (Impact)', x: 0.0, z: 8.4, isHeavy: true, isExplosive: false, color: 0xf97316 },
  { kind: 'canister', label: 'Blast Canister (AOE)', x: 2.4, z: 8.4, isHeavy: false, isExplosive: true, color: 0xef4444 },
];

const LAYOUTS = [
  {
    name: 'Layout 1: Open Proving Range',
    hint: 'Grab ammo [G], Hold Right-Click + Drag to aim, Scroll for pitch!',
    targets: [
      { id: 'L1-T1', x: 0.0, y: 1.85, z: -5.8, radius: 1.15 },
      { id: 'L1-T2', x: -4.4, y: 1.65, z: -3.4, radius: 1.15 },
      { id: 'L1-T3', x: 4.4, y: 2.15, z: -7.2, radius: 1.15 },
    ],
    destructibles: [
      { id: 'L1-D1', x: -1.4, y: 0.42, z: -2.4, kind: 'crate' },
      { id: 'L1-D2', x: 1.4, y: 0.42, z: -2.4, kind: 'crate' },
      { id: 'L1-D3', x: 0.0, y: 0.42, z: -2.4, kind: 'barrel' },
      { id: 'L1-D4', x: 0.0, y: 1.26, z: -2.4, kind: 'crate' },
    ],
    structures: [],
  },
  {
    name: 'Layout 2: Elevated Towers',
    hint: 'Scroll UP for higher launch arcs or smash the center support stack!',
    targets: [
      { id: 'L2-T1', x: -4.2, y: 3.55, z: -5.2, radius: 1.1 },
      { id: 'L2-T2', x: 0.0, y: 2.70, z: -3.4, radius: 1.05, supportedByIds: ['L2-D1', 'L2-D2', 'L2-D3'] },
      { id: 'L2-T3', x: 4.5, y: 4.35, z: -7.4, radius: 1.1 },
    ],
    destructibles: [
      { id: 'L2-D1', x: -0.45, y: 0.42, z: -3.4, kind: 'crate' },
      { id: 'L2-D2', x: 0.45, y: 0.42, z: -3.4, kind: 'crate' },
      { id: 'L2-D3', x: 0.0, y: 1.26, z: -3.4, kind: 'crate' },
      { id: 'L2-D4', x: -3.2, y: 2.62, z: -4.2, kind: 'barrel' },
    ],
    structures: [
      { x: -4.2, topY: 2.2, z: -5.2, w: 2.8, h: 2.2, d: 2.8, kind: 'tower' },
      { x: 4.5, topY: 3.0, z: -7.4, w: 2.8, h: 3.0, d: 2.8, kind: 'tower' },
    ],
  },
  {
    name: 'Layout 3: Armored Cover',
    hint: 'Lob high arcs over steel barriers or throw Blast Canisters nearby!',
    targets: [
      { id: 'L3-T1', x: -3.8, y: 1.65, z: -5.8, radius: 1.1 },
      { id: 'L3-T2', x: 0.0, y: 1.85, z: -6.8, radius: 1.1 },
      { id: 'L3-T3', x: 3.8, y: 1.65, z: -5.8, radius: 1.1 },
    ],
    destructibles: [
      { id: 'L3-D1', x: -1.9, y: 0.42, z: -4.6, kind: 'barrel' },
      { id: 'L3-D2', x: 1.9, y: 0.42, z: -4.6, kind: 'barrel' },
      { id: 'L3-D3', x: -3.8, y: 0.42, z: -3.8, kind: 'crate' },
      { id: 'L3-D4', x: 3.8, y: 0.42, z: -3.8, kind: 'crate' },
    ],
    structures: [
      { x: -3.8, topY: 2.15, z: -2.4, w: 3.1, h: 2.15, d: 0.55, kind: 'cover' },
      { x: 0.0, topY: 2.45, z: -3.4, w: 3.2, h: 2.45, d: 0.55, kind: 'cover' },
      { x: 3.8, topY: 2.15, z: -2.4, w: 3.1, h: 2.15, d: 0.55, kind: 'cover' },
    ],
  },
];

function createRangeSignTexture(title, subtitle, accentHex = '#f97316') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#18141c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 42px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, canvas.width / 2, 72);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 122);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function closestPointDistSqOnSegment(ax, ay, az, bx, by, bz, px, py, pz) {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq < 1e-8) {
    const dx = px - ax;
    const dy = py - ay;
    const dz = pz - az;
    return { distSq: dx * dx + dy * dy + dz * dz, cx: ax, cy: ay, cz: az };
  }
  const t = THREE.MathUtils.clamp(
    ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / lenSq,
    0,
    1
  );
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dy = py - cy;
  const dz = pz - cz;
  return { distSq: dx * dx + dy * dy + dz * dz, cx, cy, cz };
}

export function createCatapultWorld(context) {
  let worldGroup = null;
  let stageGroup = null;
  let mounted = false;
  let disposed = false;
  let mountEpoch = 0;
  let uiRef = null;

  // Game state
  let layoutIndex = 0;
  let shotsRemaining = SHOTS_PER_LAYOUT;
  let totalThrowsUsed = 0;
  let totalHits = 0;
  let score = 0;
  let finished = false;
  let stageClearTimer = 0;
  let outOfAmmoTimer = 0;
  let dispenserReplenishTimer = 0;
  let nextProjectileId = 1;
  let lastHudSignature = '';

  const spawnPos = new THREE.Vector3(0, 0, 9.6);
  const activeTargets = [];
  const activeDestructibles = [];
  const stageColliders = [];
  const trackedProjectiles = [];
  const dispenserSlots = new Map(); // kind -> obj
  const hitEvents = [];

  // Shared GPU resources & disposal tracking
  const disposableGeos = [];
  const disposableMats = [];
  const disposableTexs = [];
  const loadedGltfRoots = [];
  const stageGeos = [];
  const stageMats = [];

  // Shared projectile geometries/materials
  let orbGeo = null;
  let orbMat = null;
  let crateGeo = null;
  let crateMat = null;
  let crateBandGeo = null;
  let crateBandMat = null;
  let canisterGeo = null;
  let canisterMat = null;
  let canisterBandGeo = null;
  let canisterBandMat = null;

  function trackGeo(geo) { disposableGeos.push(geo); return geo; }
  function trackMat(mat) { disposableMats.push(mat); return mat; }
  function trackTex(tex) { disposableTexs.push(tex); return tex; }

  function disposeObjectTree(root) {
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

  function loadGLTF(basePath, file) {
    return new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.load(basePath + file, resolve, undefined, reject);
    });
  }

  function registerBox(minX, maxX, minY, maxY, minZ, maxZ, targetList = boxColliders) {
    const col = { minX, maxX, minY, maxY, minZ, maxZ };
    targetList.push(col);
    return col;
  }

  function disableBox(col) {
    if (!col) return;
    col.minY = -99;
    col.maxY = -98;
  }

  function initSharedProjectileAssets() {
    orbGeo = trackGeo(new THREE.SphereGeometry(0.22, 16, 16));
    orbMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.4,
    }));

    crateGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.72, 0.72));
    crateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 }));
    crateBandGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.12, 0.75));
    crateBandMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.0,
      roughness: 0.3,
    }));

    canisterGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.22, 0.48, 14));
    canisterMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.85,
      roughness: 0.35,
      metalness: 0.45,
    }));
    canisterBandGeo = trackGeo(new THREE.CylinderGeometry(0.225, 0.225, 0.1, 14));
    canisterBandMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 1.2,
    }));
  }

  function buildYardEnvironment(epoch) {
    const floorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.85, metalness: 0.15 }));
    const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28, 0.6, 36)), floorMat);
    floor.position.set(0, -0.3, -2);
    floor.receiveShadow = true;
    worldGroup.add(floor);

    // Launch zone pad & orange firing line
    const bayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x293242, roughness: 0.7, metalness: 0.25 }));
    const bayPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 0.04, 7.6)), bayMat);
    bayPad.position.set(0, 0.01, 8.2);
    bayPad.receiveShadow = true;
    worldGroup.add(bayPad);

    const orangeGlowMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.15,
      roughness: 0.3,
    }));

    const launchLine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.0, 0.03, 0.26)), orangeGlowMat);
    launchLine.position.set(0, 0.02, 5.2);
    worldGroup.add(launchLine);

    // Low safety curb separating launch zone and downrange (projectiles fly right over it)
    const curbMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.45 }));
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.6, 0.36, 0.4)), curbMat);
    curb.position.set(0, 0.18, 4.0);
    curb.castShadow = true;
    curb.receiveShadow = true;
    worldGroup.add(curb);
    registerBox(-7.8, 7.8, 0, 0.36, 3.8, 4.2);

    // Range distance stripe decals (offset +0.015 above floor)
    const stripeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.35 }));
    const stripeGeo = trackGeo(new THREE.BoxGeometry(14.0, 0.02, 0.14));
    for (const zMark of [0, -4, -8, -12]) {
      const st = new THREE.Mesh(stripeGeo, stripeMat);
      st.position.set(0, 0.015, zMark);
      worldGroup.add(st);
    }

    // Dispenser pads
    const padGeo = trackGeo(new THREE.CylinderGeometry(0.65, 0.72, 0.06, 20));
    const ringGeo = trackGeo(new THREE.RingGeometry(0.52, 0.64, 24));
    ringGeo.rotateX(-Math.PI / 2);

    for (const slot of DISPENSER_SLOTS) {
      const pad = new THREE.Mesh(padGeo, curbMat);
      pad.position.set(slot.x, 0.03, slot.z);
      pad.receiveShadow = true;
      worldGroup.add(pad);

      const ringMat = trackMat(new THREE.MeshBasicMaterial({ color: slot.color, side: THREE.DoubleSide }));
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(slot.x, 0.065, slot.z);
      worldGroup.add(ring);
    }

    // Perimeter side walls & backstop
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7, metalness: 0.35 }));
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28, 4.2, 0.8)), wallMat);
    backWall.position.set(0, 2.1, -18.0);
    backWall.receiveShadow = true;
    worldGroup.add(backWall);
    registerBox(-14.0, 14.0, 0, 4.2, -18.4, -17.6);

    for (const sx of [-13.6, 13.6]) {
      const sideWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 2.6, 34)), wallMat);
      sideWall.position.set(sx, 1.3, -2);
      sideWall.receiveShadow = true;
      worldGroup.add(sideWall);
      registerBox(sx - 0.4, sx + 0.4, 0, 2.6, -19.0, 15.0);
    }

    // Overhead yard banner
    const bannerTex = trackTex(createRangeSignTexture('CATAPULT RANGE', 'Hit targets in 3 layouts • 5 shots each', '#f97316'));
    const banner = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(6.4, 2.0)),
      trackMat(new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide }))
    );
    banner.position.set(0, 5.4, -17.4);
    worldGroup.add(banner);

    // Ammo Dispenser Console at (-4.6, 0, 8.4)
    const consoleMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 1.1, 0.7)), curbMat);
    consoleMesh.position.set(-4.6, 0.55, 8.4);
    consoleMesh.castShadow = true;
    worldGroup.add(consoleMesh);
    registerBox(-5.05, -4.15, 0, 1.1, 8.05, 8.75);

    const consoleCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.12, 0.55)), orangeGlowMat);
    consoleCap.position.set(-4.6, 1.12, 8.4);
    worldGroup.add(consoleCap);

    interactables.push({
      id: 'catapult-dispenser',
      position: new THREE.Vector3(-4.6, 0.7, 8.4),
      radius: 2.3,
      getLabel: () => (shotsRemaining > 0 ? `[T] Replenish Bay Ammo (${shotsRemaining} shots left)` : 'No shots remaining'),
      onInteract: () => {
        if (finished || stageClearTimer > 0) return;
        if (shotsRemaining <= 0) {
          uiRef?.showToast?.('No shots left in this layout!', 2.0);
          return;
        }
        replenishBayAmmo(true);
        playChime('pickupObj');
        uiRef?.showToast?.('Launch bay ammo replenished!', 1.8);
      },
    });

    // Curated Industrial Kit Props (Rule 3) with tight colliders (Rule 1)
    const placeKit = (base, file, pos, { scale = 1.0, rotY = 0, collider = true } = {}) =>
      loadGLTF(base, file)
        .then((gltf) => {
          if (!mounted || epoch !== mountEpoch || !worldGroup) return;
          const m = gltf.scene;
          m.scale.setScalar(scale);
          m.rotation.y = rotY;
          m.traverse((c) => {
            if (c.isMesh) {
              c.castShadow = true;
              c.receiveShadow = true;
            }
          });
          m.updateMatrixWorld(true);
          const b = new THREE.Box3().setFromObject(m);
          m.position.set(pos.x, pos.y - (isFinite(b.min.y) ? b.min.y : 0), pos.z);
          worldGroup.add(m);
          loadedGltfRoots.push(m);
          if (collider) {
            m.updateMatrixWorld(true);
            const wb = new THREE.Box3().setFromObject(m);
            if (isFinite(wb.min.x)) {
              registerBox(wb.min.x, wb.max.x, wb.min.y, wb.max.y, wb.min.z, wb.max.z);
            }
          }
        })
        .catch(() => {});

    placeKit(ASSET_KITS.INDUSTRIAL, 'crane.glb', new THREE.Vector3(-10.5, 0, -12.5), { scale: 1.4, rotY: 0.45 });
    placeKit(ASSET_KITS.INDUSTRIAL, 'traffic_barrier_2m.glb', new THREE.Vector3(-6.2, 0, 4.0), { scale: 1.0 });
    placeKit(ASSET_KITS.INDUSTRIAL, 'traffic_barrier_2m.glb', new THREE.Vector3(6.2, 0, 4.0), { scale: 1.0 });
    placeKit(ASSET_KITS.INDUSTRIAL, 'industrial_cone.glb', new THREE.Vector3(-4.8, 0, 5.2), { scale: 1.0 });
    placeKit(ASSET_KITS.INDUSTRIAL, 'industrial_cone.glb', new THREE.Vector3(4.8, 0, 5.2), { scale: 1.0 });
  }

  function spawnProjectileAtSlot(slot) {
    if (!worldGroup) return null;
    const grp = new THREE.Group();
    const yCenter = slot.isHeavy ? 0.42 : slot.isExplosive ? 0.30 : 0.28;
    grp.position.set(slot.x, yCenter, slot.z);

    if (slot.kind === 'orb') {
      const m = new THREE.Mesh(orbGeo, orbMat);
      m.castShadow = true;
      m.receiveShadow = true;
      grp.add(m);
    } else if (slot.kind === 'crate') {
      const box = new THREE.Mesh(crateGeo, crateMat);
      box.castShadow = true;
      box.receiveShadow = true;
      grp.add(box);
      const band = new THREE.Mesh(crateBandGeo, crateBandMat);
      grp.add(band);
    } else {
      const can = new THREE.Mesh(canisterGeo, canisterMat);
      can.castShadow = true;
      can.receiveShadow = true;
      grp.add(can);
      const band = new THREE.Mesh(canisterBandGeo, canisterBandMat);
      grp.add(band);
    }

    grp.userData = {
      vel: new THREE.Vector3(),
      angVel: 0,
      radius: slot.isHeavy ? 0.46 : 0.22,
      halfHeight: slot.isHeavy ? 0.36 : (slot.isExplosive ? 0.24 : 0.22),
      isHeavy: slot.isHeavy,
      isExplosive: slot.isExplosive,
      kind: slot.kind,
      isHeld: false,
      locked: shotsRemaining <= 0,
      projectileId: nextProjectileId++,
      isActiveShot: false,
      settled: false,
      flightTime: 0,
      detonated: false,
      lastPos: grp.position.clone(),
      prevVel: new THREE.Vector3(),
      hitTargetIds: new Set(),
    };

    worldGroup.add(grp);
    if (slot.isHeavy) physicsCrates.push(grp);
    else throwableCubes.push(grp);

    dispenserSlots.set(slot.kind, grp);
    return grp;
  }

  function clearAllProjectiles() {
    clearHeldObject();
    for (const arr of [physicsCrates, throwableCubes]) {
      for (const obj of arr) {
        if (obj.parent) obj.parent.remove(obj);
      }
      arr.length = 0;
    }
    trackedProjectiles.length = 0;
    dispenserSlots.clear();
  }

  function replenishBayAmmo(forceResetSlots = false) {
    if (shotsRemaining <= 0) return;
    if (forceResetSlots) {
      // Remove only unthrown bay projectiles currently sitting on pads
      for (const slot of DISPENSER_SLOTS) {
        const existing = dispenserSlots.get(slot.kind);
        if (existing && !existing.userData.isHeld && !existing.userData.isActiveShot) {
          if (existing.parent) existing.parent.remove(existing);
          const idxC = physicsCrates.indexOf(existing);
          if (idxC >= 0) physicsCrates.splice(idxC, 1);
          const idxT = throwableCubes.indexOf(existing);
          if (idxT >= 0) throwableCubes.splice(idxT, 1);
          dispenserSlots.delete(slot.kind);
        }
      }
    }

    for (const slot of DISPENSER_SLOTS) {
      const cur = dispenserSlots.get(slot.kind);
      const needsNew = !cur || cur.userData.isActiveShot || !cur.parent;
      if (needsNew) {
        spawnProjectileAtSlot(slot);
      } else {
        cur.userData.locked = false;
      }
    }
  }

  function clearStageObjects() {
    for (const col of stageColliders) disableBox(col);
    stageColliders.length = 0;
    activeTargets.length = 0;
    activeDestructibles.length = 0;

    for (const g of stageGeos) g.dispose();
    stageGeos.length = 0;
    for (const m of stageMats) m.dispose();
    stageMats.length = 0;

    if (stageGroup && stageGroup.parent) {
      stageGroup.parent.remove(stageGroup);
    }
    stageGroup = null;
  }

  function buildStage(idx) {
    clearStageObjects();
    clearAllProjectiles();

    const layout = LAYOUTS[idx];
    shotsRemaining = SHOTS_PER_LAYOUT;
    outOfAmmoTimer = 0;
    stageClearTimer = 0;
    dispenserReplenishTimer = 0;

    stageGroup = new THREE.Group();
    worldGroup.add(stageGroup);

    const towerMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.35 });
    const coverMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.55 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.85 });
    stageMats.push(towerMat, coverMat, stripeMat);

    // 1. Structures (Towers & Cover Walls)
    for (const st of layout.structures) {
      const geo = new THREE.BoxGeometry(st.w, st.h, st.d);
      stageGeos.push(geo);
      const mesh = new THREE.Mesh(geo, st.kind === 'cover' ? coverMat : towerMat);
      mesh.position.set(st.x, st.topY - st.h * 0.5, st.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      stageGroup.add(mesh);

      const capGeo = new THREE.BoxGeometry(st.w + 0.04, 0.08, st.d + 0.04);
      stageGeos.push(capGeo);
      const cap = new THREE.Mesh(capGeo, stripeMat);
      cap.position.set(st.x, st.topY - 0.06, st.z);
      stageGroup.add(cap);

      const col = registerBox(
        st.x - st.w * 0.5, st.x + st.w * 0.5,
        0, st.topY,
        st.z - st.d * 0.5, st.z + st.d * 0.5
      );
      stageColliders.push(col);
    }

    // 2. Mandatory Bullseye Targets
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.4 });
    const outerMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.55 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
    const bullMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.9 });
    stageMats.push(standMat, outerMat, innerMat, bullMat);

    for (const t of layout.targets) {
      const tGroup = new THREE.Group();
      tGroup.position.set(t.x, t.y, t.z);

      const outerGeo = new THREE.CylinderGeometry(t.radius, t.radius, 0.16, 28);
      outerGeo.rotateX(Math.PI / 2);
      stageGeos.push(outerGeo);
      const outer = new THREE.Mesh(outerGeo, outerMat);
      outer.castShadow = true;
      tGroup.add(outer);

      const innerGeo = new THREE.CylinderGeometry(t.radius * 0.62, t.radius * 0.62, 0.18, 24);
      innerGeo.rotateX(Math.PI / 2);
      stageGeos.push(innerGeo);
      const inner = new THREE.Mesh(innerGeo, innerMat);
      tGroup.add(inner);

      const bullGeo = new THREE.CylinderGeometry(t.radius * 0.28, t.radius * 0.28, 0.2, 20);
      bullGeo.rotateX(Math.PI / 2);
      stageGeos.push(bullGeo);
      const bull = new THREE.Mesh(bullGeo, bullMat);
      tGroup.add(bull);

      // Stand post down to support surface (unless supported by crates)
      if (!t.supportedByIds) {
        const postH = t.y;
        const postGeo = new THREE.CylinderGeometry(0.1, 0.14, postH, 10);
        stageGeos.push(postGeo);
        const post = new THREE.Mesh(postGeo, standMat);
        post.position.set(0, -postH * 0.5, 0);
        post.castShadow = true;
        tGroup.add(post);
      }

      stageGroup.add(tGroup);

      // Tight collider so trajectory preview & landing reticle snap onto the target disc!
      const col = registerBox(
        t.x - t.radius * 0.9, t.x + t.radius * 0.9,
        t.y - t.radius * 0.9, t.y + t.radius * 0.9,
        t.z - 0.14, t.z + 0.14
      );
      stageColliders.push(col);

      activeTargets.push({
        id: t.id,
        group: tGroup,
        pos: new THREE.Vector3(t.x, t.y, t.z),
        radius: t.radius,
        collider: col,
        supportedByIds: t.supportedByIds || null,
        hit: false,
      });
    }

    // 3. Destructible Crates & Barrels
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78, metalness: 0.1 });
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.4, roughness: 0.45, metalness: 0.45 });
    const dCrateGeo = new THREE.BoxGeometry(0.84, 0.84, 0.84);
    const dBarrelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.88, 14);
    stageMats.push(woodMat, barrelMat);
    stageGeos.push(dCrateGeo, dBarrelGeo);

    for (const d of layout.destructibles) {
      const isBarrel = d.kind === 'barrel';
      const mesh = new THREE.Mesh(isBarrel ? dBarrelGeo : dCrateGeo, isBarrel ? barrelMat : woodMat);
      mesh.position.set(d.x, d.y, d.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      stageGroup.add(mesh);

      const half = isBarrel ? 0.38 : 0.42;
      const col = registerBox(
        d.x - half, d.x + half,
        d.y - half, d.y + half,
        d.z - half, d.z + half
      );
      stageColliders.push(col);

      activeDestructibles.push({
        id: d.id,
        mesh,
        pos: new THREE.Vector3(d.x, d.y, d.z),
        radius: 0.56,
        isBarrel,
        collider: col,
        destroyed: false,
      });
    }

    replenishBayAmmo(false);
    updateHud(true);
    uiRef?.showToast?.(`${layout.name} — ${layout.hint}`, 3.4);
  }

  function emitValidatedTargetHit(proj, target, hitPoint) {
    if (target.hit) return;
    if (proj && proj.userData.hitTargetIds.has(target.id)) return;

    target.hit = true;
    if (proj) proj.userData.hitTargetIds.add(target.id);
    disableBox(target.collider);

    // Bullseye multiplier zones based on radial distance from target center
    const radialDist = hitPoint
      ? Math.hypot(hitPoint.x - target.pos.x, hitPoint.y - target.pos.y)
      : target.radius * 0.5;
    let zone = 'OUTER';
    let points = 100;
    if (radialDist <= target.radius * 0.32) {
      zone = 'BULLSEYE!';
      points = 350;
    } else if (radialDist <= target.radius * 0.65) {
      zone = 'INNER 2X';
      points = 200;
    }

    score += points;
    totalHits += 1;
    const speed = proj ? proj.userData.vel.length() : 0;
    hitEvents.push({
      projectileId: proj ? proj.userData.projectileId : 'blast',
      targetId: target.id,
      speed: Number(speed.toFixed(2)),
      zone,
      points,
    });

    target.group.visible = false;
    playChime(zone === 'BULLSEYE!' ? 'bullseye' : 'deposit');
    spawnShockwave(target.pos, zone === 'BULLSEYE!' ? 0xfacc15 : 0xf97316, 2.3);
    spawnBurst(target.pos, zone === 'BULLSEYE!' ? 0xfacc15 : 0x38bdf8, 26, 4.8);
    uiRef?.showToast?.(`${zone} +${points} pts`, 1.8);
  }

  function destroyDestructible(dest, proj = null) {
    if (dest.destroyed) return;
    dest.destroyed = true;
    if (proj) proj.userData.hitTargetIds.add(dest.id);
    disableBox(dest.collider);
    dest.mesh.visible = false;
    score += 75;
    playChime(dest.isBarrel ? 'explode' : 'punch3');
    spawnBurst(dest.pos, dest.isBarrel ? 0xef4444 : 0xf59e0b, 20, 4.2);

    // Check if any elevated target depended on this destructible support stack
    for (const t of activeTargets) {
      if (!t.hit && t.supportedByIds && t.supportedByIds.includes(dest.id)) {
        emitValidatedTargetHit(proj, t, t.pos);
      }
    }
  }

  function detonateCanister(proj) {
    if (!proj || proj.userData.detonated) return;
    proj.userData.detonated = true;
    proj.userData.settled = true;
    const center = proj.position.clone();
    const blastRadius = 3.2;

    playChime('explode');
    spawnShockwave(center, 0xef4444, blastRadius);
    spawnBurst(center, 0xf97316, 32, 5.6);

    for (const d of activeDestructibles) {
      if (!d.destroyed && center.distanceTo(d.pos) <= blastRadius) {
        destroyDestructible(d, proj);
      }
    }
    for (const t of activeTargets) {
      if (!t.hit && center.distanceTo(t.pos) <= blastRadius) {
        emitValidatedTargetHit(proj, t, t.pos);
      }
    }

    // Remove spent canister cleanly
    if (proj.parent) proj.parent.remove(proj);
    const idxT = throwableCubes.indexOf(proj);
    if (idxT >= 0) throwableCubes.splice(idxT, 1);
  }

  function onProjectileThrown(thrownObj) {
    if (!mounted || disposed || finished || stageClearTimer > 0) return;
    if (shotsRemaining <= 0) return;

    shotsRemaining = Math.max(0, shotsRemaining - 1);
    totalThrowsUsed += 1;

    thrownObj.userData.isActiveShot = true;
    thrownObj.userData.settled = false;
    thrownObj.userData.flightTime = 0;
    thrownObj.userData.lastPos.copy(thrownObj.position);
    thrownObj.userData.prevVel.copy(thrownObj.userData.vel);
    thrownObj.userData.hitTargetIds = new Set();
    trackedProjectiles.push(thrownObj);

    if (shotsRemaining === 0) {
      outOfAmmoTimer = 0;
      for (const obj of [...physicsCrates, ...throwableCubes]) {
        if (!obj.userData.isActiveShot) obj.userData.locked = true;
      }
    } else {
      dispenserReplenishTimer = 0.55;
    }

    updateHud(true);
  }

  function updateHud(force = false) {
    if (!uiRef) return;
    const remainingTargets = activeTargets.filter((t) => !t.hit).length;
    const layoutStr = `${layoutIndex + 1}/${TOTAL_LAYOUTS}`;
    const sig = `${score}|${shotsRemaining}|${remainingTargets}|${layoutStr}|${finished}`;
    if (!force && sig === lastHudSignature) return;
    lastHudSignature = sig;

    const layout = LAYOUTS[layoutIndex];
    let objective = `${layout.name} • Targets left: ${remainingTargets}`;
    if (finished) {
      objective = `Range Complete! Final Score: ${score} pts`;
    } else if (stageClearTimer > 0) {
      objective = `Layout Cleared! Advancing to next range...`;
    }

    uiRef.setStats({
      carriedLabel: 'Score:',
      carried: `${score}`,
      coresLabel: `L${layoutStr} Shots:`,
      cores: `${shotsRemaining} / ${SHOTS_PER_LAYOUT}`,
      objective,
      victory: finished,
    });
  }

  return {
    id: 'catapult',
    name: 'Catapult',
    subtitle: 'Slingshot Range',
    spawnPosition: spawnPos.clone(),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Retry Range',

    mount(ui) {
      uiRef = ui;
      mounted = true;
      disposed = false;
      const epoch = ++mountEpoch;

      setAtmosphere({
        background: 0x1a1724,
        fogColor: 0x1a1724,
        fogNear: 28,
        fogFar: 90,
        lightPos: [12, 22, 12],
        lightTarget: [0, 1, -4],
        shadowExtent: 22,
        shadowFar: 65,
        hemiSky: 0xffedd5,
        hemiGround: 0x1e293b,
        hemiIntensity: 1.2,
      });

      worldGroup = new THREE.Group();
      scene.add(worldGroup);

      initSharedProjectileAssets();
      buildYardEnvironment(epoch);
      setThrowObserver(onProjectileThrown);
    },

    start() {
      layoutIndex = 0;
      shotsRemaining = SHOTS_PER_LAYOUT;
      totalThrowsUsed = 0;
      totalHits = 0;
      score = 0;
      finished = false;
      stageClearTimer = 0;
      outOfAmmoTimer = 0;
      dispenserReplenishTimer = 0;
      hitEvents.length = 0;
      lastHudSignature = '';
      buildStage(0);
    },

    reset(ui) {
      uiRef = ui || uiRef;
      this.start();
    },

    clampPosition(pos) {
      pos.x = THREE.MathUtils.clamp(pos.x, -LAUNCH_X_LIMIT, LAUNCH_X_LIMIT);
      pos.z = THREE.MathUtils.clamp(pos.z, LAUNCH_Z_MIN, LAUNCH_Z_MAX);
    },

    clampDynamicObject(obj) {
      obj.position.x = THREE.MathUtils.clamp(obj.position.x, -12.8, 12.8);
      if (obj.position.z < RANGE_Z_MIN) {
        obj.position.z = RANGE_Z_MIN;
        obj.userData.vel.z *= -0.4;
      } else if (obj.position.z > 13.5) {
        obj.position.z = 13.5;
        obj.userData.vel.z *= -0.4;
      }
    },

    update(dt, elapsed, raveObj, ui, onVictory) {
      if (!mounted || disposed) return;
      uiRef = ui || uiRef;

      if (finished) return;

      // Replenish dispenser slots smoothly
      if (dispenserReplenishTimer > 0) {
        dispenserReplenishTimer -= dt;
        if (dispenserReplenishTimer <= 0) {
          replenishBayAmmo(false);
        }
      }

      // Pulse unhit target centers subtly
      for (const t of activeTargets) {
        if (!t.hit) {
          const s = 1.0 + Math.sin(elapsed * 3.2 + t.pos.x) * 0.035;
          t.group.scale.setScalar(s);
        }
      }

      // Check active projectiles (swept collision against targets & destructibles)
      let anyInFlight = false;
      for (const proj of trackedProjectiles) {
        if (proj.userData.settled || proj.userData.isHeld || !proj.parent) continue;
        proj.userData.flightTime += dt;

        const a = proj.userData.lastPos;
        const b = proj.position;
        const pRadius = proj.userData.radius || 0.22;

        // 1. Check Mandatory Targets
        for (const t of activeTargets) {
          if (t.hit || proj.userData.hitTargetIds.has(t.id)) continue;
          const hitInfo = closestPointDistSqOnSegment(
            a.x, a.y, a.z, b.x, b.y, b.z,
            t.pos.x, t.pos.y, t.pos.z
          );
          const hitDist = t.radius + pRadius + 0.16;
          if (hitInfo.distSq <= hitDist * hitDist) {
            emitValidatedTargetHit(proj, t, { x: hitInfo.cx, y: hitInfo.cy, z: hitInfo.cz });
            if (proj.userData.isExplosive && !proj.userData.detonated) {
              detonateCanister(proj);
              break;
            }
          }
        }

        if (proj.userData.detonated) continue;

        // 2. Check Destructibles
        for (const d of activeDestructibles) {
          if (d.destroyed || proj.userData.hitTargetIds.has(d.id)) continue;
          const hitInfo = closestPointDistSqOnSegment(
            a.x, a.y, a.z, b.x, b.y, b.z,
            d.pos.x, d.pos.y, d.pos.z
          );
          const hitDist = d.radius + pRadius + 0.14;
          if (hitInfo.distSq <= hitDist * hitDist) {
            destroyDestructible(d, proj);
            if (proj.userData.isExplosive && !proj.userData.detonated) {
              detonateCanister(proj);
              break;
            }
          }
        }

        if (proj.userData.detonated) continue;

        // 3. Explosive Canister floor/cover impact trigger
        if (proj.userData.isExplosive && proj.userData.flightTime > 0.12) {
          const hitFloor = proj.position.y <= (proj.userData.halfHeight || 0.24) + 0.08 && proj.userData.vel.y <= 0.1;
          const dvSq = proj.userData.prevVel.distanceToSquared(proj.userData.vel);
          const sharpImpact = dvSq > 16.0;
          if (hitFloor || sharpImpact) {
            detonateCanister(proj);
            continue;
          }
        }

        proj.userData.lastPos.copy(proj.position);
        proj.userData.prevVel.copy(proj.userData.vel);

        // Determine if projectile has settled
        const speedSq = proj.userData.vel.lengthSq();
        const lowToGround = proj.position.y <= (proj.userData.halfHeight || 0.36) + 0.12;
        if (proj.userData.flightTime > 3.8 || (proj.userData.flightTime > 0.45 && speedSq < 0.08 && lowToGround)) {
          proj.userData.settled = true;
        } else {
          anyInFlight = true;
        }
      }

      // Check stage clear
      const remainingTargets = activeTargets.filter((t) => !t.hit).length;
      if (remainingTargets === 0 && stageClearTimer === 0) {
        const spareBonus = shotsRemaining * 150;
        if (spareBonus > 0) {
          score += spareBonus;
          uiRef?.showToast?.(`Layout ${layoutIndex + 1} Cleared! +${spareBonus} Spare Shot Bonus!`, 2.2);
        } else {
          uiRef?.showToast?.(`Layout ${layoutIndex + 1} Cleared!`, 2.0);
        }
        stageClearTimer = 1.4;
        updateHud(true);
      }

      if (stageClearTimer > 0) {
        stageClearTimer -= dt;
        if (stageClearTimer <= 0) {
          stageClearTimer = 0;
          if (layoutIndex + 1 < TOTAL_LAYOUTS) {
            layoutIndex += 1;
            resetPlayer(spawnPos, Math.PI);
            controls.target.set(spawnPos.x, spawnPos.y + 0.8, spawnPos.z);
            camera.position.set(spawnPos.x, spawnPos.y + 3.0, spawnPos.z + 4.4);
            buildStage(layoutIndex);
          } else {
            finished = true;
            onVictory?.();
            updateHud(true);
            context?.finish({
              outcome: 'win',
              score,
              summary: `All 3 Layouts Cleared • Hits: ${totalHits} • Throws: ${totalThrowsUsed}`,
            });
          }
        }
        return;
      }

      // Check out-of-ammo failure after last projectile settles or bounded timeout
      if (shotsRemaining === 0 && remainingTargets > 0) {
        outOfAmmoTimer += dt;
        if (!anyInFlight || outOfAmmoTimer >= 4.0) {
          finished = true;
          updateHud(true);
          context?.finish({
            outcome: 'lose',
            score,
            summary: `Out of shots on Layout ${layoutIndex + 1}/${TOTAL_LAYOUTS} • Hits: ${totalHits}`,
          });
          return;
        }
      }

      updateHud();
    },

    unmount() {
      this.dispose();
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      mounted = false;
      mountEpoch += 1;

      setThrowObserver(null);
      clearStageObjects();
      clearAllProjectiles();

      for (const root of loadedGltfRoots) disposeObjectTree(root);
      loadedGltfRoots.length = 0;

      for (const geo of disposableGeos) geo.dispose();
      disposableGeos.length = 0;
      for (const mat of disposableMats) mat.dispose();
      disposableMats.length = 0;
      for (const tex of disposableTexs) tex.dispose();
      disposableTexs.length = 0;

      if (worldGroup) {
        scene.remove(worldGroup);
        worldGroup = null;
      }

      resetAtmosphere();
      uiRef?.setStats({ carriedLabel: 'Carried:', coresLabel: 'Deposited:' });
    },
  };
}
