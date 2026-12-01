// world.js — Factory Frenzy mini-game lifecycle, conveyor sorting, and scoring

import * as THREE from 'three';
import { boxColliders, interactables, throwableCubes } from '../../worlds/worldState.js';
import { heldObject, clearHeldObject, detachHeldObject } from '../../player.js';
import { controls, scene, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { disposeObjectTree } from '../resources.js';
import { buildFactoryHall, createPackageMesh } from './hall.js';
import {
  ROUND_DURATION,
  WIN_SCORE_THRESHOLD,
  MAX_ACTIVE_PACKAGES,
  BELT_Y,
  BELT_Z,
  BELT_START_X,
  BELT_END_X,
  PACKAGE_TYPES,
} from './config.js';

const SPAWN_SEQUENCE = ['cube', 'cylinder', 'prism', 'cylinder', 'cube', 'prism', 'prism', 'cube', 'cylinder'];

function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const remaining = Math.max(0, ROUND_DURATION - world.elapsedRound);
  const accuracy = world.attempts > 0 ? Math.round((world.correctCount / world.attempts) * 100) : 100;
  const sig = `${remaining.toFixed(1)}|${world.score}|${world.correctCount}|${world.beltPaused}|${world.finished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = `Sort packages [G Grab, T Place] • Goal: ${WIN_SCORE_THRESHOLD}+ pts`;
  if (world.beltPaused && !world.finished) {
    objective = `BELT PAUSED • Pull Lever [T] to resume • Goal: ${WIN_SCORE_THRESHOLD}+ pts`;
  } else if (world.finished) {
    objective = `Score: ${world.score} pts • Sorted: ${world.correctCount} • Accuracy: ${accuracy}%`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Time:',
    carried: `${remaining.toFixed(1)}s`,
    coresLabel: 'Score:',
    cores: `${world.score}`,
    objective,
  });
}

function removePackage(world, pkg) {
  if (!pkg) return;
  const tIdx = throwableCubes.indexOf(pkg);
  if (tIdx !== -1) throwableCubes.splice(tIdx, 1);

  const pIdx = world.packages.indexOf(pkg);
  if (pIdx !== -1) world.packages.splice(pIdx, 1);

  if (pkg.parent) pkg.parent.remove(pkg);
}

function clearAllPackages(world) {
  if (heldObject && heldObject.userData?.isFactoryPackage) {
    clearHeldObject();
  }
  for (const pkg of [...world.packages]) {
    removePackage(world, pkg);
  }
  world.packages.length = 0;
}

function spawnPackage(world) {
  if (!world.group || world.packages.length >= MAX_ACTIVE_PACKAGES) return;

  const typeId = SPAWN_SEQUENCE[world.spawnIndex % SPAWN_SEQUENCE.length];
  world.spawnIndex += 1;

  const { group, def } = createPackageMesh(typeId, world);
  group.position.set(BELT_START_X, BELT_Y + def.halfHeight, BELT_Z);
  group.userData = {
    isFactoryPackage: true,
    packageType: def.id,
    packageLabel: def.label,
    onBelt: true,
    isHeavy: false,
    isHeld: false,
    vel: new THREE.Vector3(0, 0, 0),
    angVel: 0,
    radius: def.radius,
    halfHeight: def.halfHeight,
    throwCooldown: 0,
    scored: false,
  };

  world.group.add(group);
  world.packages.push(group);
  throwableCubes.push(group);
  spawnBurst(new THREE.Vector3(BELT_START_X, BELT_Y + 0.35, BELT_Z), def.colorInt, 8, 2.0);
}

function handlePlaceAttempt(world, binDef) {
  if (!world.mounted || world.disposed || world.finished) return;

  if (!heldObject || !heldObject.userData?.isFactoryPackage) {
    playChime('denied');
    world.uiRef?.showToast?.('Grab a package [G] from the conveyor belt first!', 2.0);
    return;
  }

  if (heldObject.userData.scored) return;
  heldObject.userData.scored = true;

  const pkg = detachHeldObject();
  if (!pkg) return;

  const isCorrect = pkg.userData.packageType === binDef.typeId;
  world.attempts += 1;

  const burstPos = new THREE.Vector3(binDef.x, 1.05, binDef.z);
  if (isCorrect) {
    world.streak += 1;
    const bonus = Math.min(world.streak - 1, 4) * 25;
    const pts = 100 + bonus;
    world.score += pts;
    world.correctCount += 1;
    playChime('powerup');
    spawnBurst(burstPos, binDef.colorInt, 20, 3.6);
    const streakMsg = world.streak > 1 ? ` (${world.streak}x Streak!)` : '';
    world.uiRef?.showToast?.(`+${pts} pts! ${pkg.userData.packageLabel} sorted${streakMsg}`, 1.8);
  } else {
    world.streak = 0;
    world.score = Math.max(0, world.score - 25);
    playChime('denied');
    spawnBurst(burstPos, 0xef4444, 14, 3.0);
    world.uiRef?.showToast?.(`Wrong bin! Expected ${binDef.label} (-25 pts)`, 2.0);
  }

  removePackage(world, pkg);
  updateHud(world, true);
}

function handleToggleBelt(world) {
  if (!world.mounted || world.disposed || world.finished) return;
  world.beltPaused = !world.beltPaused;
  playChime(world.beltPaused ? 'dodge' : 'mantle');
  world.uiRef?.showToast?.(
    world.beltPaused ? 'Conveyor Belt: PAUSED' : 'Conveyor Belt: RUNNING',
    1.6
  );
  updateHud(world, true);
}

export function createFactoryFrenzyWorld(context) {
  const world = {
    context,
    group: null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    uiRef: null,
    activeColliders: [],
    activeInteractables: [],
    binVisuals: [],
    packages: [],
    sharedMats: {},
    packageGeos: {},
    packageMats: {},
    leverHandle: null,
    leverAngle: -0.55,
    robotBase: null,
    robotArmB: null,
    robotArmD: null,
    pistonArm: null,
    pistonTop: null,
    beltPaused: false,
    elapsedRound: 0,
    spawnTimer: 0.4,
    spawnIndex: 0,
    score: 0,
    correctCount: 0,
    missedCount: 0,
    attempts: 0,
    streak: 0,
    finished: false,
    lastHudSignature: '',
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
  };

  return {
    id: 'factory-frenzy',
    name: 'Factory Frenzy',
    subtitle: 'Conveyor Sorting',
    baseFloorY: 0,
    spawnPosition: new THREE.Vector3(0, 0, 1.2),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Restart Shift',

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      world.disposed = false;
      world.mountEpoch += 1;

      setAtmosphere({
        background: 0x0f172a,
        fogColor: 0x0f172a,
        fogNear: 26,
        fogFar: 80,
        lightPos: [10, 22, 12],
        lightTarget: [0, 0, 0],
        shadowExtent: 15,
        shadowFar: 55,
        hemiSky: 0xe2e8f0,
        hemiGround: 0x1e293b,
        hemiIntensity: 1.1,
      });
      controls.maxPolarAngle = Math.PI * 0.54;

      world.group = new THREE.Group();
      scene.add(world.group);

      buildFactoryHall(world, {
        onPlaceAttempt: (binDef) => handlePlaceAttempt(world, binDef),
        onToggleBelt: () => handleToggleBelt(world),
      });

      updateHud(world, true);
    },

    start() {
      clearAllPackages(world);
      world.beltPaused = false;
      world.elapsedRound = 0;
      world.spawnTimer = 0.35;
      world.spawnIndex = 0;
      world.score = 0;
      world.correctCount = 0;
      world.missedCount = 0;
      world.attempts = 0;
      world.streak = 0;
      world.finished = false;
      world.lastHudSignature = '';

      updateHud(world, true);
      world.uiRef?.showToast?.('Grab packages [G] and place [T] in matching bins!', 2.8);
    },

    reset(ui) {
      world.uiRef = ui || world.uiRef;
      this.start();
    },

    update(dt, elapsed, raveObj, ui, onVictory) {
      if (!world.mounted || world.disposed) return;
      world.uiRef = ui || world.uiRef;

      // Animate lever handle smoothly
      const targetLever = world.beltPaused ? 0.55 : -0.55;
      world.leverAngle = THREE.MathUtils.lerp(world.leverAngle, targetLever, Math.min(1, dt * 10));
      if (world.leverHandle) {
        world.leverHandle.rotation.z = world.leverAngle;
      }

      // Animate bin holograms
      for (let i = 0; i < world.binVisuals.length; i++) {
        const b = world.binVisuals[i];
        b.iconMesh.rotation.y += dt * 1.8;
        b.iconMesh.position.y = 1.92 + Math.sin(elapsed * 2.8 + i) * 0.08;
      }

      // Animate industrial backdrop machinery while belt is active
      if (!world.beltPaused && !world.finished) {
        if (world.robotBase) world.robotBase.rotation.y = Math.sin(elapsed * 1.1) * 0.45;
        if (world.robotArmB) world.robotArmB.rotation.x = Math.sin(elapsed * 1.8) * 0.25;
        if (world.robotArmD) world.robotArmD.rotation.x = Math.cos(elapsed * 1.8) * 0.3;
        const pistonY = Math.sin(elapsed * 3.0) * 0.14;
        if (world.pistonArm) world.pistonArm.position.y = pistonY;
        if (world.pistonTop) world.pistonTop.position.y = pistonY;
      }

      if (world.finished) {
        updateHud(world);
        return;
      }

      world.elapsedRound += dt;

      // Escalating belt speed & spawn cadence over 60s
      const progress = Math.min(1, world.elapsedRound / ROUND_DURATION);
      const beltSpeed = 1.6 + progress * 1.1;
      const spawnInterval = 2.5 - progress * 1.05;

      if (!world.beltPaused) {
        world.spawnTimer -= dt;
        if (world.spawnTimer <= 0) {
          spawnPackage(world);
          world.spawnTimer = spawnInterval;
        }
      }

      // Update active packages
      for (const pkg of [...world.packages]) {
        if (pkg.userData.isHeld) {
          pkg.userData.onBelt = false;
          continue;
        }
        if (pkg.userData.onBelt) {
          if (!world.beltPaused) {
            pkg.position.x += beltSpeed * dt;
          }
          pkg.position.y = BELT_Y + pkg.userData.halfHeight;
          pkg.position.z = BELT_Z;
          pkg.userData.vel.set(0, 0, 0);

          if (pkg.position.x >= BELT_END_X) {
            world.missedCount += 1;
            spawnBurst(new THREE.Vector3(BELT_END_X, BELT_Y + 0.35, BELT_Z), 0x94a3b8, 6, 1.8);
            removePackage(world, pkg);
          }
        }
      }

      // Round end check
      if (world.elapsedRound >= ROUND_DURATION) {
        world.finished = true;
        world.elapsedRound = ROUND_DURATION;
        clearAllPackages(world);

        const accuracy = world.attempts > 0 ? Math.round((world.correctCount / world.attempts) * 100) : 100;
        const won = world.score >= WIN_SCORE_THRESHOLD;
        const summary = `Sorted: ${world.correctCount} • Missed: ${world.missedCount} • Accuracy: ${accuracy}%`;

        if (won) {
          if (raveObj) {
            spawnShockwave(new THREE.Vector3(raveObj.position.x, raveObj.position.y + 0.08, raveObj.position.z), 0xeab308, 3.2);
            spawnBurst(new THREE.Vector3(raveObj.position.x, raveObj.position.y + 1.0, raveObj.position.z), 0xeab308, 28, 4.6);
          }
          onVictory?.();
        } else {
          playChime('denied');
        }

        updateHud(world, true);
        world.context?.finish({
          outcome: won ? 'win' : 'lose',
          elapsedSeconds: ROUND_DURATION,
          score: world.score,
          summary,
        });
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
      world.mountEpoch += 1;

      clearAllPackages(world);

      for (const c of world.activeColliders) {
        const idx = boxColliders.indexOf(c);
        if (idx !== -1) boxColliders.splice(idx, 1);
      }
      world.activeColliders.length = 0;

      for (const item of world.activeInteractables) {
        const idx = interactables.indexOf(item);
        if (idx !== -1) interactables.splice(idx, 1);
      }
      world.activeInteractables.length = 0;

      world.binVisuals.length = 0;

      for (const geo of world.disposableGeos) geo.dispose();
      world.disposableGeos.length = 0;
      for (const mat of world.disposableMats) mat.dispose();
      world.disposableMats.length = 0;
      for (const tex of world.disposableTexs) tex.dispose();
      world.disposableTexs.length = 0;

      if (world.group) {
        disposeObjectTree(world.group);
        scene.remove(world.group);
        world.group = null;
      }

      controls.maxPolarAngle = Math.PI * 0.48;
      resetAtmosphere();
      world.uiRef?.setStats({ carriedLabel: 'Carried:', coresLabel: 'Deposited:' });
    },
  };
}
