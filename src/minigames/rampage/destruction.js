// destruction.js — Rampage destructible targets, attack-hit windows, wall occlusion, debris & combo scoring

import * as THREE from 'three';
import { scene } from '../../scene.js';
import { boxColliders, physicsCrates, throwableCubes } from '../../worlds/worldState.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { trackGeo, trackMat } from '../resources.js';
import { addBoxCollider } from './environment.js';
import {
  ACCENT_AMBER,
  ACCENT_ORANGE,
  ACCENT_CYAN,
  ACCENT_RED,
  ACCENT_GREEN,
  COMBO_WINDOW,
  REINFORCED_TIME_BONUS,
  MAX_DEBRIS_PIECES,
  SCORE_VALUES,
  TARGET_DEFS,
  THROWABLE_SPAWNS,
  HEAVY_CRATE_SPAWNS,
} from './config.js';

const tmpDir = new THREE.Vector3();
const tmpForward = new THREE.Vector3();
const tmpOrigin = new THREE.Vector3();

function disableBox(col) {
  if (!col) return;
  const idx = boxColliders.indexOf(col);
  if (idx !== -1) boxColliders.splice(idx, 1);
}

// Segment vs AABB intersection test (slab method) to block melee/shockwave hits through walls
export function segmentIntersectsBox(ax, ay, az, bx, by, bz, box) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  let tmin = 0.02;
  let tmax = 0.98;

  const axes = [
    [ax, dx, box.minX, box.maxX],
    [ay, dy, box.minY, box.maxY],
    [az, dz, box.minZ, box.maxZ],
  ];

  for (const [orig, dir, bmin, bmax] of axes) {
    if (Math.abs(dir) < 1e-6) {
      if (orig < bmin || orig > bmax) return false;
    } else {
      let t1 = (bmin - orig) / dir;
      let t2 = (bmax - orig) / dir;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }
  }
  return tmin <= tmax;
}

export function isOccludedByWall(world, ax, ay, az, bx, by, bz) {
  for (const box of world.wallOccludingBoxes) {
    if (segmentIntersectsBox(ax, ay, az, bx, by, bz, box)) {
      return true;
    }
  }
  return false;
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
    return dx * dx + dy * dy + dz * dz;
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
  return dx * dx + dy * dy + dz * dz;
}

export function getComboMultiplier(comboCount) {
  if (comboCount >= 10) return 3.0;
  if (comboCount >= 6) return 2.0;
  if (comboCount >= 3) return 1.5;
  return 1.0;
}

export function initSharedDestructionAssets(world) {
  world.sharedAssets = {
    fragileGeo: trackGeo(world, new THREE.BoxGeometry(0.92, 0.92, 0.92)),
    fragileTrimGeo: trackGeo(world, new THREE.BoxGeometry(0.96, 0.14, 0.96)),
    fragileMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72, metalness: 0.15 })
    ),
    fragileTrimMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: ACCENT_AMBER, emissive: 0x92400e, emissiveIntensity: 0.45 })
    ),

    tankGeo: trackGeo(world, new THREE.CylinderGeometry(0.36, 0.36, 0.96, 16)),
    tankCapGeo: trackGeo(world, new THREE.CylinderGeometry(0.4, 0.4, 0.1, 16)),
    tankMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_CYAN,
        emissive: 0x0891b2,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.78,
        roughness: 0.15,
        metalness: 0.2,
      })
    ),
    tankCapMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 })
    ),

    reinfGeo: trackGeo(world, new THREE.BoxGeometry(1.18, 1.18, 1.18)),
    reinfCoreGeo: trackGeo(world, new THREE.BoxGeometry(0.54, 0.54, 1.24)),
    reinfCore2Geo: trackGeo(world, new THREE.BoxGeometry(1.24, 0.54, 0.54)),
    reinfCoreMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_AMBER,
        emissive: ACCENT_ORANGE,
        emissiveIntensity: 1.25,
        roughness: 0.25,
      })
    ),

    distPedGeo: trackGeo(world, new THREE.CylinderGeometry(0.32, 0.42, 0.2, 12)),
    distRingGeo: trackGeo(world, new THREE.TorusGeometry(0.44, 0.06, 8, 22)),
    distCoreGeo: trackGeo(world, new THREE.OctahedronGeometry(0.28, 0)),
    distMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_RED,
        emissive: ACCENT_ORANGE,
        emissiveIntensity: 1.15,
        roughness: 0.25,
      })
    ),
    distRingMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_AMBER,
        emissive: ACCENT_AMBER,
        emissiveIntensity: 1.2,
      })
    ),

    scrapCubeGeo: trackGeo(world, new THREE.BoxGeometry(0.42, 0.42, 0.42)),
    scrapCubeMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.5,
      })
    ),
    heavyCrateGeo: trackGeo(world, new THREE.BoxGeometry(0.72, 0.72, 0.72)),
    heavyCrateMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.5,
        metalness: 0.55,
      })
    ),
    heavyBandGeo: trackGeo(world, new THREE.BoxGeometry(0.76, 0.14, 0.76)),
    heavyBandMat: trackMat(
      world,
      new THREE.MeshStandardMaterial({
        color: ACCENT_AMBER,
        emissive: ACCENT_AMBER,
        emissiveIntensity: 0.6,
      })
    ),

    debrisGeo: trackGeo(world, new THREE.BoxGeometry(0.22, 0.22, 0.22)),
    debrisMats: {
      fragile: trackMat(world, new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 })),
      cluster: trackMat(
        world,
        new THREE.MeshStandardMaterial({ color: ACCENT_CYAN, emissive: 0x0891b2, emissiveIntensity: 0.8 })
      ),
      reinforced: trackMat(world, new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.6 })),
      distant: trackMat(
        world,
        new THREE.MeshStandardMaterial({ color: ACCENT_ORANGE, emissive: ACCENT_ORANGE, emissiveIntensity: 0.9 })
      ),
    },
  };
}

