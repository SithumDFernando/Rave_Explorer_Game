// environment.js — Overdrive green/orange industrial transit corridor, obstacles, tokens, and kit props

import * as THREE from 'three';
import { scene } from '../../scene.js';
import { boxColliders } from '../../worlds/worldState.js';
import { ASSET_KITS } from '../../worlds/assetPaths.js';
import { loadGLTF, trackGeo, trackMat } from '../resources.js';
import {
  LANES,
  TRACK_HALF_WIDTH,
  COURSE_LENGTH,
  COURSE_ELEMENTS,
  ACCENT_GREEN,
  ACCENT_ORANGE,
  ACCENT_CYAN,
  ACCENT_RED,
} from './config.js';

function addBoxCollider(world, minX, minY, minZ, maxX, maxY, maxZ) {
  const c = { minX, minY, minZ, maxX, maxY, maxZ };
  boxColliders.push(c);
  world.activeBoxColliders.push(c);
  return c;
}

function buildFloorSegments(world, floorMat, pitEdgeMat) {
  // Collect all full-width or partial-lane gaps so we only build solid floor where there is no gap
  const gaps = COURSE_ELEMENTS.filter((e) => e.type === 'gap').sort((a, b) => b.z - a.z);
  const startZ = 14;
  const endZ = -COURSE_LENGTH - 24;

  // Build per-lane floor strips so partial-lane gaps (1 or 2 lanes) leave real visual pits!
  const laneWidth = 2.2;
  const sideMarginWidth = TRACK_HALF_WIDTH - 3.3; // outer shoulder on each side

  // Outer shoulders (always solid)
  const totalLen = startZ - endZ;
  const midZ = (startZ + endZ) * 0.5;
  const shoulderGeo = trackGeo(world, new THREE.BoxGeometry(sideMarginWidth, 0.5, totalLen));
  for (const sign of [-1, 1]) {
    const sx = sign * (3.3 + sideMarginWidth * 0.5);
    const mesh = new THREE.Mesh(shoulderGeo, floorMat);
    mesh.position.set(sx, -0.25, midZ);
    mesh.receiveShadow = true;
    world.group.add(mesh);
  }

  // Per-lane floor strips split around gaps in that lane
  for (let laneIdx = 0; laneIdx < 3; laneIdx++) {
    const laneX = LANES[laneIdx];
    const laneGaps = gaps
      .filter((g) => g.lanes.includes(laneIdx))
      .map((g) => ({ zStart: g.z + g.length * 0.5, zEnd: g.z - g.length * 0.5 }));

    let cursorZ = startZ;
    for (const gap of laneGaps) {
      if (cursorZ > gap.zStart) {
        const segLen = cursorZ - gap.zStart;
        const segGeo = trackGeo(world, new THREE.BoxGeometry(laneWidth, 0.5, segLen));
        const segMesh = new THREE.Mesh(segGeo, floorMat);
        segMesh.position.set(laneX, -0.25, gap.zStart + segLen * 0.5);
        segMesh.receiveShadow = true;
        world.group.add(segMesh);
        addBoxCollider(world, laneX - laneWidth * 0.5, -0.5, gap.zStart, laneX + laneWidth * 0.5, 0, cursorZ);
      }
      // Glowing hazard trim at pit lips
      const lipGeo = trackGeo(world, new THREE.BoxGeometry(laneWidth - 0.08, 0.04, 0.14));
      for (const lipZ of [gap.zStart - 0.07, gap.zEnd + 0.07]) {
        const lip = new THREE.Mesh(lipGeo, pitEdgeMat);
        lip.position.set(laneX, 0.01, lipZ);
        world.group.add(lip);
      }
      cursorZ = Math.min(cursorZ, gap.zEnd);
    }

    if (cursorZ > endZ) {
      const segLen = cursorZ - endZ;
      const segGeo = trackGeo(world, new THREE.BoxGeometry(laneWidth, 0.5, segLen));
      const segMesh = new THREE.Mesh(segGeo, floorMat);
      segMesh.position.set(laneX, -0.25, endZ + segLen * 0.5);
      segMesh.receiveShadow = true;
      world.group.add(segMesh);
      addBoxCollider(world, laneX - laneWidth * 0.5, -0.5, endZ, laneX + laneWidth * 0.5, 0, cursorZ);
    }
  }
}

