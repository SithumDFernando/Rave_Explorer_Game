// world.js — Overdrive mini-game lifecycle, chase camera, input bindings, and HUD

import * as THREE from 'three';
import { scene, renderer, setAtmosphere, resetAtmosphere, controls } from '../../scene.js';
import { getRave, energyShield } from '../../player.js';
import { setMotionState } from '../../player/motionState.js';
import { boxColliders } from '../../worlds/worldState.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { disposeObjectTree } from '../resources.js';
import { buildOverdriveEnvironment } from './environment.js';
import { switchLane, triggerRunnerJump, triggerRunnerRoll, updateRunner } from './runner.js';
import {
  COURSE_LENGTH,
  BASE_SPEED,
  MAX_SHIELDS,
  COUNTDOWN_DURATION,
  ACCENT_GREEN,
} from './config.js';

function updateHud(world, raveObj, force = false) {
  if (!world.uiRef) return;
  const pct = raveObj
    ? Math.min(100, Math.max(0, Math.round((-raveObj.position.z / COURSE_LENGTH) * 100)))
    : 0;
  const shieldsStr = `${'♥'.repeat(world.shields)}${'♡'.repeat(Math.max(0, MAX_SHIELDS - world.shields))}`;
  const timeStr = world.countdownTimer > 0
    ? `GO IN ${Math.ceil(world.countdownTimer / 0.8)}`
    : `${world.runElapsed.toFixed(1)}s`;

  const sig = `${shieldsStr}|${pct}|${world.tokensCollected}|${timeStr}|${world.isFinished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = 'A/D Switch Lanes • Space Jump • X/S Roll';
  if (world.countdownTimer > 0) {
    objective = `Get Ready! Auto-run starts in ${Math.ceil(world.countdownTimer / 0.8)}...`;
  } else if (world.isFinished) {
    objective = `Corridor Cleared in ${world.runElapsed.toFixed(2)}s!`;
  } else {
    objective = `Distance: ${pct}% • Tokens: ${world.tokensCollected} • A/D Lanes • Space Jump • X Roll`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Shields:',
    carried: shieldsStr,
    coresLabel: 'Time:',
    cores: timeStr,
    objective,
  });
}

export function createOverdriveWorld(context) {
  const { finish, ui, addScopedListener } = context || {};

  const world = {
    context,
    uiRef: ui || null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    group: null,
    pursuerGroup: null,
    isRunning: false,
    isFinished: false,
    countdownTimer: COUNTDOWN_DURATION,
    goFlashTimer: 0,
    runElapsed: 0,
    targetLane: 1,
    shields: MAX_SHIELDS,
    invulnTimer: 0,
    boostTimer: 0,
    shakeTimer: 0,
    currentSpeed: BASE_SPEED,
    isGrounded: true,
    jumpsUsed: 0,
    velocityY: 0,
    isRolling: false,
    rollTimer: 0,
    tokensCollected: 0,
    lastHudSignature: '',
    obstacles: [],
    gaps: [],
    lastGap: null,
    boostPads: [],
    tokens: [],
    activeBoxColliders: [],
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
    loadedGltfRoots: [],
    triggerWin: null,
    triggerLoss: null,
  };

  const camDesiredPos = new THREE.Vector3();
  const camLookTarget = new THREE.Vector3();
  let swipeStart = null;

  function handleAction(action) {
    if (!world.isRunning || world.isFinished || world.context?.manager?.isInputSuppressed()) return;
    if (action === 'left') switchLane(world, -1);
    if (action === 'right') switchLane(world, 1);
    if (action === 'jump') triggerRunnerJump(world, getRave());
    if (action === 'roll') triggerRunnerRoll(world);
  }

  return {
    id: 'overdrive',
    name: 'Overdrive',
    subtitle: '3-Lane Runner',
    overrideLocomotion: true,
    baseFloorY: -12,
    spawnPosition: new THREE.Vector3(0, 0, 0),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Restart Run',
    handleTouchAction: handleAction,
    clearModeInput() {
      swipeStart = null;
    },

    mount(uiRef) {
      world.uiRef = uiRef || world.uiRef;
      world.mounted = true;
      world.disposed = false;
      const epoch = ++world.mountEpoch;

      controls.enabled = false;

      setAtmosphere({
        background: 0x091610,
        fogColor: 0x091610,
        fogNear: 28,
        fogFar: 98,
        lightPos: [10, 26, 12],
        lightTarget: [0, 0, -24],
        shadowExtent: 24,
        shadowFar: 75,
        hemiSky: 0x86efac,
        hemiGround: 0x1e293b,
        hemiIntensity: 1.5,
      });

      world.triggerWin = () => {
        if (world.isFinished) return;
        world.isFinished = true;
        world.isRunning = false;
        world.uiRef?.hideCountdown?.();
        if (energyShield) energyShield.visible = false;
        setMotionState({ isDodging: false, dodgeTimer: 0 });
        playChime('victory');
        const r = getRave();
        if (r) {
          spawnShockwave(r.position.clone(), ACCENT_GREEN, 4.0);
          spawnBurst(r.position.clone().add(new THREE.Vector3(0, 1.0, 0)), ACCENT_GREEN, 28, 5.2);
        }
        updateHud(world, r, true);
        finish?.({
          outcome: 'win',
          elapsedSeconds: world.runElapsed,
          score: world.tokensCollected,
          summary: `Finished in ${world.runElapsed.toFixed(2)}s • ${world.tokensCollected} tokens • ${world.shields}/${MAX_SHIELDS} shields`,
        });
      };

      world.triggerLoss = (reason) => {
        if (world.isFinished) return;
        world.isFinished = true;
        world.isRunning = false;
        world.uiRef?.hideCountdown?.();
        if (energyShield) energyShield.visible = false;
        setMotionState({ isDodging: false, dodgeTimer: 0 });
        updateHud(world, getRave(), true);
        finish?.({
          outcome: 'loss',
          elapsedSeconds: world.runElapsed,
          score: world.tokensCollected,
          summary: reason || 'Shields depleted!',
        });
      };

      buildOverdriveEnvironment(world, epoch);

      if (addScopedListener) {
        addScopedListener(window, 'keydown', (e) => {
          if (world.context?.manager?.isInputSuppressed?.()) return;
          if (!world.isRunning || world.isFinished) return;

          if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
            e.preventDefault();
            if (!e.repeat) handleAction('left');
          } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
            e.preventDefault();
            if (!e.repeat) handleAction('right');
          } else if (e.code === 'Space') {
            e.preventDefault();
            if (!e.repeat) handleAction('jump');
          } else if (
            e.code === 'KeyX' ||
            e.code === 'KeyS' ||
            e.code === 'ArrowDown' ||
            e.code === 'AltLeft' ||
            e.code === 'AltRight'
          ) {
            e.preventDefault();
            if (!e.repeat) handleAction('roll');
          }
        });

        // Mobile / touch swipe parity
        addScopedListener(renderer.domElement, 'pointerdown', (e) => {
          if (e.pointerType === 'mouse' || swipeStart || world.context?.manager?.isInputSuppressed()) return;
          swipeStart = { id: e.pointerId, x: e.clientX, y: e.clientY };
        });
        addScopedListener(window, 'pointerup', (e) => {
          if (!swipeStart || e.pointerId !== swipeStart.id) return;
          const dx = e.clientX - swipeStart.x;
          const dy = e.clientY - swipeStart.y;
          swipeStart = null;
          if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
          handleAction(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy < 0 ? 'jump' : 'roll'));
        });
        addScopedListener(window, 'pointercancel', (e) => {
          if (e.pointerId === swipeStart?.id) swipeStart = null;
        });
      }

      updateHud(world, getRave(), true);
    },

    start() {
      world.isRunning = true;
      world.isFinished = false;
      world.countdownTimer = COUNTDOWN_DURATION;
      world.goFlashTimer = 0;
      world.runElapsed = 0;
      world.targetLane = 1;
      world.shields = MAX_SHIELDS;
      world.invulnTimer = 0;
      world.boostTimer = 0;
      world.shakeTimer = 0;
      world.currentSpeed = BASE_SPEED;
      world.isGrounded = true;
      world.jumpsUsed = 0;
      world.velocityY = 0;
      world.isRolling = false;
      world.rollTimer = 0;
      world.tokensCollected = 0;
      world.lastGap = null;
      world.lastHudSignature = '';
      for (const obs of world.obstacles) obs.hit = false;
      for (const pad of world.boostPads) pad.triggered = false;
      for (const tok of world.tokens) {
        tok.collected = false;
        tok.mesh.visible = true;
      }
      const initSec = Math.ceil(COUNTDOWN_DURATION / 0.8);
      playChime('switch');
      world.uiRef?.showCountdown?.(`${initSec}`, 'GET READY', false);
      updateHud(world, getRave(), true);
    },

    update(dt, elapsed, raveObj) {
      updateRunner(world, dt, elapsed, raveObj);
      updateHud(world, raveObj);
    },

    updateCamera(camera, _controls, raveObj, dt) {
      if (!raveObj) return false;
      const shakeMag = world.shakeTimer > 0 ? 0.22 * (world.shakeTimer / 0.32) : 0;
      const sx = shakeMag ? (Math.random() - 0.5) * shakeMag : 0;
      const sy = shakeMag ? (Math.random() - 0.5) * shakeMag : 0;

      camDesiredPos.set(
        raveObj.position.x * 0.45 + sx,
        3.15 + raveObj.position.y * 0.35 + sy,
        raveObj.position.z + 5.6
      );
      camLookTarget.set(
        raveObj.position.x * 0.35,
        1.15 + raveObj.position.y * 0.3,
        raveObj.position.z - 7.5
      );

      const alpha = Math.min(1, dt * 12);
      camera.position.lerp(camDesiredPos, alpha);
      camera.lookAt(camLookTarget);
      return true;
    },

    finish(result) {
      finish?.(result);
    },

    dispose() {
      world.mounted = false;
      world.disposed = true;
      world.isRunning = false;
      world.mountEpoch += 1;
      world.uiRef?.hideCountdown?.();

      if (energyShield) energyShield.visible = false;
      setMotionState({ isDodging: false, dodgeTimer: 0 });

      for (const c of world.activeBoxColliders) {
        const idx = boxColliders.indexOf(c);
        if (idx !== -1) boxColliders.splice(idx, 1);
      }
      world.activeBoxColliders.length = 0;
      world.obstacles.length = 0;
      world.gaps.length = 0;
      world.boostPads.length = 0;
      world.tokens.length = 0;

      if (world.group) {
        disposeObjectTree(world.group);
        scene.remove(world.group);
        world.group = null;
      }
      for (const root of world.loadedGltfRoots) {
        disposeObjectTree(root);
      }
      world.loadedGltfRoots.length = 0;

      for (const geo of world.disposableGeos) geo.dispose();
      for (const mat of world.disposableMats) mat.dispose();
      for (const tex of world.disposableTexs) tex.dispose();
      world.disposableGeos.length = 0;
      world.disposableMats.length = 0;
      world.disposableTexs.length = 0;

      resetAtmosphere();
    },
  };
}