export function buildDestructibleTargets(world) {
  const s = world.sharedAssets;
  world.targetGroup = new THREE.Group();
  world.group.add(world.targetGroup);

  for (const def of TARGET_DEFS) {
    const tGroup = new THREE.Group();
    tGroup.position.set(def.x, def.y, def.z);

    let armorMat = null;
    let spinNode = null;

    if (def.kind === 'fragile') {
      const box = new THREE.Mesh(s.fragileGeo, s.fragileMat);
      box.castShadow = true;
      box.receiveShadow = true;
      tGroup.add(box);

      const band = new THREE.Mesh(s.fragileTrimGeo, s.fragileTrimMat);
      tGroup.add(band);
    } else if (def.kind === 'cluster') {
      const tank = new THREE.Mesh(s.tankGeo, s.tankMat);
      tank.castShadow = true;
      tGroup.add(tank);

      const topCap = new THREE.Mesh(s.tankCapGeo, s.tankCapMat);
      topCap.position.y = 0.5;
      const botCap = new THREE.Mesh(s.tankCapGeo, s.tankCapMat);
      botCap.position.y = -0.5;
      tGroup.add(topCap, botCap);
    } else if (def.kind === 'reinforced') {
      // Each reinforced target keeps its own armor material so hit flash / damage tint is independent
      armorMat = trackMat(
        world,
        new THREE.MeshStandardMaterial({
          color: 0x334155,
          emissive: 0x000000,
          emissiveIntensity: 0.0,
          roughness: 0.4,
          metalness: 0.72,
        })
      );
      const body = new THREE.Mesh(s.reinfGeo, armorMat);
      body.castShadow = true;
      body.receiveShadow = true;
      tGroup.add(body);

      const core1 = new THREE.Mesh(s.reinfCoreGeo, s.reinfCoreMat);
      const core2 = new THREE.Mesh(s.reinfCore2Geo, s.reinfCoreMat);
      tGroup.add(core1, core2);
    } else if (def.kind === 'distant') {
      const ped = new THREE.Mesh(s.distPedGeo, s.tankCapMat);
      ped.position.y = -0.4;
      tGroup.add(ped);

      const ring = new THREE.Mesh(s.distRingGeo, s.distRingMat);
      ring.position.y = 0.08;
      tGroup.add(ring);

      const core = new THREE.Mesh(s.distCoreGeo, s.distMat);
      core.position.y = 0.08;
      core.castShadow = true;
      tGroup.add(core);
      spinNode = ring;
    }

    world.targetGroup.add(tGroup);

    const col = addBoxCollider(
      world,
      def.x - def.radius * 0.85,
      def.y - def.halfH,
      def.z - def.radius * 0.85,
      def.x + def.radius * 0.85,
      def.y + def.halfH,
      def.z + def.radius * 0.85
    );

    world.targets.push({
      id: def.id,
      kind: def.kind,
      group: tGroup,
      pos: new THREE.Vector3(def.x, def.y, def.z),
      radius: def.radius,
      halfH: def.halfH,
      maxHp: def.hp,
      hp: def.hp,
      collider: col,
      armorMat,
      spinNode,
      flashTimer: 0,
      destroyed: false,
    });
  }
}

