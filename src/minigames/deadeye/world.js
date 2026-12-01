// world.js — Deadeye mini-game lifecycle, first-person turret camera, aim input, and HUD

import * as THREE from 'three';
import { scene, renderer, camera, controls, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { getRave } from '../../player.js';
import { boxColliders, interactables } from '../../worlds/worldState.js';
import { playChime } from '../../audio.js';
import { disposeObjectTree } from '../resources.js';
import { buildDeadeyeEnvironment } from './environment.js';
import { buildGalleryTargets, updateGallery, fireEnergyPulse } from './gallery.js';
import {
  ACCENT_MAGENTA,
  ROUND_DURATION,
  COUNTDOWN_DURATION,
  MAX_AMMO,
  WIN_SCORE_THRESHOLD,
  TURRET_POS,
  CONSOLE_POS,
  CHAMBER,
  YAW_LIMIT,
  PITCH_MIN,
  PITCH_MAX,
} from './config.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function getReticleEls() {
  return {
    root: document.getElementById('deadeye-reticle'),
    hitmarker: document.getElementById('deadeye-hitmarker'),
    scoreHud: document.getElementById('deadeye-score-hud'),
    bigScore: document.getElementById('deadeye-big-score'),
    scoreDelta: document.getElementById('deadeye-score-delta'),
    reticleDelta: document.getElementById('deadeye-reticle-delta'),
  };
}

