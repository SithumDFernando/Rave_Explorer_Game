// gallery.js — Deadeye target spawning, moving rails, occluded raycasting, and energy pulse tracers

import * as THREE from 'three';
import { ASSET_KITS } from '../../worlds/assetPaths.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { loadGLTF, disposeObjectTree, trackGeo, trackMat } from '../resources.js';
import {
  ACCENT_MAGENTA,
  ACCENT_CYAN,
  ACCENT_AMBER,
  ACCENT_CRIMSON,
  FIRE_COOLDOWN,
  MAX_RANGE,
  SCORE_VALUES,
  TARGET_SLOTS,
} from './config.js';

const raycaster = new THREE.Raycaster();
const aimNdc = new THREE.Vector2(0, 0);
const muzzleWorldPos = new THREE.Vector3();
const beamMid = new THREE.Vector3();
const beamDir = new THREE.Vector3();
const upAxis = new THREE.Vector3(0, 1, 0);

function createTargetMesh(world, epoch, slot, shared) {
  const root = new THREE.Group();
  root.position.set(slot.x, slot.y, slot.z);

  // Clean raycast hitbox cylinder/sphere facing +Z (toward firing bay)
  const hitGeo = trackGeo(world, new THREE.CylinderGeometry(slot.radius, slot.radius, 0.28, 20));
  hitGeo.rotateX(Math.PI * 0.5);
  hitGeo.computeBoundingSphere();
  hitGeo.computeBoundingBox();

  let hitMat = shared.staticMat;
  if (slot.kind === 'drone') hitMat = shared.droneMat;
  else if (slot.kind === 'bonus') hitMat = shared.bonusMat;
  else if (slot.kind === 'decoy') hitMat = shared.decoyMat;

  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.castShadow = true;
  root.add(hitMesh);

  if (slot.kind === 'static') {
    const outerRing = new THREE.Mesh(
      trackGeo(world, new THREE.TorusGeometry(slot.radius * 0.88, 0.06, 8, 24)),
      shared.cyanGlow
    );
    outerRing.position.z = 0.16;
    root.add(outerRing);

    const bullseye = new THREE.Mesh(
      trackGeo(world, new THREE.CircleGeometry(slot.radius * 0.36, 18)),
      shared.magentaGlow
    );
    bullseye.position.z = 0.17;
    root.add(bullseye);
  } else if (slot.kind === 'drone') {
    const ring = new THREE.Mesh(
      trackGeo(world, new THREE.TorusGeometry(slot.radius * 0.92, 0.055, 8, 24)),
      shared.magentaGlow
    );
    ring.position.z = 0.16;
    root.add(ring);

    // Optional EyeDrone visual model
    loadGLTF(ASSET_KITS.ROBOTS, 'enemy_eyedrone.gltf')
      .then((gltf) => {
        if (world.disposed || world.mountEpoch !== epoch) {
          disposeObjectTree(gltf.scene);
          return;
        }
        const drone = gltf.scene;
        drone.scale.setScalar(0.7);
        drone.position.z = 0.08;
        world.loadedGltfRoots.push(drone);
        root.add(drone);
      })
      .catch(() => {});
  } else if (slot.kind === 'bonus') {
    const gem = new THREE.Mesh(
      trackGeo(world, new THREE.OctahedronGeometry(slot.radius * 0.72, 0)),
      shared.amberGlow
    );
    gem.position.z = 0.12;
    root.add(gem);
    root.userData.spinMesh = gem;
  } else if (slot.kind === 'decoy') {
    const barGeo = trackGeo(world, new THREE.BoxGeometry(slot.radius * 1.45, 0.14, 0.08));
    const bar1 = new THREE.Mesh(barGeo, shared.crimsonGlow);
    bar1.rotation.z = Math.PI * 0.25;
    bar1.position.z = 0.18;
    const bar2 = new THREE.Mesh(barGeo, shared.crimsonGlow);
    bar2.rotation.z = -Math.PI * 0.25;
    bar2.position.z = 0.18;
    root.add(bar1, bar2);
  }

  world.group.add(root);
  return { root, hitMesh };
}

export function buildGalleryTargets(world, epoch) {
  const shared = {
    staticMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.7 })
    ),
    droneMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        emissive: ACCENT_CYAN,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.55,
      })
    ),
    bonusMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_AMBER,
        emissive: ACCENT_MAGENTA,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.35,
      })
    ),
    decoyMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0x2b0d14, roughness: 0.45, metalness: 0.5 })
    ),
    cyanGlow: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_CYAN,
        emissive: ACCENT_CYAN,
        emissiveIntensity: 1.5,
      })
    ),
    magentaGlow: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_MAGENTA,
        emissive: ACCENT_MAGENTA,
        emissiveIntensity: 1.5,
      })
    ),
    amberGlow: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_AMBER,
        emissive: ACCENT_AMBER,
        emissiveIntensity: 1.6,
      })
    ),
    crimsonGlow: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_CRIMSON,
        emissive: ACCENT_CRIMSON,
        emissiveIntensity: 1.5,
      })
    ),
  };

  for (const slot of TARGET_SLOTS) {
    const { root, hitMesh } = createTargetMesh(world, epoch, slot, shared);
    const entry = {
      slot,
      root,
      hitMesh,
      active: true,
      respawnTimer: 0,
      phase: slot.phase || 0,
    };
    hitMesh.userData.targetEntry = entry;
    world.targets.push(entry);
  }
  world.group.updateMatrixWorld(true);
}