function spawnScrapCube(world, x, y, z) {
  const s = world.sharedAssets;
  const cube = new THREE.Mesh(s.scrapCubeGeo, s.scrapCubeMat);
  cube.position.set(x, y, z);
  cube.castShadow = true;
  cube.receiveShadow = true;
  cube.userData = {
    isHeavy: false,
    isHeld: false,
    halfHeight: 0.21,
    radius: 0.28,
    vel: new THREE.Vector3(),
    angVel: 0,
    prevPos: new THREE.Vector3(x, y, z),
    hitTargetIds: new Set(),
    isActiveShot: false,
    flightTime: 0,
  };
  scene.add(cube);
  throwableCubes.push(cube);
  return cube;
}

function spawnHeavyCrate(world, x, y, z) {
  const s = world.sharedAssets;
  const crate = new THREE.Mesh(s.heavyCrateGeo, s.heavyCrateMat);
  const band = new THREE.Mesh(s.heavyBandGeo, s.heavyBandMat);
  crate.add(band);
  crate.position.set(x, y, z);
  crate.castShadow = true;
  crate.receiveShadow = true;
  crate.userData = {
    isHeavy: true,
    isHeld: false,
    halfHeight: 0.36,
    radius: 0.36,
    vel: new THREE.Vector3(),
    angVel: 0,
    prevPos: new THREE.Vector3(x, y, z),
    hitTargetIds: new Set(),
    isActiveShot: false,
    flightTime: 0,
  };
  scene.add(crate);
  physicsCrates.push(crate);
  return crate;
}

export function spawnWarehouseDynamicProps(world) {
  for (const sp of THROWABLE_SPAWNS) {
    spawnScrapCube(world, sp.x, sp.y, sp.z);
  }
  for (const hc of HEAVY_CRATE_SPAWNS) {
    spawnHeavyCrate(world, hc.x, hc.y, hc.z);
  }
}

function spawnDebrisChunks(world, origin, kind, count = 5) {
  const s = world.sharedAssets;
  const mat = s.debrisMats[kind] || s.debrisMats.fragile;
  for (let i = 0; i < count; i++) {
    // Cap active debris count to preserve framerate & memory
    if (world.debris.length >= MAX_DEBRIS_PIECES) {
      const oldest = world.debris.shift();
      scene.remove(oldest.mesh);
    }
    const mesh = new THREE.Mesh(s.debrisGeo, mat);
    mesh.position.copy(origin);
    mesh.scale.setScalar(0.75 + Math.random() * 0.65);
    const angle = Math.random() * Math.PI * 2;
    const spd = 2.6 + Math.random() * 4.2;
    const vel = new THREE.Vector3(
      Math.cos(angle) * spd,
      3.2 + Math.random() * 3.8,
      Math.sin(angle) * spd
    );
    scene.add(mesh);
    world.debris.push({
      mesh,
      vel,
      rotVel: (Math.random() - 0.5) * 12,
      life: 1.15 + Math.random() * 0.25,
      maxLife: 1.4,
      bounces: 0,
    });
  }
}

export function clearDebris(world) {
  for (const d of world.debris) {
    scene.remove(d.mesh);
  }
  world.debris.length = 0;
}

export function onProjectileThrown(world, thrownObj) {
  if (!world.mounted || world.disposed || world.isFinished || world.countdownTimer > 0) return;
  thrownObj.userData.isActiveShot = true;
  thrownObj.userData.flightTime = 0;
  if (!thrownObj.userData.prevPos) thrownObj.userData.prevPos = new THREE.Vector3();
  thrownObj.userData.prevPos.copy(thrownObj.position);
  thrownObj.userData.hitTargetIds = new Set();
}

export function registerCombatAttack(world, event) {
  if (!world.mounted || world.disposed || world.isFinished || world.countdownTimer > 0) return;
  world.activeAttacks.push({
    id: ++world.nextAttackId,
    kind: event.kind,
    comboStep: event.comboStep || 0,
    range: event.range || 1.75,
    damage: event.damage || 1,
    force: event.force || 5.0,
    radial: Boolean(event.radial),
    remaining: event.windowDuration ?? 0.12,
    hitIds: new Set(),
  });
}