function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const cdBeat = world.countdownTimer > 0 ? Math.ceil(world.countdownTimer / 0.8) : 0;
  const timeStr = cdBeat > 0
    ? `GO IN ${cdBeat}`
    : `${Math.max(0, world.timeRemaining).toFixed(1)}s`;
  const sig = `${world.score}|${world.ammo}|${timeStr}|${world.isMounted}|${world.isFinished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  const { bigScore } = getReticleEls();
  if (bigScore) {
    bigScore.textContent = `${world.score}`;
    bigScore.classList.toggle('won', world.score >= WIN_SCORE_THRESHOLD);
  }

  const accuracy = world.shotsFired > 0 ? Math.round((world.hits / world.shotsFired) * 100) : 0;
  let objective = 'Mount the Energy Emitter at the console.';
  if (world.isFinished) {
    objective = `Round Complete • Score: ${world.score} • Accuracy: ${accuracy}%`;
  } else if (world.isMounted && cdBeat > 0) {
    objective = `Calibrating Energy Emitter — Starting in ${cdBeat}...`;
  } else if (world.isMounted) {
    objective = `Ammo: ${world.ammo}/${MAX_AMMO} • Accuracy: ${accuracy}% • Goal: ${WIN_SCORE_THRESHOLD}`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Score:',
    carried: `${world.score}`,
    coresLabel: 'Time / Ammo:',
    cores: `${timeStr} • ${world.ammo}`,
    objective,
  });
}

export function createDeadeyeWorld(context) {
  const { finish, ui, addScopedListener, manager } = context || {};

  const world = {
    context,
    uiRef: ui || null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    group: null,
    overrideLocomotion: false,
    isMounted: false,
    isFinished: false,
    countdownTimer: 0,
    lastCountdownBeat: 0,
    goFlashTimer: 0,
    deltaTimer: 0,
    pendingFinishTimer: -1,
    timeRemaining: ROUND_DURATION,
    ammo: MAX_AMMO,
    score: 0,
    shotsFired: 0,
    hits: 0,
    misses: 0,
    streak: 0,
    fireCooldown: 0,
    aimYaw: 0,
    aimPitch: 0.07,
    dragPointer: null,
    lastPointerX: 0,
    lastPointerY: 0,
    dragDistance: 0,
    hitmarkerTimer: 0,
    turret: null,
    occluders: [],
    movingOccluders: [],
    targets: [],
    tracers: [],
    activeBoxColliders: [],
    activeInteractables: [],
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
    loadedGltfRoots: [],
    lastHudSignature: '',
  };

  const heldAimKeys = new Set();

  function flashHitmarker(kind) {
    const { hitmarker } = getReticleEls();
    if (!hitmarker) return;
    hitmarker.classList.remove('hit', 'decoy', 'blocked');
    if (kind === 'hit') hitmarker.classList.add('hit');
    else if (kind === 'decoy') hitmarker.classList.add('decoy');
    else if (kind === 'blocked') hitmarker.classList.add('blocked');
    world.hitmarkerTimer = 0.18;
  }

  function showScoreDelta(pts, kind) {
    const { bigScore, scoreDelta, reticleDelta } = getReticleEls();
    if (!bigScore) return;

    bigScore.classList.remove('pulse-add', 'pulse-sub');
    void bigScore.offsetWidth;

    let text = '';
    let cls = '';
    if (pts > 0) {
      text = `+${pts}`;
      cls = 'delta-add';
      bigScore.classList.add('pulse-add');
    } else if (pts < 0) {
      text = `${pts}`;
      cls = 'delta-sub';
      bigScore.classList.add('pulse-sub');
    } else if (kind === 'blocked') {
      text = 'BLOCKED';
      cls = 'delta-blocked';
    }

    if (scoreDelta && text) {
      scoreDelta.textContent = text;
      scoreDelta.className = cls;
      scoreDelta.style.animation = 'none';
      void scoreDelta.offsetWidth;
      scoreDelta.style.animation = '';
      scoreDelta.classList.remove('hidden');
    }

    if (reticleDelta && text) {
      reticleDelta.textContent = text;
      reticleDelta.className = cls;
      reticleDelta.style.animation = 'none';
      void reticleDelta.offsetWidth;
      reticleDelta.style.animation = '';
      reticleDelta.classList.remove('hidden');
    }

    world.deltaTimer = 0.85;
  }

  function enterTurretMode({ pointerLock = true } = {}) {
    if (world.isMounted || world.isFinished || world.disposed) return;
    world.isMounted = true;
    world.overrideLocomotion = true;
    world.countdownTimer = COUNTDOWN_DURATION;
    world.lastCountdownBeat = Math.ceil(COUNTDOWN_DURATION / 0.8);
    world.goFlashTimer = 0;
    controls.enabled = false;

    const raveObj = getRave();
    if (raveObj) raveObj.visible = false;

    const { root, scoreHud, bigScore } = getReticleEls();
    if (root) root.classList.remove('hidden');
    if (scoreHud) scoreHud.classList.remove('hidden');
    if (bigScore) {
      bigScore.textContent = `${world.score}`;
      bigScore.classList.toggle('won', world.score >= WIN_SCORE_THRESHOLD);
    }

    playChime('switch');
    world.uiRef?.hideToast();
    world.uiRef?.showCountdown?.(`${world.lastCountdownBeat}`, 'TARGET RANGE CALIBRATING', false);

    if (pointerLock) {
      try {
        const p = renderer.domElement.requestPointerLock?.();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {
        // Drag aim works if pointer lock is denied.
      }
    }
    updateHud(world, true);
  }

  function triggerShot() {
    if (world.countdownTimer > 0) return;
    const fired = fireEnergyPulse(world, camera, (kind, pts) => {
      flashHitmarker(kind);
      showScoreDelta(pts, kind);
    });
    if (fired) {
      updateHud(world, true);
      if (world.ammo <= 0 && world.pendingFinishTimer < 0) {
        world.pendingFinishTimer = 0.35;
      }
    }
  }

  function completeRound() {
    if (world.isFinished) return;
    world.isFinished = true;
    world.dragPointer = null;
    heldAimKeys.clear();

    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    world.uiRef?.hideCountdown?.();
    const { root, scoreHud, scoreDelta, reticleDelta } = getReticleEls();
    if (root) root.classList.add('hidden');
    if (scoreHud) scoreHud.classList.add('hidden');
    if (scoreDelta) scoreDelta.classList.add('hidden');
    if (reticleDelta) reticleDelta.classList.add('hidden');

    const accuracy = world.shotsFired > 0 ? Math.round((world.hits / world.shotsFired) * 100) : 0;
    const won = world.score >= WIN_SCORE_THRESHOLD;
    if (won) playChime('victory');

    updateHud(world, true);
    finish?.({
      outcome: won ? 'win' : 'loss',
      score: world.score,
      elapsedSeconds: Math.max(0, ROUND_DURATION - world.timeRemaining),
      summary: `Score: ${world.score} (Goal ${WIN_SCORE_THRESHOLD}) • ${world.hits}/${world.shotsFired} hits (${accuracy}% accuracy)`,
    });
  }

  return {
    id: 'deadeye',
    name: 'Deadeye',
    subtitle: 'Target Gallery',
    overrideLocomotion: false,
    baseFloorY: -0.5,
    spawnPosition: new THREE.Vector3(CONSOLE_POS.x, 0, 10.8),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Restart Gallery',

    get overrideLocomotion() {
      return world.overrideLocomotion;
    },
    get aimPitch() {
      return world.aimPitch;
    },
    set aimPitch(v) {
      world.aimPitch = v;
    },
    get aimYaw() {
      return world.aimYaw;
    },
    set aimYaw(v) {
      world.aimYaw = v;
    },

    handleTouchAction(action) {
      if (action === 'fire' && world.isMounted && !world.isFinished) triggerShot();
    },

    clearModeInput() {
      world.dragPointer = null;
      heldAimKeys.clear();
    },

    mount(uiRef) {
      world.uiRef = uiRef || world.uiRef;
      world.mounted = true;
      world.disposed = false;
      const epoch = ++world.mountEpoch;

      setAtmosphere({
        background: 0x181028,
        fogColor: 0x181028,
        fogNear: 36,
        fogFar: 95,
        lightPos: [8, 18, 14],
        lightTarget: [0, 1.5, -10],
        shadowExtent: 22,
        shadowFar: 60,
        hemiSky: 0xf5d0fe,
        hemiGround: 0x312e81,
        hemiIntensity: 2.2,
      });
      controls.maxDistance = 6.5;

      buildDeadeyeEnvironment(world, epoch);
      buildGalleryTargets(world, epoch);

      // Register Console Interactable
      const consoleInteractable = {
        position: new THREE.Vector3(CONSOLE_POS.x, 0.8, CONSOLE_POS.z),
        radius: 2.8,
        getLabel: () => (world.isMounted ? null : '[T] Mount Energy Emitter'),
        onInteract: enterTurretMode,
      };
      interactables.push(consoleInteractable);
      world.activeInteractables.push(consoleInteractable);

      if (addScopedListener) {
        addScopedListener(renderer.domElement, 'pointerdown', (e) => {
          if (!world.isMounted || world.isFinished || manager?.isInputSuppressed()) return;
          if (e.button !== 0 || world.dragPointer !== null) return;

          if (document.pointerLockElement === renderer.domElement) {
            triggerShot();
          } else {
            world.dragPointer = e.pointerId;
            world.lastPointerX = e.clientX;
            world.lastPointerY = e.clientY;
            world.dragDistance = 0;
          }
        });

        addScopedListener(window, 'pointermove', (e) => {
          if (!world.isMounted || world.isFinished || manager?.isInputSuppressed()) return;
          if (document.pointerLockElement === renderer.domElement) {
            world.aimYaw = clamp(world.aimYaw - e.movementX * 0.0022, -YAW_LIMIT, YAW_LIMIT);
            world.aimPitch = clamp(world.aimPitch - e.movementY * 0.0022, PITCH_MIN, PITCH_MAX);
          } else if (e.pointerId === world.dragPointer) {
            const dx = e.clientX - world.lastPointerX;
            const dy = e.clientY - world.lastPointerY;
            world.lastPointerX = e.clientX;
            world.lastPointerY = e.clientY;
            world.dragDistance += Math.hypot(dx, dy);
            world.aimYaw = clamp(world.aimYaw - dx * 0.0032, -YAW_LIMIT, YAW_LIMIT);
            world.aimPitch = clamp(world.aimPitch - dy * 0.0032, PITCH_MIN, PITCH_MAX);
          }
        });

        addScopedListener(window, 'pointerup', (e) => {
          if (e.button !== 0 || e.pointerId !== world.dragPointer) return;
          world.dragPointer = null;
          if (e.pointerType !== 'touch' && world.dragDistance < 8 &&
              !manager?.isInputSuppressed() && document.pointerLockElement !== renderer.domElement) {
            triggerShot();
          }
        });

        addScopedListener(window, 'pointercancel', (e) => {
          if (e.pointerId === world.dragPointer) world.dragPointer = null;
        });

        addScopedListener(window, 'keydown', (e) => {
          if (!world.isMounted || world.isFinished || manager?.isInputSuppressed()) return;
          if (e.code === 'Space' || e.code === 'KeyF') {
            e.preventDefault();
            triggerShot();
          } else if (
            e.code === 'ArrowLeft' ||
            e.code === 'ArrowRight' ||
            e.code === 'ArrowUp' ||
            e.code === 'ArrowDown' ||
            e.code === 'KeyA' ||
            e.code === 'KeyD' ||
            e.code === 'KeyW' ||
            e.code === 'KeyS'
          ) {
            heldAimKeys.add(e.code);
          }
        });

        addScopedListener(window, 'keyup', (e) => {
          heldAimKeys.delete(e.code);
        });

        addScopedListener(window, 'blur', () => {
          world.dragPointer = null;
          heldAimKeys.clear();
        });
      }

      updateHud(world, true);
    },

    start() {
      world.uiRef?.showToast('Approach the console to mount the Energy Emitter.', 3.5);
    },

    update(dt, elapsed) {
      if (world.disposed) return;

      // Clamp Rave strictly inside the firing bay
      const raveObj = getRave();
      if (raveObj && !world.isMounted) {
        raveObj.position.x = clamp(raveObj.position.x, -CHAMBER.bayHalfWidth + 0.45, CHAMBER.bayHalfWidth - 0.45);
        raveObj.position.z = clamp(raveObj.position.z, CHAMBER.bayMinZ + 0.55, CHAMBER.maxZ - 0.45);
      }

      if (world.fireCooldown > 0) {
        world.fireCooldown = Math.max(0, world.fireCooldown - dt);
      }

      if (world.hitmarkerTimer > 0) {
        world.hitmarkerTimer -= dt;
        if (world.hitmarkerTimer <= 0) {
          const { hitmarker } = getReticleEls();
          hitmarker?.classList.remove('hit', 'decoy', 'blocked');
        }
      }

      // Keyboard fine-aim support while mounted
      if (world.isMounted && !world.isFinished) {
        const aimSpeed = 1.35 * dt;
        if (heldAimKeys.has('ArrowLeft') || heldAimKeys.has('KeyA')) {
          world.aimYaw = clamp(world.aimYaw + aimSpeed, -YAW_LIMIT, YAW_LIMIT);
        }
        if (heldAimKeys.has('ArrowRight') || heldAimKeys.has('KeyD')) {
          world.aimYaw = clamp(world.aimYaw - aimSpeed, -YAW_LIMIT, YAW_LIMIT);
        }
        if (heldAimKeys.has('ArrowUp') || heldAimKeys.has('KeyW')) {
          world.aimPitch = clamp(world.aimPitch + aimSpeed, PITCH_MIN, PITCH_MAX);
        }
        if (heldAimKeys.has('ArrowDown') || heldAimKeys.has('KeyS')) {
          world.aimPitch = clamp(world.aimPitch - aimSpeed, PITCH_MIN, PITCH_MAX);
        }
      }

      updateGallery(world, dt, elapsed);

      if (world.deltaTimer > 0) {
        world.deltaTimer = Math.max(0, world.deltaTimer - dt);
        if (world.deltaTimer === 0) {
          const { bigScore, scoreDelta, reticleDelta } = getReticleEls();
          bigScore?.classList.remove('pulse-add', 'pulse-sub');
          scoreDelta?.classList.add('hidden');
          reticleDelta?.classList.add('hidden');
        }
      }

      if (world.isMounted && !world.isFinished) {
        if (world.countdownTimer > 0) {
          const prevSec = Math.ceil(world.countdownTimer / 0.8);
          world.countdownTimer = Math.max(0, world.countdownTimer - dt);
          const currSec = Math.ceil(world.countdownTimer / 0.8);
          if (currSec !== prevSec && currSec > 0) {
            playChime('switch');
            const subtexts = {
              3: 'TARGET RANGE CALIBRATING',
              2: 'LOCKING EMITTER RETICLE',
              1: 'PREPARE TO FIRE',
            };
            world.uiRef?.showCountdown?.(`${currSec}`, subtexts[currSec] || '', false);
          }
          if (world.countdownTimer === 0) {
            playChime('powerup');
            world.goFlashTimer = 0.7;
            world.uiRef?.showCountdown?.('GO!', 'TARGET RANGE ACTIVE!', true);
          }
        } else {
          if (world.goFlashTimer > 0) {
            world.goFlashTimer = Math.max(0, world.goFlashTimer - dt);
            if (world.goFlashTimer === 0) {
              world.uiRef?.hideCountdown?.();
            }
          }
          world.timeRemaining = Math.max(0, world.timeRemaining - dt);
          if (world.pendingFinishTimer >= 0) {
            world.pendingFinishTimer -= dt;
            if (world.pendingFinishTimer <= 0) {
              completeRound();
              return;
            }
          } else if (world.timeRemaining <= 0) {
            completeRound();
            return;
          }
        }
      }

      updateHud(world);
    },

    updateCamera(cam) {
      if (!world.isMounted) return false;

      cam.rotation.order = 'YXZ';
      cam.position.set(TURRET_POS.x, TURRET_POS.y + 0.08, TURRET_POS.z + 0.14);
      cam.rotation.set(world.aimPitch, world.aimYaw, 0);

      if (world.turret) {
        world.turret.yawGroup.rotation.y = world.aimYaw;
        world.turret.pitchGroup.rotation.x = world.aimPitch;
      }
      return true;
    },

    reset() {
      manager?.retryMinigame();
    },

    dispose() {
      if (world.disposed) return;
      world.disposed = true;
      world.mounted = false;
      world.mountEpoch += 1;
      world.isMounted = false;
      world.overrideLocomotion = false;
      heldAimKeys.clear();

      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      world.uiRef?.hideCountdown?.();
      const { root, hitmarker, scoreHud, scoreDelta, reticleDelta, bigScore } = getReticleEls();
      root?.classList.add('hidden');
      scoreHud?.classList.add('hidden');
      scoreDelta?.classList.add('hidden');
      reticleDelta?.classList.add('hidden');
      hitmarker?.classList.remove('hit', 'decoy', 'blocked');
      bigScore?.classList.remove('pulse-add', 'pulse-sub', 'won');

      camera.rotation.order = 'XYZ';
      const raveObj = getRave();
      if (raveObj) raveObj.visible = true;
      controls.enabled = true;
      controls.maxDistance = 15.0;

      for (const c of world.activeBoxColliders) {
        const idx = boxColliders.indexOf(c);
        if (idx !== -1) boxColliders.splice(idx, 1);
      }
      world.activeBoxColliders.length = 0;

      for (const item of world.activeInteractables) {
        const idx = interactables.indexOf(item);
        if (idx !== -1) interactables.splice(idx, 1);
      }
      world.activeInteractables.length = 0;

      for (const tr of world.tracers) {
        tr.geo.dispose();
        tr.mat.dispose();
      }
      world.tracers.length = 0;

      for (const r of world.loadedGltfRoots) {
        disposeObjectTree(r);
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

      resetAtmosphere();
    },
  };
}
