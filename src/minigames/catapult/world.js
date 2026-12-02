import { physicsCrates, throwableCubes } from '../../worlds/worldState.js';
import { updateHud } from './hud.js';
import {
  SHOTS_PER_LAYOUT,
  LAUNCH_X_LIMIT,
  LAUNCH_Z_MIN,
  LAUNCH_Z_MAX,
  RANGE_Z_MIN,
  TOTAL_LAYOUTS,
} from './config.js';
import * as THREE from 'three';
import { setAtmosphere, scene, controls, camera, resetAtmosphere } from '../../scene.js';
import { playChime } from '../../audio.js';
import { initSharedProjectileAssets, replenishBayAmmo, clearAllProjectiles } from './projectiles.js';
import { buildYardEnvironment } from './environment.js';
import { setThrowObserver, resetPlayer } from '../../player.js';
import {
  buildStage,
  closestPointDistSqOnSegment,
  emitValidatedTargetHit,
  detonateCanister,
  destroyDestructible,
  clearStageObjects,
} from './targets.js';
import { disposeObjectTree } from '../resources.js';

function onProjectileThrown(world, thrownObj) {
  if (!world.mounted || world.disposed || world.finished || world.stageClearTimer > 0) return;
  if (world.shotsRemaining <= 0) return;

  world.shotsRemaining = Math.max(0, world.shotsRemaining - 1);
  world.totalThrowsUsed += 1;

  thrownObj.userData.isActiveShot = true;
  thrownObj.userData.settled = false;
  thrownObj.userData.flightTime = 0;
  thrownObj.userData.lastPos.copy(thrownObj.position);
  thrownObj.userData.prevVel.copy(thrownObj.userData.vel);
  thrownObj.userData.hitTargetIds = new Set();
  world.trackedProjectiles.push(thrownObj);

  if (world.shotsRemaining === 0) {
    world.outOfAmmoTimer = 0;
    for (const obj of [...physicsCrates, ...throwableCubes]) {
      if (!obj.userData.isActiveShot) obj.userData.locked = true;
    }
  } else {
    world.dispenserReplenishTimer = 0.55;
  }

  updateHud(world, true);
}