function buildTunnelStructure(world) {
  const wallMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x16221c,
    roughness: 0.72,
    metalness: 0.45,
  }));
  const railMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x26382e,
    roughness: 0.5,
    metalness: 0.7,
  }));
  const greenNeonMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: ACCENT_GREEN,
    emissive: ACCENT_GREEN,
    emissiveIntensity: 1.6,
    roughness: 0.3,
  }));
  const orangeNeonMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: ACCENT_ORANGE,
    emissive: ACCENT_ORANGE,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  }));

  const startZ = 14;
  const endZ = -COURSE_LENGTH - 24;
  const totalLen = startZ - endZ;
  const midZ = (startZ + endZ) * 0.5;

  // Continuous side curb walls + colliders
  const wallGeo = trackGeo(world, new THREE.BoxGeometry(0.5, 1.4, totalLen));
  for (const sign of [-1, 1]) {
    const wx = sign * (TRACK_HALF_WIDTH + 0.25);
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.set(wx, 0.7, midZ);
    wall.receiveShadow = true;
    world.group.add(wall);
    addBoxCollider(world, wx - 0.25, 0, endZ, wx + 0.25, 4.0, startZ);
  }

  // Instanced overhead industrial ribs every 18 units
  const ribSpacing = 18;
  const ribCount = Math.floor(totalLen / ribSpacing);
  const pillarGeo = trackGeo(world, new THREE.BoxGeometry(0.42, 4.8, 0.55));
  const topBeamGeo = trackGeo(world, new THREE.BoxGeometry(TRACK_HALF_WIDTH * 2 + 1.0, 0.45, 0.65));
  const stripGeo = trackGeo(world, new THREE.BoxGeometry(0.14, 3.6, 0.14));

  const leftPillars = new THREE.InstancedMesh(pillarGeo, railMat, ribCount);
  const rightPillars = new THREE.InstancedMesh(pillarGeo, railMat, ribCount);
  const topBeams = new THREE.InstancedMesh(topBeamGeo, railMat, ribCount);
  const leftStrips = new THREE.InstancedMesh(stripGeo, greenNeonMat, ribCount);
  const rightStrips = new THREE.InstancedMesh(stripGeo, orangeNeonMat, ribCount);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const z = startZ - 6 - i * ribSpacing;
    dummy.position.set(-(TRACK_HALF_WIDTH + 0.35), 2.4, z);
    dummy.updateMatrix();
    leftPillars.setMatrixAt(i, dummy.matrix);

    dummy.position.set(TRACK_HALF_WIDTH + 0.35, 2.4, z);
    dummy.updateMatrix();
    rightPillars.setMatrixAt(i, dummy.matrix);

    dummy.position.set(0, 4.85, z);
    dummy.updateMatrix();
    topBeams.setMatrixAt(i, dummy.matrix);

    dummy.position.set(-(TRACK_HALF_WIDTH + 0.08), 2.2, z);
    dummy.updateMatrix();
    leftStrips.setMatrixAt(i, dummy.matrix);

    dummy.position.set(TRACK_HALF_WIDTH + 0.08, 2.2, z);
    dummy.updateMatrix();
    rightStrips.setMatrixAt(i, dummy.matrix);
  }

  for (const im of [leftPillars, rightPillars, topBeams, leftStrips, rightStrips]) {
    im.instanceMatrix.needsUpdate = true;
    world.group.add(im);
  }

  // Instanced lane divider dashes (between lanes at x = -1.1 and x = +1.1)
  const dashSpacing = 5.0;
  const dashCount = Math.floor(totalLen / dashSpacing);
  const dashGeo = trackGeo(world, new THREE.BoxGeometry(0.08, 0.02, 2.2));
  const dashMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x16a34a,
    emissiveIntensity: 0.9,
    roughness: 0.4,
  }));
  const leftDashes = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
  const rightDashes = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
  for (let i = 0; i < dashCount; i++) {
    const z = startZ - 2 - i * dashSpacing;
    dummy.position.set(-1.1, 0.015, z);
    dummy.updateMatrix();
    leftDashes.setMatrixAt(i, dummy.matrix);

    dummy.position.set(1.1, 0.015, z);
    dummy.updateMatrix();
    rightDashes.setMatrixAt(i, dummy.matrix);
  }
  leftDashes.instanceMatrix.needsUpdate = true;
  rightDashes.instanceMatrix.needsUpdate = true;
  world.group.add(leftDashes, rightDashes);
}

