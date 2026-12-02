// warehouse.js — Dark blue stealth warehouse, cover occluders, drones, cameras, cells & extraction pad

import * as THREE from 'three';
import { boxColliders, cameraColliders, interactables, physicsCrates } from '../../worlds/worldState.js';
import { ASSET_KITS } from '../../worlds/assetPaths.js';
import { heldObject } from '../../player.js';
import { loadGLTF, trackGeo, trackMat } from '../resources.js';
import {
  ARENA_HALF_W,
  ARENA_HALF_D,
  WALL_HEIGHT,
  EXTRACTION_POS,
  OVERRIDE_TERMINAL_POS,
  COVER_BLOCKS,
  CELL_DEFS,
  DRONE_DEFS,
  CAMERA_DEFS,
  GHOST_ACCENT,
  SCAN_CYAN,
  SAFE_GREEN,
} from './config.js';

function addTrackedCollider(world, minX, maxX, minY, maxY, minZ, maxZ) {
  const c = { minX, maxX, minY, maxY, minZ, maxZ };
  boxColliders.push(c);
  world.activeColliders.push(c);
  return c;
}

function addTrackedInteractable(world, entry) {
  interactables.push(entry);
  world.activeInteractables.push(entry);
  return entry;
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
      return { model, animations: gltf.animations || [] };
    })
    .catch((err) => {
      console.warn(`[GhostProtocol] Failed to load ${file}:`, err);
      return null;
    });
}

function createScannerCone(world, range, halfAngle, colorHex) {
  const radius = Math.tan(halfAngle) * range;
  const geo = trackGeo(world, new THREE.ConeGeometry(radius, range, 24, 1, true));
  // Put apex at origin (0,0,0) and extend cone along +Z
  geo.translate(0, -range / 2, 0);
  geo.rotateX(-Math.PI / 2);

  const mat = trackMat(
    world,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return { mesh, mat };
}

function createCellMesh(world, colorHex, name) {
  const group = new THREE.Group();
  group.name = name;

  const coreGeo = trackGeo(world, new THREE.CylinderGeometry(0.16, 0.16, 0.44, 16));
  const coreMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.castShadow = true;
  group.add(core);

  const capGeo = trackGeo(world, new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16));
  const capMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.85,
      roughness: 0.3,
    })
  );
  const topCap = new THREE.Mesh(capGeo, capMat);
  topCap.position.y = 0.23;
  group.add(topCap);

  const botCap = new THREE.Mesh(capGeo, capMat);
  botCap.position.y = -0.23;
  group.add(botCap);

  return group;
}