function applyDamageToTarget(world, target, damage, impactDir, kindLabel = '') {
  if (target.destroyed || world.destroyedIds.has(target.id)) return false;

  target.hp = Math.max(0, target.hp - damage);
  if (target.hp > 0) {
    // Non-lethal armor hit flash
    target.flashTimer = 0.2;
    if (target.armorMat) {
      target.armorMat.emissive.setHex(ACCENT_AMBER);
      target.armorMat.emissiveIntensity = 1.6;
      if (target.hp === 1) {
        target.armorMat.color.setHex(0x9a3412);
      }
    }
    target.group.scale.setScalar(1.12);
    playChime('armorHit');
    spawnBurst(target.pos, ACCENT_AMBER, 12, 3.6);
    world.uiRef?.showToast?.(`ARMOR CRACKED! (${target.hp} HP left — Ground Slam shatters!)`, 1.4);
    return true;
  }

  // Target Destroyed — strictly counted once via destroyedIds
  target.destroyed = true;
  world.destroyedIds.add(target.id);
  disableBox(target.collider);
  target.group.visible = false;

  world.comboCount += 1;
  world.comboTimer = COMBO_WINDOW;
  const mult = getComboMultiplier(world.comboCount);
  const basePts = SCORE_VALUES[target.kind] ?? 100;
  const pts = Math.round(basePts * mult);

  world.score += pts;
  world.destroyedCount += 1;
  world.breakdown[target.kind] = (world.breakdown[target.kind] || 0) + 1;

  let bonusMsg = '';
  if (target.kind === 'reinforced') {
    world.timeRemaining += REINFORCED_TIME_BONUS;
    bonusMsg = ` +${REINFORCED_TIME_BONUS.toFixed(0)}s!`;
  }

  const burstColor =
    target.kind === 'cluster'
      ? ACCENT_CYAN
      : target.kind === 'reinforced'
        ? ACCENT_AMBER
        : target.kind === 'distant'
          ? ACCENT_GREEN
          : ACCENT_ORANGE;

  playChime(target.kind === 'cluster' ? 'shatter' : target.kind === 'reinforced' ? 'explode' : 'punch3');
  spawnBurst(target.pos, burstColor, target.kind === 'reinforced' ? 28 : 18, 4.8);
  if (target.kind === 'reinforced' || target.kind === 'cluster' || kindLabel === 'groundSlam') {
    spawnShockwave(new THREE.Vector3(target.pos.x, 0.05, target.pos.z), burstColor, target.kind === 'reinforced' ? 2.8 : 1.9);
  }
  spawnDebrisChunks(world, target.pos, target.kind, target.kind === 'reinforced' ? 6 : 4);

  const multStr = mult > 1 ? ` (${mult}x)` : '';
  world.uiRef?.showToast?.(`+${pts}${multStr}${bonusMsg}`, 1.25);
  return true;
}

