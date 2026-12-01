// world.js — Rampage mini-game lifecycle, timer, HUD, boundary clamping, and clean disposal

import * as THREE from 'three';
import { scene, controls, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { setCombatObserver, setThrowObserver, fadeTo, upVec } from '../../player.js';
import { boxColliders, cameraColliders, physicsCrates, throwableCubes } from '../../worlds/worldState.js';
import { playChime } from '../../audio.js';
import { spawnShockwave } from '../../effects.js';
import { disposeObjectTree } from '../resources.js';
import { buildRampageEnvironment } from './environment.js';
import {
  initSharedDestructionAssets,
  buildDestructibleTargets,
  spawnWarehouseDynamicProps,
  clearDebris,
  onProjectileThrown,
  registerCombatAttack,
  updateDestruction,
  getComboMultiplier,
} from './destruction.js';
import {
  ACCENT_AMBER,
  ARENA,
  ROUND_DURATION,
  COUNTDOWN_DURATION,
  WIN_SCORE_THRESHOLD,
  CLEAR_TIME_BONUS_PER_SEC,
  TARGET_DEFS,
} from './config.js';

function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const remaining = TARGET_DEFS.length - world.destroyedCount;
  const mult = getComboMultiplier(world.comboCount);
  const cdBeat = world.countdownTimer > 0 ? Math.ceil(world.countdownTimer / 0.8) : 0;
  const timeStr = cdBeat > 0
    ? `GO IN ${cdBeat}`
    : `${Math.max(0, world.timeRemaining).toFixed(1)}s`;
  const comboStr = mult > 1 ? ` • COMBO ${world.comboCount} (${mult}x)` : '';
  const sig = `${world.score}|${timeStr}|${remaining}|${mult}|${world.isFinished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = `Targets: ${remaining}/${TARGET_DEFS.length} • Goal: ${WIN_SCORE_THRESHOLD}${comboStr}`;
  if (cdBeat > 0) {
    objective = `Get Ready! Demolition starts in ${cdBeat}...`;
  } else if (world.isFinished) {
    objective =
      world.destroyedCount === TARGET_DEFS.length
        ? `TOTAL DEMOLITION! Score: ${world.score} pts`
        : `Time Up! Final Score: ${world.score} pts (Goal: ${WIN_SCORE_THRESHOLD})`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Score:',
    carried: `${world.score}`,
    coresLabel: 'Time:',
    cores: timeStr,
    objective,
    victory: world.isFinished && world.score >= WIN_SCORE_THRESHOLD,
  });
}

function clearDynamicProps() {
  for (const obj of [...physicsCrates, ...throwableCubes]) {
    obj.userData.isHeld = false;
    if (obj.parent) obj.parent.remove(obj);
  }
  physicsCrates.length = 0;
  throwableCubes.length = 0;
}

function clearTargets(world) {
  for (const t of world.targets) {
    if (t.collider) {
      const idx = boxColliders.indexOf(t.collider);
      if (idx !== -1) boxColliders.splice(idx, 1);
      const actIdx = world.activeBoxColliders.indexOf(t.collider);
      if (actIdx !== -1) world.activeBoxColliders.splice(actIdx, 1);
    }
  }
  world.targets.length = 0;
  if (world.targetGroup && world.targetGroup.parent) {
    world.targetGroup.parent.remove(world.targetGroup);
  }
  world.targetGroup = null;
}

export function createRampageWorld(context) {
  const { finish, ui, manager } = context || {};

  const world = {
    context,
    uiRef: ui || null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    group: null,
    targetGroup: null,
    sharedAssets: null,
    isFinished: false,
    countdownTimer: COUNTDOWN_DURATION,
    goFlashTimer: 0,
    timeRemaining: ROUND_DURATION,
    elapsedActive: 0,
    score: 0,
    comboCount: 0,
    comboTimer: 0,
    destroyedCount: 0,
    destroyedIds: new Set(),
    breakdown: { fragile: 0, cluster: 0, reinforced: 0, distant: 0 },
    targets: [],
    slamZoneRings: [],
    activeAttacks: [],
    nextAttackId: 0,
    debris: [],
    scrapReplenishTimer: 0,
    nextScrapSpawnIdx: 0,
    activeBoxColliders: [],
    activeCameraColliders: [],
    wallOccludingBoxes: [],
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
    loadedGltfRoots: [],
    lastHudSignature: '',
  };

  function completeRound(onVictory, allCleared = false) {
    if (world.isFinished) return;
    world.isFinished = true;
    world.goFlashTimer = 0;
    world.uiRef?.hideCountdown?.();

    let timeBonus = 0;
    if (allCleared && world.timeRemaining > 0) {
      timeBonus = Math.round(world.timeRemaining * CLEAR_TIME_BONUS_PER_SEC);
      world.score += timeBonus;
    }

    const won = world.score >= WIN_SCORE_THRESHOLD;
    if (won) {
      onVictory?.();
      playChime('victory');
    } else {
      playChime('fall');
    }

    const b = world.breakdown;
    const bonusNote = timeBonus > 0 ? ` (+${timeBonus} Clear Bonus)` : '';
    const summary =
      `Score: ${world.score}${bonusNote} • Goal: ${WIN_SCORE_THRESHOLD} • ` +
      `Fragile ${b.fragile}/8 • Tanks ${b.cluster}/9 • Reinforced ${b.reinforced}/3 • Distant ${b.distant}/4`;

    updateHud(world, true);
    finish?.({
      outcome: won ? 'win' : 'lose',
      elapsedSeconds: world.elapsedActive,
      score: world.score,
      summary,
    });
  }

  return {
    id: 'rampage',
    name: 'Rampage',
    subtitle: 'Demolition Yard',
    baseFloorY: 0,
    spawnPosition: new THREE.Vector3(0, 0, 9.5),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Restart Demolition',

    get overrideLocomotion() {
      return world.countdownTimer > 0;
    },

    mount(uiRef) {
      world.uiRef = uiRef || world.uiRef;
      world.mounted = true;
      world.disposed = false;
      const epoch = ++world.mountEpoch;

      setAtmosphere({
        background: 0x1b1612,
        fogColor: 0x1b1612,
        fogNear: 26,
        fogFar: 75,
        lightPos: [10, 20, 10],
        lightTarget: [0, 0, 0],
        shadowExtent: 18,
        shadowFar: 55,
        hemiSky: 0xfef3c7,
        hemiGround: 0x1e293b,
        hemiIntensity: 1.45,
      });
      controls.maxDistance = 11.5;

      buildRampageEnvironment(world, epoch);
      initSharedDestructionAssets(world);
      setCombatObserver((evt) => registerCombatAttack(world, evt));
      setThrowObserver((obj) => onProjectileThrown(world, obj));
    },

    start() {
      clearTargets(world);
      clearDynamicProps();
      clearDebris(world);

      world.isFinished = false;
      world.countdownTimer = COUNTDOWN_DURATION;
      world.goFlashTimer = 0;
      world.timeRemaining = ROUND_DURATION;
      world.elapsedActive = 0;
      world.score = 0;
      world.comboCount = 0;
      world.comboTimer = 0;
      world.destroyedCount = 0;
      world.destroyedIds.clear();
      world.breakdown = { fragile: 0, cluster: 0, reinforced: 0, distant: 0 };
      world.activeAttacks.length = 0;
      world.scrapReplenishTimer = 0;
      world.nextScrapSpawnIdx = 0;
      world.lastHudSignature = '';

      buildDestructibleTargets(world);
      spawnWarehouseDynamicProps(world);
      const initSec = Math.ceil(COUNTDOWN_DURATION / 0.8);
      playChime('switch');
      world.uiRef?.showCountdown?.(`${initSec}`, 'GET READY', false);
      updateHud(world, true);
    },

    reset(uiRef) {
      if (manager?.isInMinigame()) {
        manager.retryMinigame();
        return;
      }
      world.uiRef = uiRef || world.uiRef;
      this.start();
    },

    clampPosition(pos) {
      pos.x = THREE.MathUtils.clamp(pos.x, ARENA.minX + 0.45, ARENA.maxX - 0.45);
      pos.z = THREE.MathUtils.clamp(pos.z, ARENA.minZ + 0.45, ARENA.maxZ - 0.45);
    },

    clampDynamicObject(obj) {
      const r = obj.userData.radius || 0.32;
      if (obj.position.x < ARENA.minX + r) {
        obj.position.x = ARENA.minX + r;
        obj.userData.vel.x *= -0.45;
      } else if (obj.position.x > ARENA.maxX - r) {
        obj.position.x = ARENA.maxX - r;
        obj.userData.vel.x *= -0.45;
      }
      if (obj.position.z < ARENA.minZ + r) {
        obj.position.z = ARENA.minZ + r;
        obj.userData.vel.z *= -0.45;
      } else if (obj.position.z > ARENA.maxZ - r) {
        obj.position.z = ARENA.maxZ - r;
        obj.userData.vel.z *= -0.45;
      }
    },

    update(dt, elapsed, raveObj, uiRef, onVictory) {
      if (!world.mounted || world.disposed) return;
      world.uiRef = uiRef || world.uiRef;
      if (world.isFinished) return;

      if (world.countdownTimer > 0) {
        const prevSec = Math.ceil(world.countdownTimer / 0.8);
        world.countdownTimer = Math.max(0, world.countdownTimer - dt);
        const currSec = Math.ceil(world.countdownTimer / 0.8);
        if (currSec !== prevSec && currSec > 0) {
          playChime('switch');
          const subtexts = {
            3: 'GET READY',
            2: 'F PUNCH • V SPIN KICK',
            1: 'SPACE+C SLAM • G THROW',
          };
          world.uiRef?.showCountdown?.(`${currSec}`, subtexts[currSec] || '', false);
        }
        if (world.countdownTimer === 0) {
          playChime('powerup');
          world.goFlashTimer = 0.7;
          world.uiRef?.showCountdown?.('GO!', 'RAMPAGE UNLEASHED!', true);
          if (raveObj) {
            spawnShockwave(raveObj.position.clone(), ACCENT_AMBER, 3.2);
          }
          world.uiRef?.showToast?.('SMASH! F Punch • V Spin Kick • Space+C Slam • G Throw!', 3.2);
        }
        if (raveObj) {
          raveObj.position.set(0, 0, 9.5);
          raveObj.quaternion.setFromAxisAngle(upVec, Math.PI);
          fadeTo('Idle', 0.15, 1.0);
        }
        updateDestruction(world, dt, elapsed, null);
        updateHud(world);
        return;
      }

      if (world.goFlashTimer > 0) {
        world.goFlashTimer = Math.max(0, world.goFlashTimer - dt);
        if (world.goFlashTimer === 0) {
          world.uiRef?.hideCountdown?.();
        }
      }

      world.elapsedActive += dt;
      world.timeRemaining = Math.max(0, world.timeRemaining - dt);

      updateDestruction(world, dt, elapsed, raveObj);

      if (world.destroyedCount >= TARGET_DEFS.length) {
        completeRound(onVictory, true);
        return;
      }

      if (world.timeRemaining <= 0) {
        completeRound(onVictory, false);
        return;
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
      world.countdownTimer = 0;
      world.goFlashTimer = 0;
      world.mountEpoch += 1;
      world.uiRef?.hideCountdown?.();

      setCombatObserver(null);
      setThrowObserver(null);

      clearTargets(world);
      clearDynamicProps();
      clearDebris(world);
      world.slamZoneRings.length = 0;
      world.activeAttacks.length = 0;
      world.wallOccludingBoxes.length = 0;

      for (const c of world.activeBoxColliders) {
        const idx = boxColliders.indexOf(c);
        if (idx !== -1) boxColliders.splice(idx, 1);
      }
      world.activeBoxColliders.length = 0;

      for (const camCol of world.activeCameraColliders) {
        const idx = cameraColliders.indexOf(camCol);
        if (idx !== -1) cameraColliders.splice(idx, 1);
      }
      world.activeCameraColliders.length = 0;

      for (const root of world.loadedGltfRoots) {
        disposeObjectTree(root);
      }
      world.loadedGltfRoots.length = 0;

      for (const g of world.disposableGeos) g.dispose();
      for (const m of world.disposableMats) m.dispose();
      for (const t of world.disposableTexs) t.dispose();
      world.disposableGeos.length = 0;
      world.disposableMats.length = 0;
      world.disposableTexs.length = 0;

      if (world.group) {
        scene.remove(world.group);
        world.group = null;
      }

      controls.maxDistance = 15.0;
      resetAtmosphere();
      world.uiRef?.setStats({ carriedLabel: 'Carried:', coresLabel: 'Deposited:' });
    },
  };
}