export function buildGhostWarehouse(world, { onDepositCell, onTriggerOverride }) {
  const epoch = world.mountEpoch;
  const totalW = ARENA_HALF_W * 2;
  const totalD = ARENA_HALF_D * 2;

  // 1. Dark-blue warehouse floor & subtle grid lines
  const floorMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x0b1730,
      roughness: 0.72,
      metalness: 0.32,
    })
  );
  const floorGeo = trackGeo(world, new THREE.PlaneGeometry(totalW, totalD));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  world.group.add(floor);

  const gridHelper = new THREE.GridHelper(totalD, 26, 0x1e3a8a, 0x13254a);
  gridHelper.position.y = 0.008;
  world.group.add(gridHelper);

  // 2. Perimeter walls (solid + occluders + camera colliders)
  const wallMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x111f3d,
      roughness: 0.6,
      metalness: 0.45,
    })
  );
  const trimMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: GHOST_ACCENT,
      emissive: GHOST_ACCENT,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    })
  );

  const wallSpecs = [
    { x: 0, z: -ARENA_HALF_D - 0.4, w: totalW + 1.6, d: 0.8 },
    { x: 0, z: ARENA_HALF_D + 0.4, w: totalW + 1.6, d: 0.8 },
    { x: -ARENA_HALF_W - 0.4, z: 0, w: 0.8, d: totalD },
    { x: ARENA_HALF_W + 0.4, z: 0, w: 0.8, d: totalD },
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
    world.occluderMeshes.push(mesh);
  }

  // 3. Tall Cover Blocks (crates & security pillars — occlude scanner raycasts)
  const crateMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.5,
    })
  );
  const pillarMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x172554,
      roughness: 0.45,
      metalness: 0.6,
    })
  );

  for (const blk of COVER_BLOCKS) {
    const geo = trackGeo(world, new THREE.BoxGeometry(blk.w, blk.h, blk.d));
    const mat = blk.kind === 'pillar' ? pillarMat : crateMat;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(blk.x, blk.h / 2, blk.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.group.add(mesh);

    // Top accent rim so cover silhouettes read clearly in dark blue lighting
    const rimGeo = trackGeo(world, new THREE.BoxGeometry(blk.w + 0.04, 0.08, blk.d + 0.04));
    const rim = new THREE.Mesh(rimGeo, trimMat);
    rim.position.set(blk.x, blk.h - 0.04, blk.z);
    world.group.add(rim);

    addTrackedCollider(
      world,
      blk.x - blk.w / 2,
      blk.x + blk.w / 2,
      0,
      blk.h,
      blk.z - blk.d / 2,
      blk.z + blk.d / 2
    );
    cameraColliders.push(mesh);
    world.activeCameraColliders.push(mesh);
    world.occluderMeshes.push(mesh);
  }

  // 4. Extraction Zone (South)
  const extRingGeo = trackGeo(world, new THREE.RingGeometry(1.15, 1.45, 32));
  const extRingMat = trackMat(
    world,
    new THREE.MeshBasicMaterial({
      color: SAFE_GREEN,
      side: THREE.DoubleSide,
    })
  );
  const extRing = new THREE.Mesh(extRingGeo, extRingMat);
  extRing.rotation.x = -Math.PI / 2;
  extRing.position.set(EXTRACTION_POS.x, 0.02, EXTRACTION_POS.z);
  world.group.add(extRing);

  const extPadGeo = trackGeo(world, new THREE.CylinderGeometry(1.15, 1.25, 0.12, 24));
  const extPadMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x0f2922,
      emissive: SAFE_GREEN,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.6,
    })
  );
  const extPad = new THREE.Mesh(extPadGeo, extPadMat);
  extPad.position.set(EXTRACTION_POS.x, 0.06, EXTRACTION_POS.z);
  extPad.receiveShadow = true;
  world.group.add(extPad);
  world.extractionPadMat = extPadMat;

  loadOptionalGLTF(
    world,
    epoch,
    ASSET_KITS.SCIFI_PROPS,
    'prop_item_holder.gltf',
    new THREE.Vector3(EXTRACTION_POS.x, 0.12, EXTRACTION_POS.z),
    { scale: 0.85 }
  );

  addTrackedInteractable(world, {
    position: new THREE.Vector3(EXTRACTION_POS.x, 0.8, EXTRACTION_POS.z),
    radius: 2.1,
    getLabel: () => {
      if (heldObject && heldObject.userData?.isGhostCell) {
        return `[T] Extract ${heldObject.userData.label}`;
      }
      const extracted = world.cells.filter((c) => c.extracted).length;
      return `Extraction Pad (${extracted}/2 Cells) — Bring Energy Cells here`;
    },
    onInteract: () => onDepositCell?.(),
  });

  // 5. Security Override Terminal (behind South cover wall)
  const termBaseGeo = trackGeo(world, new THREE.BoxGeometry(0.9, 0.95, 0.7));
  const termBaseMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 })
  );
  const termBase = new THREE.Mesh(termBaseGeo, termBaseMat);
  termBase.position.set(OVERRIDE_TERMINAL_POS.x, 0.475, OVERRIDE_TERMINAL_POS.z);
  termBase.castShadow = true;
  termBase.receiveShadow = true;
  world.group.add(termBase);

  addTrackedCollider(
    world,
    OVERRIDE_TERMINAL_POS.x - 0.48,
    OVERRIDE_TERMINAL_POS.x + 0.48,
    0,
    1.1,
    OVERRIDE_TERMINAL_POS.z - 0.38,
    OVERRIDE_TERMINAL_POS.z + 0.38
  );

  loadOptionalGLTF(
    world,
    epoch,
    ASSET_KITS.SCIFI_PROPS,
    'prop_computer.gltf',
    new THREE.Vector3(OVERRIDE_TERMINAL_POS.x, 0.95, OVERRIDE_TERMINAL_POS.z),
    { scale: 0.75, rotY: Math.PI }
  );

  addTrackedInteractable(world, {
    position: new THREE.Vector3(OVERRIDE_TERMINAL_POS.x, 0.9, OVERRIDE_TERMINAL_POS.z),
    radius: 2.0,
    getLabel: () => {
      if (world.overrideTimer > 0) {
        return `Cameras Disabled (${world.overrideTimer.toFixed(1)}s)`;
      }
      if (world.overrideCooldown > 0) {
        return `Override Recharging (${world.overrideCooldown.toFixed(1)}s)`;
      }
      return '[T] Override Security Cameras (8s)';
    },
    onInteract: () => onTriggerOverride?.(),
  });

  // 6. Energy Cells & Pedestals
  const pedGeo = trackGeo(world, new THREE.CylinderGeometry(0.55, 0.65, 0.48, 20));
  const pedMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.7,
    })
  );

  for (const def of CELL_DEFS) {
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.set(def.x, 0.24, def.z);
    ped.castShadow = true;
    ped.receiveShadow = true;
    world.group.add(ped);

    const ringGeo = trackGeo(world, new THREE.RingGeometry(0.58, 0.72, 24));
    const ringMat = trackMat(
      world,
      new THREE.MeshBasicMaterial({ color: def.color, side: THREE.DoubleSide })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(def.x, 0.02, def.z);
    world.group.add(ring);

    const cellMesh = createCellMesh(world, def.color, `GhostCell_${def.id}`);
    const spawnPos = new THREE.Vector3(def.x, def.y, def.z);
    cellMesh.position.copy(spawnPos);
    world.group.add(cellMesh);

    cellMesh.userData = {
      isGhostCell: true,
      cellId: def.id,
      isHeavy: false,
      isHeld: false,
      vel: new THREE.Vector3(0, 0, 0),
      angVel: 0,
      radius: 0.22,
      halfHeight: 0.24,
      throwCooldown: 0,
      spawnPos: spawnPos.clone(),
      label: def.label,
    };

    physicsCrates.push(cellMesh);
    world.activeDynamicCrates.push(cellMesh);

    world.cells.push({
      id: def.id,
      label: def.label,
      color: def.color,
      mesh: cellMesh,
      spawnPos,
      extracted: false,
    });
  }

  // 7. Patrol Drones (EyeDrone GLTF + Procedural Fallback + Matched Scanner Cone)
  for (const def of DRONE_DEFS) {
    const droneRoot = new THREE.Group();
    droneRoot.position.set(def.waypoints[0].x, def.hoverY, def.waypoints[0].z);
    world.group.add(droneRoot);

    // Procedural fallback body (hidden once GLTF loads)
    const fallbackGeo = trackGeo(world, new THREE.SphereGeometry(0.36, 16, 12));
    const fallbackMat = trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        emissive: SCAN_CYAN,
        emissiveIntensity: 0.5,
        metalness: 0.7,
        roughness: 0.3,
      })
    );
    const fallbackMesh = new THREE.Mesh(fallbackGeo, fallbackMat);
    droneRoot.add(fallbackMesh);

    // Scanner pivot tilted downward by pitchDown
    const scanPivot = new THREE.Group();
    scanPivot.rotation.x = def.pitchDown;
    droneRoot.add(scanPivot);

    const { mesh: coneMesh, mat: coneMat } = createScannerCone(
      world,
      def.range,
      def.halfAngle,
      SCAN_CYAN
    );
    scanPivot.add(coneMesh);

    const droneState = {
      id: def.id,
      root: droneRoot,
      scanPivot,
      coneMesh,
      coneMat,
      fallbackMesh,
      waypoints: def.waypoints.map((w) => new THREE.Vector3(w.x, def.hoverY, w.z)),
      wpIndex: 1,
      speed: def.speed,
      range: def.range,
      halfAngle: def.halfAngle,
      hoverY: def.hoverY,
      mixer: null,
      active: true,
    };
    world.drones.push(droneState);

    loadOptionalGLTF(
      world,
      epoch,
      ASSET_KITS.ROBOTS,
      'enemy_eyedrone.gltf',
      new THREE.Vector3(0, 0, 0),
      { scale: 0.75 }
    ).then((res) => {
      if (!res || !world.mounted || epoch !== world.mountEpoch) return;
      const { model, animations } = res;
      // Reparent from world.group into droneRoot
      droneRoot.add(model);
      fallbackMesh.visible = false;
      const idleClip = animations.find((a) => a.name === 'Idle') || animations[0];
      if (idleClip) {
        const mx = new THREE.AnimationMixer(model);
        mx.clipAction(idleClip).play();
        droneState.mixer = mx;
      }
    });
  }

  // 8. Fixed Security Cameras
  const camBodyGeo = trackGeo(world, new THREE.BoxGeometry(0.32, 0.24, 0.48));
  const camBodyMat = trackMat(
    world,
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 })
  );
  const camLensGeo = trackGeo(world, new THREE.SphereGeometry(0.1, 12, 12));
  const camLensMat = trackMat(
    world,
    new THREE.MeshBasicMaterial({ color: SCAN_CYAN })
  );

  for (const def of CAMERA_DEFS) {
    const camRoot = new THREE.Group();
    camRoot.position.set(def.x, def.y, def.z);
    world.group.add(camRoot);

    const yawPivot = new THREE.Group();
    yawPivot.rotation.y = def.baseYaw;
    camRoot.add(yawPivot);

    const scanPivot = new THREE.Group();
    scanPivot.rotation.x = def.pitchDown;
    yawPivot.add(scanPivot);

    const body = new THREE.Mesh(camBodyGeo, camBodyMat);
    scanPivot.add(body);

    const lens = new THREE.Mesh(camLensGeo, camLensMat);
    lens.position.set(0, 0, 0.24);
    scanPivot.add(lens);

    const { mesh: coneMesh, mat: coneMat } = createScannerCone(
      world,
      def.range,
      def.halfAngle,
      SCAN_CYAN
    );
    coneMesh.position.set(0, 0, 0.24);
    scanPivot.add(coneMesh);

    world.cameras.push({
      id: def.id,
      root: camRoot,
      yawPivot,
      scanPivot,
      coneMesh,
      coneMat,
      baseYaw: def.baseYaw,
      sweepAmp: def.sweepAmp,
      sweepSpeed: def.sweepSpeed,
      range: def.range,
      halfAngle: def.halfAngle,
      active: true,
    });
  }
}
