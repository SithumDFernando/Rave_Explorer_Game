import * as THREE from 'three';
import { disableBox, registerBox } from './colliders.js';
import { clearAllProjectiles, replenishBayAmmo } from './projectiles.js';
import { LAYOUTS } from './layouts.js';
import { SHOTS_PER_LAYOUT } from './config.js';
import { updateHud } from './hud.js';
import { playChime } from '../../audio.js';
import { spawnShockwave, spawnBurst } from '../../effects.js';
import { throwableCubes } from '../../worlds/worldState.js';

export function closestPointDistSqOnSegment(ax, ay, az, bx, by, bz, px, py, pz) {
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

export function clearStageObjects(world) {
  for (const col of world.stageColliders) disableBox(col);
  world.stageColliders.length = 0;
  world.activeTargets.length = 0;
  world.activeDestructibles.length = 0;

  for (const g of world.stageGeos) g.dispose();
  world.stageGeos.length = 0;
  for (const m of world.stageMats) m.dispose();
  world.stageMats.length = 0;

  if (world.stageGroup && world.stageGroup.parent) {
    world.stageGroup.parent.remove(world.stageGroup);
  }
  world.stageGroup = null;
}

export function buildStage(world, idx) {
  clearStageObjects(world);
  clearAllProjectiles(world);

  const layout = LAYOUTS[idx];
  world.shotsRemaining = SHOTS_PER_LAYOUT;
  world.outOfAmmoTimer = 0;
  world.stageClearTimer = 0;
  world.dispenserReplenishTimer = 0;

  world.stageGroup = new THREE.Group();
  world.group.add(world.stageGroup);

  const towerMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.35 });
  const coverMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.55 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.85 });
  world.stageMats.push(towerMat, coverMat, stripeMat);

  // 1. Structures (Towers & Cover Walls)
  for (const st of layout.structures) {
    const geo = new THREE.BoxGeometry(st.w, st.h, st.d);
    world.stageGeos.push(geo);
    const mesh = new THREE.Mesh(geo, st.kind === 'cover' ? coverMat : towerMat);
    mesh.position.set(st.x, st.topY - st.h * 0.5, st.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.stageGroup.add(mesh);

    const capGeo = new THREE.BoxGeometry(st.w + 0.04, 0.08, st.d + 0.04);
    world.stageGeos.push(capGeo);
    const cap = new THREE.Mesh(capGeo, stripeMat);
    cap.position.set(st.x, st.topY - 0.06, st.z);
    world.stageGroup.add(cap);

    const col = registerBox(
      st.x - st.w * 0.5, st.x + st.w * 0.5,
      0, st.topY,
      st.z - st.d * 0.5, st.z + st.d * 0.5
    );
    world.stageColliders.push(col);
  }

  // 2. Mandatory Bullseye Targets
  const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.4 });
  const outerMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.55 });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
  const bullMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.9 });
  world.stageMats.push(standMat, outerMat, innerMat, bullMat);

  for (const t of layout.targets) {
    const tGroup = new THREE.Group();
    tGroup.position.set(t.x, t.y, t.z);

    const outerGeo = new THREE.CylinderGeometry(t.radius, t.radius, 0.16, 28);
    outerGeo.rotateX(Math.PI / 2);
    world.stageGeos.push(outerGeo);
    const outer = new THREE.Mesh(outerGeo, outerMat);
    outer.castShadow = true;
    tGroup.add(outer);

    const innerGeo = new THREE.CylinderGeometry(t.radius * 0.62, t.radius * 0.62, 0.18, 24);
    innerGeo.rotateX(Math.PI / 2);
    world.stageGeos.push(innerGeo);
    const inner = new THREE.Mesh(innerGeo, innerMat);
    tGroup.add(inner);

    const bullGeo = new THREE.CylinderGeometry(t.radius * 0.28, t.radius * 0.28, 0.2, 20);
    bullGeo.rotateX(Math.PI / 2);
    world.stageGeos.push(bullGeo);
    const bull = new THREE.Mesh(bullGeo, bullMat);
    tGroup.add(bull);

    // Stand post down to support surface (unless supported by crates)
    if (!t.supportedByIds) {
      const postH = t.y;
      const postGeo = new THREE.CylinderGeometry(0.1, 0.14, postH, 10);
      world.stageGeos.push(postGeo);
      const post = new THREE.Mesh(postGeo, standMat);
      post.position.set(0, -postH * 0.5, 0);
      post.castShadow = true;
      tGroup.add(post);
    }

    world.stageGroup.add(tGroup);

    // Tight collider so trajectory preview & landing reticle snap onto the target disc!
    const col = registerBox(
      t.x - t.radius * 0.9, t.x + t.radius * 0.9,
      t.y - t.radius * 0.9, t.y + t.radius * 0.9,
      t.z - 0.14, t.z + 0.14
    );
    world.stageColliders.push(col);

    world.activeTargets.push({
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
  world.stageMats.push(woodMat, barrelMat);
  world.stageGeos.push(dCrateGeo, dBarrelGeo);

  for (const d of layout.destructibles) {
    const isBarrel = d.kind === 'barrel';
    const mesh = new THREE.Mesh(isBarrel ? dBarrelGeo : dCrateGeo, isBarrel ? barrelMat : woodMat);
    mesh.position.set(d.x, d.y, d.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.stageGroup.add(mesh);

    const half = isBarrel ? 0.38 : 0.42;
    const col = registerBox(
      d.x - half, d.x + half,
      d.y - half, d.y + half,
      d.z - half, d.z + half
    );
    world.stageColliders.push(col);

    world.activeDestructibles.push({
      id: d.id,
      mesh,
      pos: new THREE.Vector3(d.x, d.y, d.z),
      radius: 0.56,
      isBarrel,
      collider: col,
      destroyed: false,
    });
  }

  replenishBayAmmo(world, false);
  updateHud(world, true);
  world.uiRef?.showToast?.(`${layout.name} — ${layout.hint}`, 3.4);
}

export function emitValidatedTargetHit(world, proj, target, hitPoint) {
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

  world.score += points;
  world.totalHits += 1;
  const speed = proj ? proj.userData.vel.length() : 0;
  world.hitEvents.push({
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
  world.uiRef?.showToast?.(`${zone} +${points} pts`, 1.8);
}

export function destroyDestructible(world, dest, proj = null) {
  if (dest.destroyed) return;
  dest.destroyed = true;
  if (proj) proj.userData.hitTargetIds.add(dest.id);
  disableBox(dest.collider);
  dest.mesh.visible = false;
  world.score += 75;
  playChime(dest.isBarrel ? 'explode' : 'punch3');
  spawnBurst(dest.pos, dest.isBarrel ? 0xef4444 : 0xf59e0b, 20, 4.2);

  // Check if any elevated target depended on this destructible support stack
  for (const t of world.activeTargets) {
    if (!t.hit && t.supportedByIds && t.supportedByIds.includes(dest.id)) {
      emitValidatedTargetHit(world, proj, t, t.pos);
    }
  }
}

export function detonateCanister(world, proj) {
  if (!proj || proj.userData.detonated) return;
  proj.userData.detonated = true;
  proj.userData.settled = true;
  const center = proj.position.clone();
  const blastRadius = 3.2;

  playChime('explode');
  spawnShockwave(center, 0xef4444, blastRadius);
  spawnBurst(center, 0xf97316, 32, 5.6);

  for (const d of world.activeDestructibles) {
    if (!d.destroyed && center.distanceTo(d.pos) <= blastRadius) {
      destroyDestructible(world, d, proj);
    }
  }
  for (const t of world.activeTargets) {
    if (!t.hit && center.distanceTo(t.pos) <= blastRadius) {
      emitValidatedTargetHit(world, proj, t, t.pos);
    }
  }

  // Remove spent canister cleanly
  if (proj.parent) proj.parent.remove(proj);
  const idxT = throwableCubes.indexOf(proj);
  if (idxT >= 0) throwableCubes.splice(idxT, 1);
}