export function createCatapultWorld(context) {
  const world = {
    context,
    group: null,
    stageGroup: null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    uiRef: null,
    layoutIndex: 0,
    shotsRemaining: SHOTS_PER_LAYOUT,
    totalThrowsUsed: 0,
    totalHits: 0,
    score: 0,
    finished: false,
    stageClearTimer: 0,
    outOfAmmoTimer: 0,
    dispenserReplenishTimer: 0,
    nextProjectileId: 1,
    lastHudSignature: '',
    spawnPos: new THREE.Vector3(0, 0, 9.6),
    activeTargets: [],
    activeDestructibles: [],
    stageColliders: [],
    trackedProjectiles: [],
    dispenserSlots: new Map(),
    hitEvents: [],
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
    loadedGltfRoots: [],
    stageGeos: [],
    stageMats: [],
    orbGeo: null,
    orbMat: null,
    crateGeo: null,
    crateMat: null,
    crateBandGeo: null,
    crateBandMat: null,
    canisterGeo: null,
    canisterMat: null,
    canisterBandGeo: null,
    canisterBandMat: null,
  };

  return {
    id: 'catapult',
    name: 'Catapult',
    subtitle: 'Slingshot Range',
    spawnPosition: world.spawnPos.clone(),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Retry Range',

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      world.disposed = false;
      const epoch = ++world.mountEpoch;

      setAtmosphere({
        background: 0x1a1724,
        fogColor: 0x1a1724,
        fogNear: 28,
        fogFar: 90,
        lightPos: [12, 22, 12],
        lightTarget: [0, 1, -4],
        shadowExtent: 22,
        shadowFar: 65,
        hemiSky: 0xffedd5,
        hemiGround: 0x1e293b,
        hemiIntensity: 1.2,
      });

      world.group = new THREE.Group();
      scene.add(world.group);

      initSharedProjectileAssets(world);
      buildYardEnvironment(world, epoch);
      setThrowObserver(onProjectileThrown.bind(null, world));
    },

    start() {
      world.layoutIndex = 0;
      world.shotsRemaining = SHOTS_PER_LAYOUT;
      world.totalThrowsUsed = 0;
      world.totalHits = 0;
      world.score = 0;
      world.finished = false;
      world.stageClearTimer = 0;
      world.outOfAmmoTimer = 0;
      world.dispenserReplenishTimer = 0;
      world.uiRef?.hideCountdown?.();
      world.hitEvents.length = 0;
      world.lastHudSignature = '';
      buildStage(world, 0);
    },

    reset(ui) {
      world.uiRef = ui || world.uiRef;
      this.start();
    },

    clampPosition(pos) {
      pos.x = THREE.MathUtils.clamp(pos.x, -LAUNCH_X_LIMIT, LAUNCH_X_LIMIT);
      pos.z = THREE.MathUtils.clamp(pos.z, LAUNCH_Z_MIN, LAUNCH_Z_MAX);
    },

    clampDynamicObject(obj) {
      obj.position.x = THREE.MathUtils.clamp(obj.position.x, -12.8, 12.8);
      if (obj.position.z < RANGE_Z_MIN) {
        obj.position.z = RANGE_Z_MIN;
        obj.userData.vel.z *= -0.4;
      } else if (obj.position.z > 13.5) {
        obj.position.z = 13.5;
        obj.userData.vel.z *= -0.4;
      }
    },

    update(dt, elapsed, raveObj, ui, onVictory) {
      if (!world.mounted || world.disposed) return;
      world.uiRef = ui || world.uiRef;

      if (world.finished) return;

      // Replenish dispenser slots smoothly
      if (world.dispenserReplenishTimer > 0) {
        world.dispenserReplenishTimer -= dt;
        if (world.dispenserReplenishTimer <= 0) {
          replenishBayAmmo(world, false);
        }
      }

      // Pulse unhit target centers subtly
      for (const t of world.activeTargets) {
        if (!t.hit) {
          const s = 1.0 + Math.sin(elapsed * 3.2 + t.pos.x) * 0.035;
          t.group.scale.setScalar(s);
        }
      }

      // Check active projectiles (swept collision against targets & destructibles)
      let anyInFlight = false;
      for (const proj of world.trackedProjectiles) {
        if (proj.userData.settled || proj.userData.isHeld || !proj.parent) continue;
        proj.userData.flightTime += dt;

        const a = proj.userData.lastPos;
        const b = proj.position;
        const pRadius = proj.userData.radius || 0.22;

        // 1. Check Mandatory Targets
        for (const t of world.activeTargets) {
          if (t.hit || proj.userData.hitTargetIds.has(t.id)) continue;
          const hitInfo = closestPointDistSqOnSegment(
            a.x, a.y, a.z, b.x, b.y, b.z,
            t.pos.x, t.pos.y, t.pos.z
          );
          const hitDist = t.radius + pRadius + 0.16;
          if (hitInfo.distSq <= hitDist * hitDist) {
            emitValidatedTargetHit(world, proj, t, { x: hitInfo.cx, y: hitInfo.cy, z: hitInfo.cz });
            if (proj.userData.isExplosive && !proj.userData.detonated) {
              detonateCanister(world, proj);
              break;
            }
          }
        }

        if (proj.userData.detonated) continue;

        // 2. Check Destructibles
        for (const d of world.activeDestructibles) {
          if (d.destroyed || proj.userData.hitTargetIds.has(d.id)) continue;
          const hitInfo = closestPointDistSqOnSegment(
            a.x, a.y, a.z, b.x, b.y, b.z,
            d.pos.x, d.pos.y, d.pos.z
          );
          const hitDist = d.radius + pRadius + 0.14;
          if (hitInfo.distSq <= hitDist * hitDist) {
            destroyDestructible(world, d, proj);
            if (proj.userData.isExplosive && !proj.userData.detonated) {
              detonateCanister(world, proj);
              break;
            }
          }
        }

        if (proj.userData.detonated) continue;

        // 3. Explosive Canister floor/cover impact trigger
        if (proj.userData.isExplosive && proj.userData.flightTime > 0.12) {
          const hitFloor = proj.position.y <= (proj.userData.halfHeight || 0.24) + 0.08 && proj.userData.vel.y <= 0.1;
          const dvSq = proj.userData.prevVel.distanceToSquared(proj.userData.vel);
          const sharpImpact = dvSq > 16.0;
          if (hitFloor || sharpImpact) {
            detonateCanister(world, proj);
            continue;
          }
        }

        proj.userData.lastPos.copy(proj.position);
        proj.userData.prevVel.copy(proj.userData.vel);

        // Determine if projectile has settled
        const speedSq = proj.userData.vel.lengthSq();
        const lowToGround = proj.position.y <= (proj.userData.halfHeight || 0.36) + 0.12;
        if (proj.userData.flightTime > 3.8 || (proj.userData.flightTime > 0.45 && speedSq < 0.08 && lowToGround)) {
          proj.userData.settled = true;
        } else {
          anyInFlight = true;
        }
      }

      // Check stage clear
      const remainingTargets = world.activeTargets.filter((t) => !t.hit).length;
      if (remainingTargets === 0 && world.stageClearTimer === 0) {
        const spareBonus = world.shotsRemaining * 150;
        const hasNext = world.layoutIndex + 1 < TOTAL_LAYOUTS;
        playChime('powerup');
        if (spareBonus > 0) {
          world.score += spareBonus;
        }
        const subtext = spareBonus > 0
          ? `+${spareBonus} Spare Shot Bonus!${hasNext ? ` • Next: Layout ${world.layoutIndex + 2}/${TOTAL_LAYOUTS}` : ''}`
          : (hasNext ? `Advancing to Layout ${world.layoutIndex + 2}/${TOTAL_LAYOUTS}...` : 'Final Layout Complete!');
        world.uiRef?.showCountdown?.(
          `LAYOUT ${world.layoutIndex + 1} CLEARED!`,
          subtext,
          true
        );
        world.stageClearTimer = 1.8;
        updateHud(world, true);
      }

      if (world.stageClearTimer > 0) {
        world.stageClearTimer -= dt;
        if (world.stageClearTimer <= 0) {
          world.stageClearTimer = 0;
          world.uiRef?.hideCountdown?.();
          if (world.layoutIndex + 1 < TOTAL_LAYOUTS) {
            world.layoutIndex += 1;
            playChime('checkpoint');
            resetPlayer(world.spawnPos, Math.PI);
            controls.target.set(world.spawnPos.x, world.spawnPos.y + 0.8, world.spawnPos.z);
            camera.position.set(world.spawnPos.x, world.spawnPos.y + 3.0, world.spawnPos.z + 4.4);
            buildStage(world, world.layoutIndex);
          } else {
            world.finished = true;
            onVictory?.();
            updateHud(world, true);
            world.context?.finish({
              outcome: 'win',
              score: world.score,
              summary: `All 3 Layouts Cleared • Hits: ${world.totalHits} • Throws: ${world.totalThrowsUsed}`,
            });
          }
        }
        return;
      }

      // Check out-of-ammo failure after last projectile settles or bounded timeout
      if (world.shotsRemaining === 0 && remainingTargets > 0) {
        world.outOfAmmoTimer += dt;
        if (!anyInFlight || world.outOfAmmoTimer >= 4.0) {
          world.finished = true;
          updateHud(world, true);
          world.context?.finish({
            outcome: 'lose',
            score: world.score,
            summary: `Out of shots on Layout ${world.layoutIndex + 1}/${TOTAL_LAYOUTS} • Hits: ${world.totalHits}`,
          });
          return;
        }
      }

      updateHud(world);
    },

    unmount() {
      this.dispose();
    },

    dispose() {
      if (world.disposed) return;
      world.disposed = true;
      world.mounted = false;
      world.mountEpoch += 1;

      setThrowObserver(null);
      clearStageObjects(world);
      clearAllProjectiles(world);

      for (const root of world.loadedGltfRoots) disposeObjectTree(root);
      world.loadedGltfRoots.length = 0;

      for (const geo of world.disposableGeos) geo.dispose();
      world.disposableGeos.length = 0;
      for (const mat of world.disposableMats) mat.dispose();
      world.disposableMats.length = 0;
      for (const tex of world.disposableTexs) tex.dispose();
      world.disposableTexs.length = 0;

      if (world.group) {
        scene.remove(world.group);
        world.group = null;
      }

      resetAtmosphere();
      world.uiRef?.hideCountdown?.();
      world.uiRef?.setStats({ carriedLabel: 'Carried:', coresLabel: 'Deposited:' });
    },
  };
}
