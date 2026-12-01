// environment.js — Amber industrial recycling warehouse, colliders, slam zones, racks, and CC0 kit props

import * as THREE from 'three';
import { scene } from '../../scene.js';
import { boxColliders, cameraColliders } from '../../worlds/worldState.js';
import { ASSET_KITS } from '../../worlds/assetPaths.js';
import { loadGLTF, disposeObjectTree, trackGeo, trackMat, trackTex } from '../resources.js';
import {
  ACCENT_AMBER,
  ACCENT_ORANGE,
  ACCENT_CYAN,
  ARENA,
  WALL_SEGMENTS,
  ELEVATED_PLATFORMS,
  STEP_BLOCKS,
  TARGET_DEFS,
} from './config.js';

export function addBoxCollider(world, minX, minY, minZ, maxX, maxY, maxZ, isWall = false) {
  const c = { minX, minY, minZ, maxX, maxY, maxZ };
  boxColliders.push(c);
  world.activeBoxColliders.push(c);
  if (isWall) {
    world.wallOccludingBoxes.push(c);
  }
  return c;
}

function createWarehouseFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#232833';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete tiles
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Hazard diagonal border marks along tile edge
  ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
  ctx.fillRect(0, 0, 512, 12);
  ctx.fillRect(0, 0, 12, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHazardStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#f59e0b';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function loadKitAsset(world, epoch, basePath, file, onReady) {
  loadGLTF(basePath, file)
    .then((gltf) => {
      if (world.disposed || world.mountEpoch !== epoch || !world.group) {
        disposeObjectTree(gltf.scene);
        return;
      }
      const root = gltf.scene;
      root.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      world.loadedGltfRoots.push(root);
      onReady(root);
    })
    .catch(() => {
      // Procedural warehouse structures already cover colliders and core gameplay
    });
}

