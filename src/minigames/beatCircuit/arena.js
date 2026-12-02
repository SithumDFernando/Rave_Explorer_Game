// arena.js — Purple arcade dance grid, 4 directional floor pads, timing rings, and beat pillars

import * as THREE from 'three';
import { boxColliders, cameraColliders } from '../../worlds/worldState.js';
import { ASSET_KITS } from '../../worlds/assetPaths.js';
import { loadGLTF, trackGeo, trackMat } from '../resources.js';
import { ARENA_HALF_SIZE, WALL_HEIGHT, PAD_DEFS, BEAT_ACCENT } from './config.js';

function addTrackedCollider(world, minX, maxX, minY, maxY, minZ, maxZ) {
  const c = { minX, maxX, minY, maxY, minZ, maxZ };
  boxColliders.push(c);
  world.activeColliders.push(c);
  return c;
}

function loadOptionalGLTF(world, epoch, kitPath, file, pos, opts = {}) {
  const { rotY = 0, scale = 1.0 } = opts;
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
      return model;
    })
    .catch((err) => {
      console.warn(`[BeatCircuit] Failed to load ${file}:`, err);
      return null;
    });
}

export function buildBeatArena(world) {
  const epoch = world.mountEpoch;
  const totalSize = ARENA_HALF_SIZE * 2;

  // 1. Purple arcade floor & neon grid
  const floorMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x150b2e,
      roughness: 0.65,
      metalness: 0.35,
    })
  );
  const floorGeo = trackGeo(world, new THREE.PlaneGeometry(totalSize, totalSize));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  world.group.add(floor);

  const grid = new THREE.GridHelper(totalSize, 16, 0x9333ea, 0x2e1065);
  grid.position.y = 0.008;
  world.group.add(grid);

  // 2. Perimeter walls (solid + camera colliders)
  const wallMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x1e103d,
      roughness: 0.55,
      metalness: 0.45,
    })
  );
  const wallSpecs = [
    { x: 0, z: -ARENA_HALF_SIZE - 0.35, w: totalSize + 1.4, d: 0.7 },
    { x: 0, z: ARENA_HALF_SIZE + 0.35, w: totalSize + 1.4, d: 0.7 },
    { x: -ARENA_HALF_SIZE - 0.35, z: 0, w: 0.7, d: totalSize },
    { x: ARENA_HALF_SIZE + 0.35, z: 0, w: 0.7, d: totalSize },
  ];
  for (const ws of wallSpecs) {
    const geo = trackGeo(world, new THREE.BoxGeometry(ws.w, WALL_HEIGHT, ws.d));
    const mesh = new THREE.Mesh(geo, wallMat);
    mesh.position.set(ws.x, WALL_HEIGHT / 2, ws.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.group.add(mesh);

    addTrackedCollider(
      world,
      ws.x - ws.w / 2,
      ws.x + ws.w / 2,
      0,
      WALL_HEIGHT,
      ws.z - ws.d / 2,
      ws.z + ws.d / 2
    );
    cameraColliders.push(mesh);
    world.activeCameraColliders.push(mesh);
  }

  // 3. Center hub pad
  const centerGeo = trackGeo(world, new THREE.CylinderGeometry(0.85, 0.92, 0.06, 24));
  const centerMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x2e1065,
      emissive: BEAT_ACCENT,
      emissiveIntensity: 0.25,
      roughness: 0.4,
      metalness: 0.6,
    })
  );
  const centerPad = new THREE.Mesh(centerGeo, centerMat);
  centerPad.position.set(0, 0.03, 0);
  centerPad.receiveShadow = true;
  world.group.add(centerPad);

  // 4. Four directional beat pads + approach timing rings
  const padGeo = trackGeo(world, new THREE.CylinderGeometry(1.02, 1.1, 0.08, 28));
  const arrowGeo = trackGeo(world, new THREE.ConeGeometry(0.32, 0.56, 3));
  arrowGeo.rotateX(-Math.PI / 2);
  arrowGeo.scale(1, 0.12, 1);

  const ringGeo = trackGeo(world, new THREE.RingGeometry(0.95, 1.12, 32));
  const approachGeo = trackGeo(world, new THREE.RingGeometry(0.98, 1.12, 32));

  for (const def of PAD_DEFS) {
    const padMat = trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        emissive: def.color,
        emissiveIntensity: 0.18,
        roughness: 0.35,
        metalness: 0.65,
      })
    );
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.set(def.x, 0.04, def.z);
    padMesh.receiveShadow = true;
    world.group.add(padMesh);

    const arrowMat = trackMat(
      world,
      new THREE.MeshBasicMaterial({ color: def.color })
    );
    const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
    arrowMesh.position.set(def.x, 0.09, def.z);
    arrowMesh.rotation.y = def.rotY;
    world.group.add(arrowMesh);

    const baseRingMat = trackMat(
      world,
      new THREE.MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      })
    );
    const baseRing = new THREE.Mesh(ringGeo, baseRingMat);
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.set(def.x, 0.018, def.z);
    world.group.add(baseRing);

    const approachMat = trackMat(
      world,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      })
    );
    const approachRing = new THREE.Mesh(approachGeo, approachMat);
    approachRing.rotation.x = -Math.PI / 2;
    approachRing.position.set(def.x, 0.025, def.z);
    approachRing.visible = false;
    world.group.add(approachRing);

    world.pads.set(def.id, {
      ...def,
      padMesh,
      padMat,
      baseRingMat,
      approachRing,
      approachMat,
      flashTimer: 0,
    });
  }

  // 5. Corner Beat Pillars & Stage Lights
  const pillarGeo = trackGeo(world, new THREE.CylinderGeometry(0.32, 0.38, 2.8, 12));
  const corners = [
    { x: -5.8, z: -5.8 },
    { x: 5.8, z: -5.8 },
    { x: -5.8, z: 5.8 },
    { x: 5.8, z: 5.8 },
  ];
  for (let i = 0; i < corners.length; i++) {
    const c = corners[i];
    const pMat = trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        emissive: PAD_DEFS[i].color,
        emissiveIntensity: 0.35,
        roughness: 0.4,
        metalness: 0.6,
      })
    );
    const pMesh = new THREE.Mesh(pillarGeo, pMat);
    pMesh.position.set(c.x, 1.4, c.z);
    pMesh.castShadow = true;
    pMesh.receiveShadow = true;
    world.group.add(pMesh);
    addTrackedCollider(world, c.x - 0.4, c.x + 0.4, 0, 2.8, c.z - 0.4, c.z + 0.4);
    cameraColliders.push(pMesh);
    world.activeCameraColliders.push(pMesh);
    world.beatPillars.push(pMat);

    loadOptionalGLTF(
      world,
      epoch,
      ASSET_KITS.SCIFI_PROPS,
      'prop_light_wide.gltf',
      new THREE.Vector3(c.x, 2.8, c.z),
      { scale: 0.75, rotY: Math.atan2(-c.x, -c.z) }
    );
  }
}
