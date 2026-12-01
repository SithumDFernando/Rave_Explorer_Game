// hall.js — Industrial logistics hall, conveyor belt, sorting bins, and machinery for Factory Frenzy

import * as THREE from 'three';
import { boxColliders, interactables } from '../../worlds/worldState.js';
import { ASSET_KITS } from '../../worlds/assetPaths.js';
import { loadGLTF, trackGeo, trackMat } from '../resources.js';
import {
  BELT_Z,
  BELT_START_X,
  BELT_END_X,
  HALL_BOUNDS,
  BIN_LAYOUTS,
  PACKAGE_TYPES,
} from './config.js';

function addBoxCollider(world, minX, maxX, minY, maxY, minZ, maxZ) {
  const c = { minX, maxX, minY, maxY, minZ, maxZ };
  boxColliders.push(c);
  world.activeColliders.push(c);
  return c;
}

function addInteractable(world, entry) {
  interactables.push(entry);
  world.activeInteractables.push(entry);
  return entry;
}

function createShapeIconMesh(typeId, colorInt, world) {
  const mat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: colorInt,
      emissive: colorInt,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.6,
    })
  );

  let geo;
  if (typeId === 'cube') {
    geo = trackGeo(world, new THREE.BoxGeometry(0.48, 0.48, 0.48));
  } else if (typeId === 'cylinder') {
    geo = trackGeo(world, new THREE.CylinderGeometry(0.26, 0.26, 0.52, 20));
  } else {
    geo = trackGeo(world, new THREE.OctahedronGeometry(0.32, 0));
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function buildSortingBin(world, binDef, onPlaceAttempt) {
  const binGroup = new THREE.Group();
  binGroup.position.set(binDef.x, 0, binDef.z);
  world.group.add(binGroup);

  const darkSteelMat = world.sharedMats.darkSteel;
  const trimMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: binDef.colorInt,
      emissive: binDef.colorInt,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.7,
    })
  );

  // Pedestal base
  const baseGeo = trackGeo(world, new THREE.BoxGeometry(1.7, 0.75, 1.4));
  const baseMesh = new THREE.Mesh(baseGeo, darkSteelMat);
  baseMesh.position.y = 0.375;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  binGroup.add(baseMesh);

  // Solid collider for the bin pedestal
  addBoxCollider(
    world,
    binDef.x - 0.85,
    binDef.x + 0.85,
    0,
    0.75,
    binDef.z - 0.7,
    binDef.z + 0.7
  );

  // Glowing top receptor pad (offset slightly above pedestal to prevent Z-fighting)
  const padGeo = trackGeo(world, new THREE.BoxGeometry(1.42, 0.06, 1.12));
  const padMesh = new THREE.Mesh(padGeo, trimMat);
  padMesh.position.y = 0.78;
  binGroup.add(padMesh);

  // Rear sign post + floating shape hologram
  const postGeo = trackGeo(world, new THREE.BoxGeometry(0.18, 1.55, 0.18));
  const postMesh = new THREE.Mesh(postGeo, darkSteelMat);
  postMesh.position.set(0, 1.15, 0.56);
  postMesh.castShadow = true;
  binGroup.add(postMesh);

  const iconMesh = createShapeIconMesh(binDef.typeId, binDef.colorInt, world);
  iconMesh.position.set(0, 1.92, 0.25);
  binGroup.add(iconMesh);

  // Floor zone indicator ring (offset +0.015 above floor)
  const zoneGeo = trackGeo(world, new THREE.RingGeometry(1.05, 1.22, 24));
  zoneGeo.rotateX(-Math.PI / 2);
  const zoneMat = trackMat(
    world,
    new THREE.MeshBasicMaterial({
      color: binDef.colorInt,
      transparent: true,
      opacity: 0.55,
    })
  );
  const zoneMesh = new THREE.Mesh(zoneGeo, zoneMat);
  zoneMesh.position.y = 0.015;
  binGroup.add(zoneMesh);

  world.binVisuals.push({ typeId: binDef.typeId, iconMesh, padMesh, trimMat });

  addInteractable(world, {
    id: `factory-bin-${binDef.typeId}`,
    position: new THREE.Vector3(binDef.x, 0.8, binDef.z - 0.85),
    radius: 2.3,
    getLabel: () => `[T] Place in ${binDef.label}`,
    onInteract: () => onPlaceAttempt(binDef),
  });
}