function buildFinishGate(world) {
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, -COURSE_LENGTH);
  world.group.add(gateGroup);

  const frameMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.8,
  }));
  const glowMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: ACCENT_GREEN,
    emissive: ACCENT_GREEN,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  }));
  const fieldMat = trackMat(world, new THREE.MeshBasicMaterial({
    color: ACCENT_GREEN,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));

  const postGeo = trackGeo(world, new THREE.BoxGeometry(0.6, 4.6, 0.8));
  const barGeo = trackGeo(world, new THREE.BoxGeometry(TRACK_HALF_WIDTH * 2 + 1.2, 0.65, 0.9));
  const stripGeo = trackGeo(world, new THREE.BoxGeometry(TRACK_HALF_WIDTH * 2, 0.03, 0.8));
  const fieldGeo = trackGeo(world, new THREE.PlaneGeometry(TRACK_HALF_WIDTH * 2, 4.2));

  for (const sign of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, frameMat);
    post.position.set(sign * (TRACK_HALF_WIDTH + 0.1), 2.3, 0);
    gateGroup.add(post);
  }
  const topBar = new THREE.Mesh(barGeo, glowMat);
  topBar.position.set(0, 4.65, 0);
  gateGroup.add(topBar);

  const finishStrip = new THREE.Mesh(stripGeo, glowMat);
  finishStrip.position.set(0, 0.02, 0);
  gateGroup.add(finishStrip);

  const field = new THREE.Mesh(fieldGeo, fieldMat);
  field.position.set(0, 2.1, 0);
  gateGroup.add(field);
}

