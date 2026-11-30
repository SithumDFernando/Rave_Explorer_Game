// environment.js — Deadeye magenta/cyan simulation chamber, mounted energy emitter, occluders, and kit props

import * as THREE from 'three';
import { scene } from '../../scene.js';
import { boxColliders, cameraColliders } from '../../worlds/worldState.js';
import { ASSET_KITS } from '../../worlds/assetPaths.js';
import { loadGLTF, disposeObjectTree, trackGeo, trackMat } from '../resources.js';
import {
  ACCENT_MAGENTA,
  ACCENT_CYAN,
  ACCENT_AMBER,
  CHAMBER,
  TURRET_POS,
  CONSOLE_POS,
  OCCLUDER_DEFS,
  TARGET_SLOTS,
} from './config.js';

function addBoxCollider(world, minX, minY, minZ, maxX, maxY, maxZ) {
  const c = { minX, minY, minZ, maxX, maxY, maxZ };
  boxColliders.push(c);
  world.activeBoxColliders.push(c);
  return c;
}

function loadKitAsset(world, epoch, basePath, file, onReady) {
  loadGLTF(basePath, file)
    .then((gltf) => {
      if (world.disposed || world.mountEpoch !== epoch) {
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
      // Procedural geometry already covers core gameplay
    });
}

function buildTurret(world, mats) {
  const baseGeo = trackGeo(world, new THREE.CylinderGeometry(0.42, 0.55, 1.35, 16));
  const baseMesh = new THREE.Mesh(baseGeo, mats.metal);
  baseMesh.position.set(TURRET_POS.x, 0.675, TURRET_POS.z);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  world.group.add(baseMesh);

  const ringGeo = trackGeo(world, new THREE.TorusGeometry(0.46, 0.045, 10, 24));
  const ringMesh = new THREE.Mesh(ringGeo, mats.cyanGlow);
  ringMesh.rotation.x = Math.PI * 0.5;
  ringMesh.position.set(TURRET_POS.x, 1.32, TURRET_POS.z);
  world.group.add(ringMesh);

  addBoxCollider(
    world,
    TURRET_POS.x - 0.62,
    0,
    TURRET_POS.z - 0.62,
    TURRET_POS.x + 0.62,
    2.2,
    TURRET_POS.z + 0.62
  );

  const yawGroup = new THREE.Group();
  yawGroup.position.set(TURRET_POS.x, TURRET_POS.y, TURRET_POS.z);
  world.group.add(yawGroup);

  const pitchGroup = new THREE.Group();
  yawGroup.add(pitchGroup);

  // Turret housing
  const bodyGeo = trackGeo(world, new THREE.BoxGeometry(0.46, 0.28, 0.72));
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.darkMetal);
  bodyMesh.position.set(0, -0.18, -0.18);
  bodyMesh.castShadow = true;
  pitchGroup.add(bodyMesh);

  // Twin emitter barrels
  const barrelGeo = trackGeo(world, new THREE.CylinderGeometry(0.055, 0.07, 0.95, 12));
  for (const offsetX of [-0.14, 0.14]) {
    const barrel = new THREE.Mesh(barrelGeo, mats.metal);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(offsetX, -0.16, -0.68);
    barrel.castShadow = true;
    pitchGroup.add(barrel);

    const tipGeo = trackGeo(world, new THREE.TorusGeometry(0.065, 0.018, 8, 16));
    const tip = new THREE.Mesh(tipGeo, mats.magentaGlow);
    tip.position.set(offsetX, -0.16, -1.14);
    pitchGroup.add(tip);
  }

  // Central energy core
  const coreGeo = trackGeo(world, new THREE.BoxGeometry(0.14, 0.1, 0.55));
  const coreMesh = new THREE.Mesh(coreGeo, mats.cyanGlow);
  coreMesh.position.set(0, -0.14, -0.52);
  pitchGroup.add(coreMesh);

  // Muzzle anchor & flash
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, -0.16, -1.18);
  pitchGroup.add(muzzlePoint);

  const flashGeo = trackGeo(world, new THREE.SphereGeometry(0.22, 12, 12));
  const flashMat = trackMat(
    world,
    new THREE.MeshBasicMaterial({
      color: ACCENT_CYAN,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.copy(muzzlePoint.position);
  muzzleFlash.visible = false;
  pitchGroup.add(muzzleFlash);

  const muzzleLight = new THREE.PointLight(ACCENT_CYAN, 0, 8);
  muzzleLight.position.copy(muzzlePoint.position);
  pitchGroup.add(muzzleLight);

  world.turret = {
    yawGroup,
    pitchGroup,
    muzzlePoint,
    muzzleFlash,
    muzzleLight,
    flashTimer: 0,
  };
}

export function buildDeadeyeEnvironment(world, epoch) {
  world.group = new THREE.Group();
  world.group.name = 'DeadeyeChamber';
  scene.add(world.group);

  const mats = {
    bayFloor: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0x2a2344, roughness: 0.65, metalness: 0.3 })
    ),
    rangeFloor: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0x1e1936, roughness: 0.72, metalness: 0.25 })
    ),
    wall: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0x2c244a, roughness: 0.7, metalness: 0.3 })
    ),
    metal: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.72 })
    ),
    darkMetal: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.65 })
    ),
    magentaGlow: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_MAGENTA,
        emissive: ACCENT_MAGENTA,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      })
    ),
    cyanGlow: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_CYAN,
        emissive: ACCENT_CYAN,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      })
    ),
    amberGlow: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_AMBER,
        emissive: ACCENT_AMBER,
        emissiveIntensity: 1.2,
        roughness: 0.25,
      })
    ),
    barrierGlass: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_CYAN,
        emissive: ACCENT_CYAN,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    ),
  };

  // --- Firing Bay Floor (z = 7.5 to 14.0) ---
  const bayWidth = CHAMBER.bayHalfWidth * 2;
  const bayDepth = CHAMBER.maxZ - CHAMBER.bayMinZ;
  const bayGeo = trackGeo(world, new THREE.BoxGeometry(bayWidth, 0.5, bayDepth));
  const bayMesh = new THREE.Mesh(bayGeo, mats.bayFloor);
  bayMesh.position.set(0, -0.25, CHAMBER.bayMinZ + bayDepth * 0.5);
  bayMesh.receiveShadow = true;
  world.group.add(bayMesh);
  addBoxCollider(
    world,
    -CHAMBER.bayHalfWidth,
    -0.5,
    CHAMBER.bayMinZ,
    CHAMBER.bayHalfWidth,
    0,
    CHAMBER.maxZ
  );

  // Firing Bay Safety Rail + Energy Barrier (z = 7.5, prevents jumping into range pit)
  const railGeo = trackGeo(world, new THREE.BoxGeometry(bayWidth, 0.9, 0.35));
  const railMesh = new THREE.Mesh(railGeo, mats.darkMetal);
  railMesh.position.set(0, 0.45, CHAMBER.bayMinZ + 0.15);
  railMesh.castShadow = true;
  railMesh.receiveShadow = true;
  world.group.add(railMesh);
  addBoxCollider(world, -CHAMBER.bayHalfWidth, 0, CHAMBER.bayMinZ - 0.1, CHAMBER.bayHalfWidth, 12.0, CHAMBER.bayMinZ + 0.4);

  const railTrimGeo = trackGeo(world, new THREE.BoxGeometry(bayWidth - 0.2, 0.08, 0.38));
  const railTrim = new THREE.Mesh(railTrimGeo, mats.magentaGlow);
  railTrim.position.set(0, 0.92, CHAMBER.bayMinZ + 0.15);
  world.group.add(railTrim);

  // Translucent energy barrier panels flanking the turret
  const leftGlassGeo = trackGeo(world, new THREE.BoxGeometry(bayWidth * 0.5 - 1.1, 1.5, 0.06));
  for (const sign of [-1, 1]) {
    const glass = new THREE.Mesh(leftGlassGeo, mats.barrierGlass);
    glass.position.set(sign * (bayWidth * 0.25 + 0.55), 1.72, CHAMBER.bayMinZ + 0.15);
    world.group.add(glass);
  }

  // --- Range Pit Floor (z = -28 to 7.5) ---
  const rangeW = CHAMBER.maxX - CHAMBER.minX;
  const rangeD = CHAMBER.bayMinZ - CHAMBER.minZ;
  const rangeFloorGeo = trackGeo(world, new THREE.BoxGeometry(rangeW, 0.5, rangeD));
  const rangeFloor = new THREE.Mesh(rangeFloorGeo, mats.rangeFloor);
  rangeFloor.position.set(0, -0.75, CHAMBER.minZ + rangeD * 0.5);
  rangeFloor.receiveShadow = true;
  world.group.add(rangeFloor);
  world.occluders.push(rangeFloor);
  addBoxCollider(world, CHAMBER.minX, -1.0, CHAMBER.minZ, CHAMBER.maxX, -0.5, CHAMBER.bayMinZ);

  // Range lane guide strips (offset +0.015 above floor to prevent Z-fighting)
  const stripGeo = trackGeo(world, new THREE.BoxGeometry(0.12, 0.02, rangeD - 1.5));
  for (const laneX of [-7.5, -3.75, 0, 3.75, 7.5]) {
    const strip = new THREE.Mesh(stripGeo, laneX === 0 ? mats.magentaGlow : mats.cyanGlow);
    strip.position.set(laneX, -0.485, CHAMBER.minZ + rangeD * 0.5);
    world.group.add(strip);
  }

  // Depth marker cross-lines
  const crossGeo = trackGeo(world, new THREE.BoxGeometry(rangeW - 2.0, 0.02, 0.12));
  for (const depthZ of [-4.5, -11.5, -18.5, -24.0]) {
    const cross = new THREE.Mesh(crossGeo, mats.cyanGlow);
    cross.position.set(0, -0.485, depthZ);
    world.group.add(cross);
  }

  // --- Chamber Perimeter Walls & Colliders ---
  const totalD = CHAMBER.maxZ - CHAMBER.minZ;
  const sideWallGeo = trackGeo(world, new THREE.BoxGeometry(0.8, CHAMBER.height, totalD));
  for (const sign of [-1, 1]) {
    const wallX = sign * (CHAMBER.maxX + 0.4);
    const wall = new THREE.Mesh(sideWallGeo, mats.wall);
    wall.position.set(wallX, CHAMBER.height * 0.5 - 0.5, CHAMBER.minZ + totalD * 0.5);
    wall.receiveShadow = true;
    world.group.add(wall);
    world.occluders.push(wall);
    addBoxCollider(
      world,
      wallX - 0.4,
      -0.5,
      CHAMBER.minZ,
      wallX + 0.4,
      12.0,
      CHAMBER.maxZ
    );

    // Neon wall strip
    const neonStripGeo = trackGeo(world, new THREE.BoxGeometry(0.08, 0.12, totalD - 2));
    const neonStrip = new THREE.Mesh(neonStripGeo, sign < 0 ? mats.magentaGlow : mats.cyanGlow);
    neonStrip.position.set(sign * CHAMBER.maxX - sign * 0.02, 3.2, CHAMBER.minZ + totalD * 0.5);
    world.group.add(neonStrip);
  }

  // Firing Bay side walls (keep player inside bay width)
  const baySideGeo = trackGeo(world, new THREE.BoxGeometry(0.5, 4.5, bayDepth));
  for (const sign of [-1, 1]) {
    const bx = sign * (CHAMBER.bayHalfWidth + 0.25);
    const bWall = new THREE.Mesh(baySideGeo, mats.darkMetal);
    bWall.position.set(bx, 2.25, CHAMBER.bayMinZ + bayDepth * 0.5);
    world.group.add(bWall);
    cameraColliders.push(bWall);
    addBoxCollider(world, bx - 0.25, 0, CHAMBER.bayMinZ, bx + 0.25, 12.0, CHAMBER.maxZ);
  }

  // Back wall (z = -28)
  const backWallGeo = trackGeo(world, new THREE.BoxGeometry(rangeW + 1.6, CHAMBER.height, 0.8));
  const backWall = new THREE.Mesh(backWallGeo, mats.wall);
  backWall.position.set(0, CHAMBER.height * 0.5 - 0.5, CHAMBER.minZ - 0.4);
  backWall.receiveShadow = true;
  world.group.add(backWall);
  world.occluders.push(backWall);
  addBoxCollider(world, CHAMBER.minX - 0.8, -0.5, CHAMBER.minZ - 0.8, CHAMBER.maxX + 0.8, 12.0, CHAMBER.minZ);

  // Rear bay wall (z = 18)
  const rearWallGeo = trackGeo(world, new THREE.BoxGeometry(bayWidth + 1.0, 5.0, 0.8));
  const rearWall = new THREE.Mesh(rearWallGeo, mats.wall);
  rearWall.position.set(0, 2.5, CHAMBER.maxZ + 0.4);
  world.group.add(rearWall);
  cameraColliders.push(rearWall);
  addBoxCollider(world, -CHAMBER.bayHalfWidth - 0.5, 0, CHAMBER.maxZ, CHAMBER.bayHalfWidth + 0.5, 12.0, CHAMBER.maxZ + 0.8);

  // Overhead neon arch ribs
  const ribGeo = trackGeo(world, new THREE.BoxGeometry(rangeW, 0.45, 0.6));
  const ribNeonGeo = trackGeo(world, new THREE.BoxGeometry(rangeW - 1.0, 0.08, 0.15));
  for (const ribZ of [3, -6, -15, -24]) {
    const rib = new THREE.Mesh(ribGeo, mats.darkMetal);
    rib.position.set(0, CHAMBER.height - 0.7, ribZ);
    world.group.add(rib);
    const ribNeon = new THREE.Mesh(ribNeonGeo, ribZ % 2 === 0 ? mats.cyanGlow : mats.magentaGlow);
    ribNeon.position.set(0, CHAMBER.height - 0.96, ribZ);
    world.group.add(ribNeon);
  }

  // --- Console Station (at CONSOLE_POS) ---
  const consoleStandGeo = trackGeo(world, new THREE.BoxGeometry(1.1, 1.0, 0.85));
  const consoleStand = new THREE.Mesh(consoleStandGeo, mats.darkMetal);
  consoleStand.position.set(CONSOLE_POS.x, 0.5, CONSOLE_POS.z);
  consoleStand.castShadow = true;
  consoleStand.receiveShadow = true;
  world.group.add(consoleStand);
  addBoxCollider(
    world,
    CONSOLE_POS.x - 0.6,
    0,
    CONSOLE_POS.z - 0.48,
    CONSOLE_POS.x + 0.6,
    1.3,
    CONSOLE_POS.z + 0.48
  );

  // Glowing console indicator pad
  const padGeo = trackGeo(world, new THREE.BoxGeometry(0.8, 0.05, 0.45));
  const padMesh = new THREE.Mesh(padGeo, mats.cyanGlow);
  padMesh.position.set(CONSOLE_POS.x, 1.02, CONSOLE_POS.z);
  world.group.add(padMesh);

  loadKitAsset(world, epoch, ASSET_KITS.SCIFI_PROPS, 'prop_computer.gltf', (root) => {
    root.position.set(CONSOLE_POS.x, 1.0, CONSOLE_POS.z);
    root.rotation.y = Math.PI;
    root.scale.setScalar(0.85);
    world.group.add(root);
  });

  // Flanking kit props in firing bay
  loadKitAsset(world, epoch, ASSET_KITS.SCIFI_PROPS, 'prop_crate_large.gltf', (root) => {
    root.position.set(-5.8, 0, 10.8);
    root.scale.setScalar(0.9);
    world.group.add(root);
  });
  addBoxCollider(world, -6.7, 0, 9.9, -4.9, 1.8, 11.7);

  // Overhead Chamber Point Lights (keep firing bay & range lanes bright and legible)
  const lightConfigs = [
    { pos: [0, 4.6, 11.5], color: 0xe0f2fe, intensity: 3.0, distance: 22 },
    { pos: [0, 7.6, 1.0], color: 0x67e8f9, intensity: 3.4, distance: 28 },
    { pos: [0, 7.6, -8.5], color: 0xf472b6, intensity: 3.4, distance: 28 },
    { pos: [0, 7.6, -17.5], color: 0x67e8f9, intensity: 3.4, distance: 28 },
    { pos: [0, 7.6, -24.5], color: 0xf472b6, intensity: 3.4, distance: 28 },
  ];
  for (const lc of lightConfigs) {
    const pt = new THREE.PointLight(lc.color, lc.intensity, lc.distance, 1.3);
    pt.position.set(...lc.pos);
    world.group.add(pt);
  }

  loadKitAsset(world, epoch, ASSET_KITS.SCIFI_ARCH, 'screen_wide.glb', (root) => {
    root.position.set(0, 6.2, CHAMBER.minZ + 0.15);
    root.scale.setScalar(2.4);
    world.group.add(root);
  });

  // --- Mounted Energy Emitter Turret ---
  buildTurret(world, mats);

  // --- Occluding Barriers ---
  const occTrimGeo = trackGeo(world, new THREE.BoxGeometry(1.0, 0.08, 1.0));
  for (const def of OCCLUDER_DEFS) {
    const geo = trackGeo(world, new THREE.BoxGeometry(def.w, def.h, def.d));
    const mesh = new THREE.Mesh(geo, mats.darkMetal);
    mesh.position.set(def.x, def.y, def.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.isOccluder = true;
    world.group.add(mesh);

    const trim = new THREE.Mesh(occTrimGeo, mats.amberGlow);
    trim.scale.set(def.w + 0.02, 1, def.d + 0.02);
    trim.position.set(0, def.h * 0.5 - 0.08, 0);
    mesh.add(trim);

    world.occluders.push(mesh);
    addBoxCollider(
      world,
      def.x - def.w * 0.5,
      def.y - def.h * 0.5,
      def.z - def.d * 0.5,
      def.x + def.w * 0.5,
      def.y + def.h * 0.5,
      def.z + def.d * 0.5
    );
    world.movingOccluders.push({
      def,
      mesh,
      baseX: def.x,
    });
  }

  // --- Visual Target Rails for Moving Drones ---
  const railBarGeo = trackGeo(world, new THREE.CylinderGeometry(0.035, 0.035, 1, 8));
  for (const slot of TARGET_SLOTS) {
    if (!slot.amp) continue;
    const bar = new THREE.Mesh(railBarGeo, mats.metal);
    if (slot.axis === 'x') {
      bar.rotation.z = Math.PI * 0.5;
      bar.scale.y = slot.amp * 2 + 0.6;
    } else {
      bar.scale.y = slot.amp * 2 + 0.6;
    }
    bar.position.set(slot.x, slot.y, slot.z - 0.25);
    world.group.add(bar);
  }

  return mats;
}