export function buildRampageEnvironment(world, epoch) {
  world.group = new THREE.Group();
  world.group.name = 'RampageWarehouse';
  scene.add(world.group);

  const floorTex = trackTex(world, createWarehouseFloorTexture());
  const hazardTex = trackTex(world, createHazardStripeTexture());

  const mats = {
    floor: trackMat(
      world,
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78, metalness: 0.22 })
    ),
    wall: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.68, metalness: 0.35 })
    ),
    darkSteel: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.62 })
    ),
    hazard: trackMat(
      world,
      new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.55, metalness: 0.2 })
    ),
    amberGlow: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_AMBER,
        emissive: ACCENT_AMBER,
        emissiveIntensity: 1.4,
        roughness: 0.25,
      })
    ),
    orangeGlow: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_ORANGE,
        emissive: ACCENT_ORANGE,
        emissiveIntensity: 1.2,
        roughness: 0.3,
      })
    ),
    cyanGlow: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_CYAN,
        emissive: ACCENT_CYAN,
        emissiveIntensity: 1.35,
        roughness: 0.2,
      })
    ),
    slamPad: trackMat(
      world,
      new THREE.MeshBasicMaterial({
        color: ACCENT_AMBER,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    ),
    rackDeck: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0x3f4c63, roughness: 0.55, metalness: 0.5 })
    ),
  };

  // --- Main Warehouse Floor (27m x 27m, top at Y = 0) ---
  const width = ARENA.maxX - ARENA.minX;
  const depth = ARENA.maxZ - ARENA.minZ;
  const floorGeo = trackGeo(world, new THREE.BoxGeometry(width + 1.0, 0.5, depth + 1.0));
  const floorMesh = new THREE.Mesh(floorGeo, mats.floor);
  floorMesh.position.set(0, -0.25, 0);
  floorMesh.receiveShadow = true;
  world.group.add(floorMesh);
  addBoxCollider(world, ARENA.minX - 0.5, -0.5, ARENA.minZ - 0.5, ARENA.maxX + 0.5, 0, ARENA.maxZ + 0.5);

  // Clear central walkway amber guide strips (offset +0.012 above floor to avoid Z-fighting)
  const laneGeo = trackGeo(world, new THREE.BoxGeometry(0.14, 0.014, depth - 3.5));
  for (const lx of [-2.4, 2.4]) {
    const lane = new THREE.Mesh(laneGeo, mats.amberGlow);
    lane.position.set(lx, 0.008, 0);
    world.group.add(lane);
  }

  // Spawn pad visual indicator at (0, 0, 9.5)
  const spawnRingGeo = trackGeo(world, new THREE.RingGeometry(1.1, 1.35, 28));
  spawnRingGeo.rotateX(-Math.PI / 2);
  const spawnRing = new THREE.Mesh(spawnRingGeo, mats.cyanGlow);
  spawnRing.position.set(0, 0.012, 9.5);
  world.group.add(spawnRing);

  // --- Perimeter Warehouse Walls ---
  const wallThick = 0.8;
  const wallH = ARENA.wallHeight;
  const northSouthGeo = trackGeo(world, new THREE.BoxGeometry(width + wallThick * 2, wallH, wallThick));
  const eastWestGeo = trackGeo(world, new THREE.BoxGeometry(wallThick, wallH, depth));
  const trimNSGeo = trackGeo(world, new THREE.BoxGeometry(width, 0.36, 0.08));
  const trimEWGeo = trackGeo(world, new THREE.BoxGeometry(0.08, 0.36, depth));

  // North (-Z) & South (+Z) walls
  for (const sign of [-1, 1]) {
    const wz = sign * (ARENA.maxZ + wallThick * 0.5);
    const wall = new THREE.Mesh(northSouthGeo, mats.wall);
    wall.position.set(0, wallH * 0.5, wz);
    wall.receiveShadow = true;
    world.group.add(wall);
    cameraColliders.push(wall);
    world.activeCameraColliders.push(wall);
    addBoxCollider(
      world,
      ARENA.minX - wallThick,
      0,
      wz - wallThick * 0.5,
      ARENA.maxX + wallThick,
      12.0,
      wz + wallThick * 0.5,
      true
    );

    const trim = new THREE.Mesh(trimNSGeo, mats.hazard);
    trim.position.set(0, 0.22, sign * (ARENA.maxZ - 0.04));
    world.group.add(trim);

    const neon = new THREE.Mesh(
      trackGeo(world, new THREE.BoxGeometry(width - 1.5, 0.1, 0.08)),
      mats.amberGlow
    );
    neon.position.set(0, 4.4, sign * (ARENA.maxZ - 0.04));
    world.group.add(neon);
  }

  // West (-X) & East (+X) walls
  for (const sign of [-1, 1]) {
    const wx = sign * (ARENA.maxX + wallThick * 0.5);
    const wall = new THREE.Mesh(eastWestGeo, mats.wall);
    wall.position.set(wx, wallH * 0.5, 0);
    wall.receiveShadow = true;
    world.group.add(wall);
    cameraColliders.push(wall);
    world.activeCameraColliders.push(wall);
    addBoxCollider(
      world,
      wx - wallThick * 0.5,
      0,
      ARENA.minZ - wallThick,
      wx + wallThick * 0.5,
      12.0,
      ARENA.maxZ + wallThick,
      true
    );

    const trim = new THREE.Mesh(trimEWGeo, mats.hazard);
    trim.position.set(sign * (ARENA.maxX - 0.04), 0.22, 0);
    world.group.add(trim);

    const neon = new THREE.Mesh(
      trackGeo(world, new THREE.BoxGeometry(0.08, 0.1, depth - 1.5)),
      mats.orangeGlow
    );
    neon.position.set(sign * (ARENA.maxX - 0.04), 4.4, 0);
    world.group.add(neon);
  }

  // Overhead industrial roof trusses (open sky feel above 6.5m, high-bay framing)
  const trussGeo = trackGeo(world, new THREE.BoxGeometry(width + 0.6, 0.35, 0.45));
  for (const tz of [-8.5, 0, 8.5]) {
    const truss = new THREE.Mesh(trussGeo, mats.darkSteel);
    truss.position.set(0, wallH - 0.25, tz);
    world.group.add(truss);
  }

  // --- Interior Bulkhead Partition Walls (create aisles + attack wall-occlusion) ---
  for (const seg of WALL_SEGMENTS) {
    const geo = trackGeo(world, new THREE.BoxGeometry(seg.w, seg.h, seg.d));
    const mesh = new THREE.Mesh(geo, mats.darkSteel);
    mesh.position.set(seg.x, seg.h * 0.5, seg.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.group.add(mesh);
    cameraColliders.push(mesh);
    world.activeCameraColliders.push(mesh);

    const cap = new THREE.Mesh(
      trackGeo(world, new THREE.BoxGeometry(seg.w + 0.06, 0.12, seg.d + 0.06)),
      mats.amberGlow
    );
    cap.position.set(seg.x, seg.h - 0.08, seg.z);
    world.group.add(cap);

    const baseBand = new THREE.Mesh(
      trackGeo(world, new THREE.BoxGeometry(seg.w + 0.04, 0.28, seg.d + 0.04)),
      mats.hazard
    );
    baseBand.position.set(seg.x, 0.15, seg.z);
    world.group.add(baseBand);

    addBoxCollider(
      world,
      seg.x - seg.w * 0.5,
      0,
      seg.z - seg.d * 0.5,
      seg.x + seg.w * 0.5,
      seg.h,
      seg.z + seg.d * 0.5,
      true
    );
  }

  // --- Elevated Industrial Target Racks & Step Blocks ---
  const pillarGeo = trackGeo(world, new THREE.BoxGeometry(0.22, 1.0, 0.22));
  for (const plat of ELEVATED_PLATFORMS) {
    const deckGeo = trackGeo(world, new THREE.BoxGeometry(plat.w, 0.22, plat.d));
    const deck = new THREE.Mesh(deckGeo, mats.rackDeck);
    deck.position.set(plat.x, plat.h - 0.11, plat.z);
    deck.castShadow = true;
    deck.receiveShadow = true;
    world.group.add(deck);

    const trim = new THREE.Mesh(
      trackGeo(world, new THREE.BoxGeometry(plat.w + 0.04, 0.07, plat.d + 0.04)),
      mats.amberGlow
    );
    trim.position.set(plat.x, plat.h - 0.2, plat.z);
    world.group.add(trim);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(pillarGeo, mats.darkSteel);
        leg.scale.y = plat.h - 0.22;
        leg.position.set(
          plat.x + sx * (plat.w * 0.5 - 0.14),
          (plat.h - 0.22) * 0.5,
          plat.z + sz * (plat.d * 0.5 - 0.14)
        );
        leg.castShadow = true;
        world.group.add(leg);
      }
    }

    addBoxCollider(
      world,
      plat.x - plat.w * 0.5,
      0,
      plat.z - plat.d * 0.5,
      plat.x + plat.w * 0.5,
      plat.h,
      plat.z + plat.d * 0.5
    );
  }

  for (const st of STEP_BLOCKS) {
    const geo = trackGeo(world, new THREE.BoxGeometry(st.w, st.h, st.d));
    const mesh = new THREE.Mesh(geo, mats.darkSteel);
    mesh.position.set(st.x, st.y, st.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.group.add(mesh);

    const topTrim = new THREE.Mesh(
      trackGeo(world, new THREE.BoxGeometry(st.w + 0.02, 0.06, st.d + 0.02)),
      mats.amberGlow
    );
    topTrim.position.set(st.x, st.h - 0.03, st.z);
    world.group.add(topTrim);

    addBoxCollider(
      world,
      st.x - st.w * 0.5,
      0,
      st.z - st.d * 0.5,
      st.x + st.w * 0.5,
      st.h,
      st.z + st.d * 0.5
    );
  }

  // --- Marked Ground Slam Zone Rings ---
  const slamOuterGeo = trackGeo(world, new THREE.RingGeometry(1.35, 1.65, 32));
  slamOuterGeo.rotateX(-Math.PI / 2);
  const slamInnerGeo = trackGeo(world, new THREE.RingGeometry(0.85, 0.98, 24));
  slamInnerGeo.rotateX(-Math.PI / 2);
  for (const t of TARGET_DEFS) {
    if (t.kind !== 'reinforced') continue;
    const outer = new THREE.Mesh(slamOuterGeo, mats.slamPad);
    outer.position.set(t.x, 0.015, t.z);
    world.group.add(outer);

    const inner = new THREE.Mesh(slamInnerGeo, mats.cyanGlow);
    inner.position.set(t.x, 0.018, t.z);
    world.group.add(inner);

    world.slamZoneRings.push(outer);
  }

  // --- Overhead Warehouse Lighting ---
  const lights = [
    { pos: [0, 5.8, 7.5], color: 0xfef3c7, intensity: 2.8, distance: 26 },
    { pos: [-8.0, 5.8, -2.5], color: 0xfdba74, intensity: 3.0, distance: 24 },
    { pos: [8.0, 5.8, -2.5], color: 0xfdba74, intensity: 3.0, distance: 24 },
    { pos: [0, 5.8, -8.0], color: 0xbae6fd, intensity: 3.0, distance: 26 },
  ];
  for (const lc of lights) {
    const pt = new THREE.PointLight(lc.color, lc.intensity, lc.distance, 1.35);
    pt.position.set(...lc.pos);
    world.group.add(pt);
  }

  // --- Curated CC0 Kit Warehouse Scenery (all perimeter/non-intrusive with colliders) ---
  loadKitAsset(world, epoch, ASSET_KITS.INDUSTRIAL, 'crane.glb', (root) => {
    root.position.set(-11.4, 0, -11.4);
    root.rotation.y = Math.PI * 0.25;
    root.scale.setScalar(1.25);
    world.group.add(root);
  });
  addBoxCollider(world, -12.6, 0, -12.6, -10.2, 4.2, -10.2);

  loadKitAsset(world, epoch, ASSET_KITS.INDUSTRIAL, 'robot_arm_a.glb', (root) => {
    root.position.set(11.4, 0, -11.4);
    root.rotation.y = -Math.PI * 0.75;
    root.scale.setScalar(1.25);
    world.group.add(root);
  });
  addBoxCollider(world, 10.2, 0, -12.6, 12.6, 3.2, -10.2);

  // North conveyor backdrop
  for (const cx of [-2.0, 0.0, 2.0]) {
    loadKitAsset(world, epoch, ASSET_KITS.INDUSTRIAL, 'conveyor_long_sides.glb', (root) => {
      root.position.set(cx, 0, -12.2);
      root.scale.setScalar(1.0);
      world.group.add(root);
    });
  }
  addBoxCollider(world, -3.1, 0, -12.8, 3.1, 0.55, -11.6);

  // Corner warning beacons & floor lights
  for (const [lx, lz] of [[-12.2, 11.8], [12.2, 11.8]]) {
    loadKitAsset(world, epoch, ASSET_KITS.SCIFI_PROPS, 'prop_light_floor.gltf', (root) => {
      root.position.set(lx, 0, lz);
      root.scale.setScalar(1.0);
      world.group.add(root);
    });
    addBoxCollider(world, lx - 0.45, 0, lz - 0.45, lx + 0.45, 1.1, lz + 0.45);
  }

  return mats;
}