function buildPursuerWall(world) {
  const pursuerGroup = new THREE.Group();
  pursuerGroup.position.set(0, 0, 8.5);
  world.group.add(pursuerGroup);

  const wallGeo = trackGeo(world, new THREE.PlaneGeometry(TRACK_HALF_WIDTH * 2 + 0.5, 4.4));
  const wallMat = trackMat(world, new THREE.MeshBasicMaterial({
    color: ACCENT_RED,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const wallMesh = new THREE.Mesh(wallGeo, wallMat);
  wallMesh.position.set(0, 2.2, 0);
  pursuerGroup.add(wallMesh);

  // Laser grid bars on pursuer wall
  const barGeo = trackGeo(world, new THREE.BoxGeometry(TRACK_HALF_WIDTH * 2 + 0.4, 0.08, 0.08));
  const barMat = trackMat(world, new THREE.MeshBasicMaterial({ color: 0xfb7185 }));
  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(barGeo, barMat);
    bar.position.set(0, 0.7 + i * 0.95, 0);
    pursuerGroup.add(bar);
  }

  world.pursuerGroup = pursuerGroup;
}

export function buildOverdriveEnvironment(world, epoch) {
  world.group = new THREE.Group();
  scene.add(world.group);

  const floorMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x1e2923,
    roughness: 0.68,
    metalness: 0.32,
  }));
  const pitEdgeMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: ACCENT_ORANGE,
    emissive: ACCENT_ORANGE,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  }));

  buildFloorSegments(world, floorMat, pitEdgeMat);
  buildTunnelStructure(world);
  buildFinishGate(world);
  buildPursuerWall(world);

  // Shared obstacle / token / boost materials & geometries
  const barrierMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: ACCENT_ORANGE,
    emissive: 0x9a3412,
    emissiveIntensity: 0.5,
    roughness: 0.45,
    metalness: 0.35,
  }));
  const barrierStripeMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.8,
    roughness: 0.3,
  }));
  const crateMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: ACCENT_ORANGE,
    emissive: ACCENT_ORANGE,
    emissiveIntensity: 0.6,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    roughness: 0.25,
    metalness: 0.3,
  }));
  const beamFrameMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.7,
  }));
  const beamLaserMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: ACCENT_RED,
    emissive: ACCENT_RED,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  }));
  const boostMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: ACCENT_CYAN,
    emissive: ACCENT_CYAN,
    emissiveIntensity: 1.8,
    roughness: 0.25,
  }));
  const tokenMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: ACCENT_GREEN,
    emissive: 0x4ade80,
    emissiveIntensity: 1.7,
    roughness: 0.2,
    metalness: 0.3,
  }));

  const barrierGeo = trackGeo(world, new THREE.BoxGeometry(1.78, 0.82, 0.55));
  const barrierTopGeo = trackGeo(world, new THREE.BoxGeometry(1.76, 0.14, 0.57));
  const crateGeo = trackGeo(world, new THREE.BoxGeometry(1.76, 2.05, 1.76));
  const beamPostGeo = trackGeo(world, new THREE.BoxGeometry(0.18, 2.4, 0.28));
  const beamPanelGeo = trackGeo(world, new THREE.BoxGeometry(1.92, 1.45, 0.46));
  const beamBarGeo = trackGeo(world, new THREE.BoxGeometry(1.88, 0.12, 0.12));
  const boostGeo = trackGeo(world, new THREE.BoxGeometry(1.65, 0.04, 2.6));
  const tokenGeo = trackGeo(world, new THREE.OctahedronGeometry(0.32, 0));

  const barrierContainers = [];
  const crateContainers = [];

  for (const el of COURSE_ELEMENTS) {
    if (el.type === 'gap') {
      world.gaps.push({
        lanes: el.lanes,
        zMin: el.z - el.length * 0.5,
        zMax: el.z + el.length * 0.5,
        zCenter: el.z,
      });
      continue;
    }

    const x = LANES[el.lane];
    if (el.type === 'barrier') {
      const grp = new THREE.Group();
      grp.position.set(x, 0, el.z);
      const body = new THREE.Mesh(barrierGeo, barrierMat);
      body.position.y = 0.41;
      body.castShadow = true;
      body.receiveShadow = true;
      const top = new THREE.Mesh(barrierTopGeo, barrierStripeMat);
      top.position.y = 0.78;
      grp.add(body, top);
      grp.userData.placeholders = [body, top];
      world.group.add(grp);
      barrierContainers.push(grp);

      world.obstacles.push({
        kind: 'barrier',
        lane: el.lane,
        minX: x - 0.85,
        maxX: x + 0.85,
        minY: 0,
        maxY: 0.84,
        minZ: el.z - 0.30,
        maxZ: el.z + 0.30,
        hit: false,
      });
    } else if (el.type === 'crate') {
      const grp = new THREE.Group();
      grp.position.set(x, 0, el.z);
      const box = new THREE.Mesh(crateGeo, crateMat);
      box.position.y = 1.025;
      box.castShadow = true;
      box.receiveShadow = true;
      grp.add(box);
      world.group.add(grp);
      crateContainers.push(grp);

      world.obstacles.push({
        kind: 'crate',
        lane: el.lane,
        minX: x - 0.86,
        maxX: x + 0.86,
        minY: 0,
        maxY: 2.05,
        minZ: el.z - 0.88,
        maxZ: el.z + 0.88,
        hit: false,
      });
    } else if (el.type === 'beam') {
      const grp = new THREE.Group();
      grp.position.set(x, 0, el.z);
      for (const s of [-0.92, 0.92]) {
        const post = new THREE.Mesh(beamPostGeo, beamFrameMat);
        post.position.set(s, 1.2, 0);
        grp.add(post);
      }
      const panel = new THREE.Mesh(beamPanelGeo, beamFrameMat);
      panel.position.set(0, 1.65, 0);
      panel.castShadow = true;
      grp.add(panel);

      const laserBar = new THREE.Mesh(beamBarGeo, beamLaserMat);
      laserBar.position.set(0, 0.93, 0);
      grp.add(laserBar);
      world.group.add(grp);

      world.obstacles.push({
        kind: 'beam',
        lane: el.lane,
        minX: x - 0.86,
        maxX: x + 0.86,
        minY: 0.88,
        maxY: 2.38,
        minZ: el.z - 0.28,
        maxZ: el.z + 0.28,
        hit: false,
      });
    } else if (el.type === 'boost') {
      const pad = new THREE.Mesh(boostGeo, boostMat);
      pad.position.set(x, 0.02, el.z);
      world.group.add(pad);
      world.boostPads.push({
        lane: el.lane,
        minX: x - 0.82,
        maxX: x + 0.82,
        minZ: el.z - 1.3,
        maxZ: el.z + 1.3,
        triggered: false,
      });
    } else if (el.type === 'token') {
      const mesh = new THREE.Mesh(tokenGeo, tokenMat);
      mesh.position.set(x, el.y, el.z);
      world.group.add(mesh);
      world.tokens.push({
        mesh,
        x,
        y: el.y,
        z: el.z,
        collected: false,
      });
    }
  }

  // Load curated CC0 kit models asynchronously with mountEpoch guard
  loadKitDecorations(world, epoch, barrierContainers, crateContainers);
}