function placeStaticGLB(world, epoch, kitPath, file, pos, opts = {}) {
  const { rotY = 0, scale = 1.0, collider = true, minHeight = 0 } = opts;
  return loadGLTF(kitPath, file)
    .then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch || !world.group) return null;
      const model = gltf.scene;
      model.position.copy(pos);
      model.rotation.y = rotY;
      model.scale.setScalar(scale);
      model.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      world.group.add(model);

      if (collider) {
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        if (!box.isEmpty()) {
          const maxY = Math.max(box.max.y, box.min.y + minHeight);
          addBoxCollider(world, box.min.x, box.max.x, box.min.y, maxY, box.min.z, box.max.z);
        }
      }
      return model;
    })
    .catch((err) => {
      console.warn(`[FactoryFrenzy] Failed to load ${file}:`, err);
      return null;
    });
}

export function createPackageMesh(typeId, world) {
  const def = PACKAGE_TYPES.find((p) => p.id === typeId) || PACKAGE_TYPES[0];
  const group = new THREE.Group();

  const bodyMat = world.packageMats[typeId];
  const frameMat = world.sharedMats.darkSteel;

  if (typeId === 'cube') {
    const body = new THREE.Mesh(world.packageGeos.cubeBody, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const band = new THREE.Mesh(world.packageGeos.cubeBand, frameMat);
    group.add(band);
  } else if (typeId === 'cylinder') {
    const body = new THREE.Mesh(world.packageGeos.cylBody, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const capTop = new THREE.Mesh(world.packageGeos.cylCap, frameMat);
    capTop.position.y = 0.23;
    group.add(capTop);

    const capBot = new THREE.Mesh(world.packageGeos.cylCap, frameMat);
    capBot.position.y = -0.23;
    group.add(capBot);
  } else {
    const body = new THREE.Mesh(world.packageGeos.prismBody, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const ring = new THREE.Mesh(world.packageGeos.prismRing, frameMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
  }

  return { group, def };
}

export function buildFactoryHall(world, { onPlaceAttempt, onToggleBelt }) {
  const epoch = world.mountEpoch;

  // Shared materials
  const floorMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.78,
      metalness: 0.25,
    })
  );
  const darkSteelMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.75,
    })
  );
  const wallMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.65,
      metalness: 0.45,
    })
  );
  const hazardMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0xeab308,
      emissiveIntensity: 0.3,
      roughness: 0.4,
      metalness: 0.5,
    })
  );

  world.sharedMats = { floor: floorMat, darkSteel: darkSteelMat, wall: wallMat, hazard: hazardMat };

  // Prebuild shared package geometries and materials (zero per-spawn allocation)
  world.packageGeos = {
    cubeBody: trackGeo(world, new THREE.BoxGeometry(0.46, 0.46, 0.46)),
    cubeBand: trackGeo(world, new THREE.BoxGeometry(0.49, 0.10, 0.49)),
    cylBody: trackGeo(world, new THREE.CylinderGeometry(0.23, 0.23, 0.48, 16)),
    cylCap: trackGeo(world, new THREE.CylinderGeometry(0.25, 0.25, 0.06, 16)),
    prismBody: trackGeo(world, new THREE.OctahedronGeometry(0.30, 0)),
    prismRing: trackGeo(world, new THREE.TorusGeometry(0.26, 0.035, 10, 20)),
  };
  world.packageMats = {};
  for (const p of PACKAGE_TYPES) {
    world.packageMats[p.id] = trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: p.colorInt,
        emissive: p.colorInt,
        emissiveIntensity: 0.35,
        roughness: 0.28,
        metalness: 0.45,
      })
    );
  }

  // Main floor slab
  const width = HALL_BOUNDS.maxX - HALL_BOUNDS.minX;
  const depth = HALL_BOUNDS.maxZ - HALL_BOUNDS.minZ;
  const floorGeo = trackGeo(world, new THREE.BoxGeometry(width, 0.4, depth));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, -0.2, 0);
  floorMesh.receiveShadow = true;
  world.group.add(floorMesh);

  // Subtle floor grid overlay (offset +0.01 to avoid Z-fighting)
  const grid = new THREE.GridHelper(20, 20, 0x475569, 0x263449);
  grid.position.y = 0.01;
  world.group.add(grid);

  // Perimeter safety walls with solid colliders
  const wallH = 2.4;
  const wallT = 0.6;
  const walls = [
    { x: 0, z: HALL_BOUNDS.minZ - wallT * 0.5, w: width + wallT * 2, d: wallT },
    { x: 0, z: HALL_BOUNDS.maxZ + wallT * 0.5, w: width + wallT * 2, d: wallT },
    { x: HALL_BOUNDS.minX - wallT * 0.5, z: 0, w: wallT, d: depth },
    { x: HALL_BOUNDS.maxX + wallT * 0.5, z: 0, w: wallT, d: depth },
  ];
  for (const w of walls) {
    const geo = trackGeo(world, new THREE.BoxGeometry(w.w, wallH, w.d));
    const mesh = new THREE.Mesh(geo, wallMat);
    mesh.position.set(w.x, wallH * 0.5, w.z);
    mesh.receiveShadow = true;
    world.group.add(mesh);
    addBoxCollider(world, w.x - w.w * 0.5, w.x + w.w * 0.5, 0, wallH, w.z - w.d * 0.5, w.z + w.d * 0.5);
  }

  // Continuous conveyor belt AABB collider (top at Y = 0.42, visual belt top = 0.40)
  addBoxCollider(world, -7.0, 7.0, 0, 0.42, BELT_Z - 0.54, BELT_Z + 0.54);

  // Spawn Gate (left) & Exit Chute (right)
  const gateGeo = trackGeo(world, new THREE.BoxGeometry(0.9, 1.7, 1.4));
  const spawnGate = new THREE.Mesh(gateGeo, darkSteelMat);
  spawnGate.position.set(BELT_START_X - 0.8, 0.85, BELT_Z);
  spawnGate.castShadow = true;
  spawnGate.receiveShadow = true;
  world.group.add(spawnGate);
  addBoxCollider(world, BELT_START_X - 1.25, BELT_START_X - 0.35, 0, 1.7, BELT_Z - 0.7, BELT_Z + 0.7);

  const exitGate = new THREE.Mesh(gateGeo, darkSteelMat);
  exitGate.position.set(BELT_END_X + 0.7, 0.85, BELT_Z);
  exitGate.castShadow = true;
  exitGate.receiveShadow = true;
  world.group.add(exitGate);
  addBoxCollider(world, BELT_END_X + 0.25, BELT_END_X + 1.15, 0, 1.7, BELT_Z - 0.7, BELT_Z + 0.7);

  // Hazard strip in front of conveyor (offset +0.015)
  const stripGeo = trackGeo(world, new THREE.BoxGeometry(14.0, 0.02, 0.25));
  const stripMesh = new THREE.Mesh(stripGeo, hazardMat);
  stripMesh.position.set(0, 0.015, BELT_Z + 0.78);
  world.group.add(stripMesh);

  // Build the 3 color- & shape-coded sorting bins
  for (const binDef of BIN_LAYOUTS) {
    buildSortingBin(world, binDef, onPlaceAttempt);
  }

  // Conveyor Pause Lever interactable
  addInteractable(world, {
    id: 'factory-belt-lever',
    position: new THREE.Vector3(0, 0.6, -1.0),
    radius: 2.0,
    getLabel: () => (world.beltPaused ? '[T] Resume Conveyor Belt' : '[T] Pause Conveyor Belt'),
    onInteract: () => onToggleBelt(),
  });

  // Load reusable Industrial Kit GLTFs
  for (const cx of [-6.0, -4.0, -2.0, 0.0, 2.0, 4.0, 6.0]) {
    placeStaticGLB(world, epoch, ASSET_KITS.INDUSTRIAL, 'conveyor_long_sides.glb', new THREE.Vector3(cx, 0, BELT_Z), {
      collider: false,
    });
  }

  placeStaticGLB(world, epoch, ASSET_KITS.INDUSTRIAL, 'lever_single.glb', new THREE.Vector3(0, 0, -1.0), {
    scale: 0.95,
    minHeight: 0.65,
  }).then((m) => {
    if (!m) return;
    world.leverHandle = m.getObjectByName('handle') || null;
    if (world.leverHandle) world.leverHandle.rotation.z = -0.55;
  });

  placeStaticGLB(world, epoch, ASSET_KITS.INDUSTRIAL, 'robot_arm_a.glb', new THREE.Vector3(-3.5, 0, -6.2), {
    scale: 1.2,
  }).then((m) => {
    if (!m) return;
    world.robotBase = m.getObjectByName('element-a') || m;
    world.robotArmB = m.getObjectByName('element-b') || null;
    world.robotArmD = m.getObjectByName('element-d') || null;
  });

  placeStaticGLB(world, epoch, ASSET_KITS.INDUSTRIAL, 'piston_round.glb', new THREE.Vector3(3.5, 0, -6.2), {
    scale: 1.15,
  }).then((m) => {
    if (!m) return;
    world.pistonArm = m.getObjectByName('arm') || null;
    world.pistonTop = m.getObjectByName('top') || null;
  });

  placeStaticGLB(world, epoch, ASSET_KITS.INDUSTRIAL, 'crane.glb', new THREE.Vector3(-8.4, 0, -6.4), {
    rotY: -Math.PI * 0.25,
    scale: 1.0,
  });

  placeStaticGLB(world, epoch, ASSET_KITS.INDUSTRIAL, 'bollard_steel.glb', new THREE.Vector3(-8.0, 0, 3.4));
  placeStaticGLB(world, epoch, ASSET_KITS.INDUSTRIAL, 'bollard_steel.glb', new THREE.Vector3(8.0, 0, 3.4));
}