function spawnBeamTracer(world, startPos, endPos, color) {
  const dist = Math.max(0.2, startPos.distanceTo(endPos));
  const geo = new THREE.CylinderGeometry(0.032, 0.032, dist, 6);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  beamMid.addVectors(startPos, endPos).multiplyScalar(0.5);
  beamDir.subVectors(endPos, startPos).normalize();
  mesh.position.copy(beamMid);
  mesh.quaternion.setFromUnitVectors(upAxis, beamDir);
  world.group.add(mesh);

  world.tracers.push({
    mesh,
    geo,
    mat,
    life: 0.16,
    maxLife: 0.16,
  });
}

export function updateGallery(world, dt, elapsed) {
  // Update moving occluders
  for (const occ of world.movingOccluders) {
    if (occ.def.moveAmp > 0) {
      occ.mesh.position.x =
        occ.baseX + Math.sin(elapsed * occ.def.moveSpeed + (occ.def.phase || 0)) * occ.def.moveAmp;
    }
  }

  // Update targets & respawns
  for (const entry of world.targets) {
    const { slot, root } = entry;
    if (!entry.active) {
      entry.respawnTimer -= dt;
      if (entry.respawnTimer <= 0) {
        entry.active = true;
        root.visible = true;
      }
      continue;
    }

    if (slot.amp) {
      const offset = Math.sin(elapsed * slot.speed + entry.phase) * slot.amp;
      if (slot.axis === 'x') {
        root.position.x = slot.x + offset;
      } else if (slot.axis === 'y') {
        root.position.y = slot.y + offset;
      }
    }

    if (root.userData.spinMesh) {
      root.userData.spinMesh.rotation.y += dt * 2.8;
      root.userData.spinMesh.rotation.x += dt * 1.4;
    }
  }

  // Update muzzle flash & tracers
  if (world.turret && world.turret.flashTimer > 0) {
    world.turret.flashTimer -= dt;
    if (world.turret.flashTimer <= 0) {
      world.turret.muzzleFlash.visible = false;
      world.turret.muzzleLight.intensity = 0;
    } else {
      const t = world.turret.flashTimer / 0.08;
      world.turret.muzzleFlash.scale.setScalar(0.7 + t * 0.6);
      world.turret.muzzleLight.intensity = 3.5 * t;
    }
  }

  for (let i = world.tracers.length - 1; i >= 0; i--) {
    const tr = world.tracers[i];
    tr.life -= dt;
    if (tr.life <= 0) {
      world.group.remove(tr.mesh);
      tr.geo.dispose();
      tr.mat.dispose();
      world.tracers.splice(i, 1);
    } else {
      tr.mat.opacity = (tr.life / tr.maxLife) * 0.95;
    }
  }
}

export function fireEnergyPulse(world, camera, onShotOutcome) {
  if (!world.isMounted || world.isFinished) return false;
  if (world.fireCooldown > 0 || world.ammo <= 0) return false;

  world.fireCooldown = FIRE_COOLDOWN;
  world.ammo -= 1;
  world.shotsFired += 1;
  playChime('laserFire');

  world.group.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);

  if (world.turret) {
    world.turret.flashTimer = 0.08;
    world.turret.muzzleFlash.visible = true;
    world.turret.muzzleLight.intensity = 3.5;
    world.turret.muzzlePoint.getWorldPosition(muzzleWorldPos);
  } else {
    muzzleWorldPos.copy(camera.position);
  }

  raycaster.setFromCamera(aimNdc, camera);
  const candidates = [...world.occluders];
  for (const entry of world.targets) {
    if (entry.active) candidates.push(entry.hitMesh);
  }

  const intersections = raycaster.intersectObjects(candidates, false);
  const firstHit = intersections[0] || null;

  let endPoint;
  let tracerColor = ACCENT_CYAN;

  if (!firstHit) {
    endPoint = camera.position.clone().addScaledVector(raycaster.ray.direction, MAX_RANGE);
    world.misses += 1;
    world.streak = 0;
    onShotOutcome?.('miss', 0);
  } else if (!firstHit.object.userData.targetEntry) {
    // Blocked by occluder or chamber wall
    endPoint = firstHit.point.clone();
    tracerColor = ACCENT_AMBER;
    world.misses += 1;
    world.streak = 0;
    playChime('ricochet');
    spawnBurst(endPoint, ACCENT_AMBER, 10, 3.2);
    onShotOutcome?.('blocked', 0);
  } else {
    const entry = firstHit.object.userData.targetEntry;
    endPoint = firstHit.point.clone();

    if (entry.active) {
      entry.active = false;
      entry.root.visible = false;
      entry.respawnTimer = entry.slot.kind === 'bonus' ? 3.4 : 2.3;

      const pts = SCORE_VALUES[entry.slot.kind] ?? 100;
      if (entry.slot.kind === 'decoy') {
        tracerColor = ACCENT_CRIMSON;
        world.score = Math.max(0, world.score + pts);
        world.misses += 1;
        world.streak = 0;
        playChime('decoyHit');
        spawnShockwave(endPoint, ACCENT_CRIMSON, 2.2);
        spawnBurst(endPoint, ACCENT_CRIMSON, 18, 4.2);
        onShotOutcome?.('decoy', pts);
      } else {
        tracerColor = ACCENT_MAGENTA;
        world.hits += 1;
        world.streak += 1;
        world.score += pts;
        playChime('targetHit');
        spawnShockwave(endPoint, entry.slot.kind === 'bonus' ? ACCENT_AMBER : ACCENT_MAGENTA, 2.5);
        spawnBurst(endPoint, entry.slot.kind === 'bonus' ? ACCENT_AMBER : ACCENT_CYAN, 22, 4.8);
        onShotOutcome?.('hit', pts);
      }
    }
  }

  spawnBeamTracer(world, muzzleWorldPos, endPoint, tracerColor);
  return true;
}