export function updateDestruction(world, dt, elapsed, raveObj) {
  // Decay combo window
  if (world.comboTimer > 0) {
    world.comboTimer = Math.max(0, world.comboTimer - dt);
    if (world.comboTimer === 0) {
      world.comboCount = 0;
    }
  }

  // Pulse slam zone rings & spin distant target rings
  for (const ring of world.slamZoneRings) {
    const s = 1.0 + Math.sin(elapsed * 4.2) * 0.05;
    ring.scale.setScalar(s);
  }
  for (const t of world.targets) {
    if (t.destroyed) continue;
    if (t.spinNode) {
      t.spinNode.rotation.y += dt * 2.2;
      t.spinNode.rotation.x = Math.sin(elapsed * 2.0) * 0.35;
    }
    if (t.flashTimer > 0) {
      t.flashTimer = Math.max(0, t.flashTimer - dt);
      const k = t.flashTimer / 0.2;
      t.group.scale.setScalar(1.0 + k * 0.12);
      if (t.flashTimer === 0 && t.armorMat) {
        t.armorMat.emissive.setHex(t.hp < t.maxHp ? 0x7c2d12 : 0x000000);
        t.armorMat.emissiveIntensity = t.hp < t.maxHp ? 0.55 : 0.0;
      }
    }
  }

  // 1. Evaluate active combat attack windows (not every frame — only during triggered swings)
  if (raveObj && world.activeAttacks.length > 0) {
    tmpOrigin.set(raveObj.position.x, raveObj.position.y + 0.68, raveObj.position.z);
    tmpForward.set(0, 0, 1).applyQuaternion(raveObj.quaternion).normalize();

    for (let i = world.activeAttacks.length - 1; i >= 0; i--) {
      const atk = world.activeAttacks[i];
      for (const target of world.targets) {
        if (target.destroyed || atk.hitIds.has(target.id)) continue;

        tmpDir.subVectors(target.pos, raveObj.position);
        const dy = Math.abs(target.pos.y - (raveObj.position.y + 0.65));
        if (dy > 1.35) continue;

        const xzDist = Math.hypot(tmpDir.x, tmpDir.z);
        if (xzDist > atk.range + target.radius * 0.65) continue;

        if (!atk.radial && xzDist > 0.85) {
          const dirX = tmpDir.x / xzDist;
          const dirZ = tmpDir.z / xzDist;
          const dot = dirX * tmpForward.x + dirZ * tmpForward.z;
          if (dot < 0.1) continue;
        }

        // Prevent hitting targets through warehouse partition walls
        if (
          isOccludedByWall(
            world,
            tmpOrigin.x,
            tmpOrigin.y,
            tmpOrigin.z,
            target.pos.x,
            target.pos.y,
            target.pos.z
          )
        ) {
          continue;
        }

        atk.hitIds.add(target.id);
        applyDamageToTarget(world, target, atk.damage, tmpDir, atk.kind);
      }

      atk.remaining -= dt;
      if (atk.remaining <= 0) {
        world.activeAttacks.splice(i, 1);
      }
    }
  }

  // 2. Swept collision checks for thrown scrap cubes & fast-moving knocked physics crates
  const allProps = [...throwableCubes, ...physicsCrates];
  let idleThrowables = 0;
  for (const prop of allProps) {
    if (prop.userData.isHeld) continue;
    if (!prop.userData.isHeavy) idleThrowables += 1;

    if (!prop.userData.prevPos) {
      prop.userData.prevPos = prop.position.clone();
    }
    if (!prop.userData.hitTargetIds) {
      prop.userData.hitTargetIds = new Set();
    }

    const speedSq = prop.userData.vel.lengthSq();
    const isProjectile = prop.userData.isActiveShot || speedSq > 4.5;

    if (isProjectile) {
      if (prop.userData.isActiveShot) {
        prop.userData.flightTime = (prop.userData.flightTime || 0) + dt;
      }
      const a = prop.userData.prevPos;
      const b = prop.position;
      const pRad = prop.userData.radius || 0.3;

      for (const target of world.targets) {
        if (target.destroyed || prop.userData.hitTargetIds.has(target.id)) continue;
        const distSq = closestPointDistSqOnSegment(
          a.x, a.y, a.z, b.x, b.y, b.z,
          target.pos.x, target.pos.y, target.pos.z
        );
        const hitDist = target.radius + pRad + 0.16;
        if (distSq <= hitDist * hitDist) {
          prop.userData.hitTargetIds.add(target.id);
          const dmg = prop.userData.isHeavy ? 2 : 1;
          applyDamageToTarget(world, target, dmg, prop.userData.vel, 'throw');
          // Deflect projectile slightly on impact
          prop.userData.vel.multiplyScalar(-0.35);
          prop.userData.vel.y = Math.max(prop.userData.vel.y, 1.8);
          prop.userData.isActiveShot = false;
          break;
        }
      }

      if (prop.userData.flightTime > 3.2 || (prop.userData.flightTime > 0.35 && speedSq < 0.25)) {
        prop.userData.isActiveShot = false;
      }
    }

    prop.userData.prevPos.copy(prop.position);
  }

  // Keep throwable scrap cubes stocked so player always has ammo for distant rack targets
  if (idleThrowables < 4) {
    world.scrapReplenishTimer += dt;
    if (world.scrapReplenishTimer >= 2.2) {
      world.scrapReplenishTimer = 0;
      const spot = THROWABLE_SPAWNS[world.nextScrapSpawnIdx % THROWABLE_SPAWNS.length];
      world.nextScrapSpawnIdx += 1;
      spawnScrapCube(world, spot.x, 0.45, spot.z);
    }
  } else {
    world.scrapReplenishTimer = 0;
  }

  // 3. Debris physics (capped count + bounded lifetime + floor bounce)
  for (let i = world.debris.length - 1; i >= 0; i--) {
    const d = world.debris[i];
    d.life -= dt;
    if (d.life <= 0) {
      scene.remove(d.mesh);
      world.debris.splice(i, 1);
      continue;
    }
    d.vel.y += -18.0 * dt;
    d.mesh.position.addScaledVector(d.vel, dt);
    d.mesh.rotation.x += d.rotVel * dt;
    d.mesh.rotation.y += d.rotVel * 0.8 * dt;
    if (d.mesh.position.y < 0.11) {
      d.mesh.position.y = 0.11;
      if (d.bounces < 2 && d.vel.y < -1.5) {
        d.vel.y *= -0.4;
        d.vel.x *= 0.72;
        d.vel.z *= 0.72;
        d.bounces += 1;
      } else {
        d.vel.set(0, 0, 0);
      }
    }
    const shrink = Math.min(1, d.life / 0.35);
    d.mesh.scale.setScalar(shrink);
  }
}
