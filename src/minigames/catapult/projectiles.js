import { trackGeo, trackMat } from '../resources.js';
import * as THREE from 'three';
import { physicsCrates, throwableCubes } from '../../worlds/worldState.js';
import { clearHeldObject } from '../../player.js';
import { DISPENSER_SLOTS } from './config.js';

export function initSharedProjectileAssets(world) {
  world.orbGeo = trackGeo(world, new THREE.SphereGeometry(0.22, 16, 16));
  world.orbMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.4,
  }));

  world.crateGeo = trackGeo(world, new THREE.BoxGeometry(0.72, 0.72, 0.72));
  world.crateMat = trackMat(world, new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 }));
  world.crateBandGeo = trackGeo(world, new THREE.BoxGeometry(0.75, 0.12, 0.75));
  world.crateBandMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.0,
    roughness: 0.3,
  }));

  world.canisterGeo = trackGeo(world, new THREE.CylinderGeometry(0.2, 0.22, 0.48, 14));
  world.canisterMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.85,
    roughness: 0.35,
    metalness: 0.45,
  }));
  world.canisterBandGeo = trackGeo(world, new THREE.CylinderGeometry(0.225, 0.225, 0.1, 14));
  world.canisterBandMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 1.2,
  }));
}

function spawnProjectileAtSlot(world, slot) {
  if (!world.group) return null;
  const grp = new THREE.Group();
  const yCenter = slot.isHeavy ? 0.42 : slot.isExplosive ? 0.30 : 0.28;
  grp.position.set(slot.x, yCenter, slot.z);

  if (slot.kind === 'orb') {
    const m = new THREE.Mesh(world.orbGeo, world.orbMat);
    m.castShadow = true;
    m.receiveShadow = true;
    grp.add(m);
  } else if (slot.kind === 'crate') {
    const box = new THREE.Mesh(world.crateGeo, world.crateMat);
    box.castShadow = true;
    box.receiveShadow = true;
    grp.add(box);
    const band = new THREE.Mesh(world.crateBandGeo, world.crateBandMat);
    grp.add(band);
  } else {
    const can = new THREE.Mesh(world.canisterGeo, world.canisterMat);
    can.castShadow = true;
    can.receiveShadow = true;
    grp.add(can);
    const band = new THREE.Mesh(world.canisterBandGeo, world.canisterBandMat);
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
    locked: world.shotsRemaining <= 0,
    projectileId: world.nextProjectileId++,
    isActiveShot: false,
    settled: false,
    flightTime: 0,
    detonated: false,
    lastPos: grp.position.clone(),
    prevVel: new THREE.Vector3(),
    hitTargetIds: new Set(),
  };

  world.group.add(grp);
  if (slot.isHeavy) physicsCrates.push(grp);
  else throwableCubes.push(grp);

  world.dispenserSlots.set(slot.kind, grp);
  return grp;
}

export function clearAllProjectiles(world) {
  clearHeldObject();
  for (const arr of [physicsCrates, throwableCubes]) {
    for (const obj of arr) {
      if (obj.parent) obj.parent.remove(obj);
    }
    arr.length = 0;
  }
  world.trackedProjectiles.length = 0;
  world.dispenserSlots.clear();
}

export function replenishBayAmmo(world, forceResetSlots = false) {
  if (world.shotsRemaining <= 0) return;
  if (forceResetSlots) {
    // Remove only unthrown bay projectiles currently sitting on pads
    for (const slot of DISPENSER_SLOTS) {
      const existing = world.dispenserSlots.get(slot.kind);
      if (existing && !existing.userData.isHeld && !existing.userData.isActiveShot) {
        if (existing.parent) existing.parent.remove(existing);
        const idxC = physicsCrates.indexOf(existing);
        if (idxC >= 0) physicsCrates.splice(idxC, 1);
        const idxT = throwableCubes.indexOf(existing);
        if (idxT >= 0) throwableCubes.splice(idxT, 1);
        world.dispenserSlots.delete(slot.kind);
      }
    }
  }

  for (const slot of DISPENSER_SLOTS) {
    const cur = world.dispenserSlots.get(slot.kind);
    const needsNew = !cur || cur.userData.isActiveShot || !cur.parent;
    if (needsNew) {
      spawnProjectileAtSlot(world, slot);
    } else {
      cur.userData.locked = false;
    }
  }
}