async function loadKitDecorations(world, epoch, barrierContainers, crateContainers) {
  try {
    const [barrierGltf, crateGltf, droneGltf] = await Promise.all([
      loadGLTF(ASSET_KITS.INDUSTRIAL, 'traffic_barrier_2m.glb').catch(() => null),
      loadGLTF(ASSET_KITS.SCIFI_PROPS, 'prop_crate_large.gltf').catch(() => null),
      loadGLTF(ASSET_KITS.ROBOTS, 'enemy_eyedrone.gltf').catch(() => null),
    ]);

    if (!world.mounted || world.disposed || world.mountEpoch !== epoch || !world.group) {
      if (barrierGltf) world.loadedGltfRoots.push(barrierGltf.scene);
      if (crateGltf) world.loadedGltfRoots.push(crateGltf.scene);
      if (droneGltf) world.loadedGltfRoots.push(droneGltf.scene);
      return;
    }

    if (barrierGltf) {
      world.loadedGltfRoots.push(barrierGltf.scene);
      for (const grp of barrierContainers) {
        if (grp.userData.placeholders) {
          for (const m of grp.userData.placeholders) m.visible = false;
        }
        const clone = barrierGltf.scene.clone(true);
        clone.scale.set(0.85, 0.9, 0.85);
        clone.position.set(0, 0, 0);
        grp.add(clone);
      }
    }

    if (crateGltf) {
      world.loadedGltfRoots.push(crateGltf.scene);
      for (const grp of crateContainers) {
        const clone = crateGltf.scene.clone(true);
        clone.scale.set(0.82, 1.35, 0.82);
        clone.position.set(0, 0, 0);
        grp.add(clone);
      }
    }

    if (droneGltf && world.pursuerGroup) {
      world.loadedGltfRoots.push(droneGltf.scene);
      for (const xOff of [-2.2, 2.2]) {
        const drone = droneGltf.scene.clone(true);
        drone.scale.setScalar(0.85);
        drone.position.set(xOff, 2.5, -0.4);
        drone.rotation.y = Math.PI;
        world.pursuerGroup.add(drone);
      }
    }
  } catch {
    // Procedural fallbacks remain active
  }
}
