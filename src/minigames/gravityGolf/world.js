// world.js — Gravity Golf lifecycle, lie-radius guard, stroke tracking, and 3-hole progression

import * as THREE from 'three';
import { boxColliders, cameraColliders, throwableCubes } from '../../worlds/worldState.js';
import { clearHeldObject, heldObject, resetPlayer, setThrowObserver } from '../../player.js';
import { controls, scene, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { disposeObjectTree } from '../resources.js';
import { buildGolfCourseBase, clearHoleLayout, loadHoleLayout } from './course.js';
import {
  HOLES,
  TOTAL_PAR,
  BALL_RADIUS,
  LIE_RADIUS,
  CUP_CAPTURE_RADIUS,
  COURSE_HALF_W,
  COURSE_HALF_D,
  MAX_SETTLE_WAIT,
  GOLF_ACCENT,
  CUP_GREEN,
} from './config.js';

function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const hole = HOLES[world.holeIndex] || HOLES[0];
  const sig = `${world.holeIndex}|${world.holeStrokes}|${world.totalStrokes}|${world.finished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = `${hole.name} (Par ${hole.par}) • Grab [G] & Slingshot [R-Click] into cup!`;
  if (world.finished) {
    const diff = world.totalStrokes - TOTAL_PAR;
    const parText = diff === 0 ? 'Even Par' : diff < 0 ? `${diff} Under Par` : `+${diff} Over Par`;
    objective = `Course Complete! ${world.totalStrokes} Strokes (${parText})`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Hole:',
    carried: `${hole.id} / ${HOLES.length}`,
    coresLabel: 'Strokes:',
    cores: `${world.totalStrokes} (Par ${TOTAL_PAR})`,
    objective,
  });
}

function placeBallAtLie(world) {
  const ball = world.ball;
  if (!ball) return;
  if (world.group && ball.parent !== world.group) {
    if (ball.parent) ball.parent.remove(ball);
    world.group.add(ball);
  }
  ball.position.copy(world.liePos);
  ball.rotation.set(0, 0, 0);
  ball.userData.vel.set(0, 0, 0);
  ball.userData.angVel = 0;
  ball.userData.isHeld = false;
  ball.userData.isActiveShot = false;
  ball.userData.flightTime = 0;
  ball.userData.settleTimer = 0;

  if (world.lieRing) {
    world.lieRing.position.set(world.liePos.x, Math.max(0.02, world.liePos.y - BALL_RADIUS + 0.02), world.liePos.z);
  }
}

function setupHole(world, holeIndex, movePlayer = true) {
  world.holeIndex = holeIndex;
  world.holeStrokes = 0;
  const hole = HOLES[holeIndex];
  loadHoleLayout(world, holeIndex);

  world.liePos.set(hole.tee.x, hole.tee.y + BALL_RADIUS, hole.tee.z);
  clearHeldObject();
  placeBallAtLie(world);

  if (movePlayer) {
    resetPlayer(new THREE.Vector3(hole.playerSpawn.x, hole.playerSpawn.y, hole.playerSpawn.z), Math.PI);
  }
  updateHud(world, true);
}

function onBallThrown(world, obj) {
  if (!world.mounted || world.disposed || world.finished) return;
  if (obj !== world.ball) return;

  world.totalStrokes += 1;
  world.holeStrokes += 1;
  obj.userData.isActiveShot = true;
  obj.userData.flightTime = 0;
  obj.userData.settleTimer = 0;
  updateHud(world, true);
}

export function createGravityGolfWorld(context) {
  const hole0 = HOLES[0];
  const world = {
    context,
    group: null,
    holeGroup: null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    uiRef: null,
    activeColliders: [],
    activeCameraColliders: [],
    holeColliders: [],
    ball: null,
    lieRing: null,
    liePos: new THREE.Vector3(hole0.tee.x, hole0.tee.y + BALL_RADIUS, hole0.tee.z),
    holeIndex: 0,
    holeStrokes: 0,
    totalStrokes: 0,
    holeAdvanceTimer: 0,
    finished: false,
    lastHudSignature: '',
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
  };

  return {
    id: 'gravity-golf',
    name: 'Gravity Golf',
    subtitle: 'Physics Mini-Golf',
    baseFloorY: 0,
    spawnPosition: new THREE.Vector3(hole0.playerSpawn.x, hole0.playerSpawn.y, hole0.playerSpawn.z),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Restart Course',

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      world.disposed = false;
      world.mountEpoch += 1;

      setAtmosphere({
        background: 0x071a12,
        fogColor: 0x071a12,
        fogNear: 24,
        fogFar: 70,
        lightPos: [10, 24, 12],
        lightTarget: [0, 0, 0],
        shadowExtent: 17,
        shadowFar: 62,
        hemiSky: 0xa7f3d0,
        hemiGround: 0x0f2419,
        hemiIntensity: 1.15,
      });
      controls.maxPolarAngle = Math.PI * 0.48;

      world.group = new THREE.Group();
      scene.add(world.group);

      buildGolfCourseBase(world);
      setThrowObserver((obj) => onBallThrown(world, obj));
      setupHole(world, 0, false);
    },

    start() {
      world.totalStrokes = 0;
      world.holeAdvanceTimer = 0;
      world.finished = false;
      world.lastHudSignature = '';
      world.uiRef?.hideCountdown?.();
      setupHole(world, 0, true);
      world.uiRef?.showToast?.('Grab the ball [G] inside the blue Lie Ring & Slingshot [R-Click]!', 3.2);
    },

    reset(ui) {
      world.uiRef = ui || world.uiRef;
      this.start();
    },

    update(dt, _elapsed, raveObj, ui, onVictory) {
      if (!world.mounted || world.disposed) return;
      world.uiRef = ui || world.uiRef;
      if (world.finished) {
        updateHud(world);
        return;
      }

      if (world.holeAdvanceTimer > 0) {
        world.holeAdvanceTimer -= dt;
        if (world.holeAdvanceTimer <= 0) {
          world.holeAdvanceTimer = 0;
          world.uiRef?.hideCountdown?.();
          setupHole(world, world.holeIndex + 1, true);
          playChime('checkpoint');
          world.uiRef?.showToast?.(`${HOLES[world.holeIndex].name} (Par ${HOLES[world.holeIndex].par})`, 2.4);
        }
        return;
      }

      const ball = world.ball;
      const hole = HOLES[world.holeIndex];
      if (!ball || !hole) return;

      // 1. Lie-radius enforcement while carrying ball
      if (raveObj && heldObject === ball) {
        const dx = raveObj.position.x - world.liePos.x;
        const dz = raveObj.position.z - world.liePos.z;
        if (dx * dx + dz * dz > LIE_RADIUS * LIE_RADIUS) {
          clearHeldObject();
          placeBallAtLie(world);
          playChime('denied');
          world.uiRef?.showToast?.('Stay inside the Lie Ring! Throw [R-Click] from your lie.', 2.2);
        }
      }

      // 2. Active shot flight, OOB check, cup capture & settle
      if (ball.userData.isActiveShot) {
        ball.userData.flightTime += dt;

        // Out-of-bounds recovery
        const oob =
          Math.abs(ball.position.x) > COURSE_HALF_W + 0.6 ||
          Math.abs(ball.position.z) > COURSE_HALF_D + 0.6 ||
          ball.position.y < -0.5;
        if (oob) {
          world.totalStrokes += 1;
          world.holeStrokes += 1;
          placeBallAtLie(world);
          playChime('denied');
          world.uiRef?.showToast?.('Out of Bounds! +1 Penalty Stroke — Returned to lie.', 2.4);
          updateHud(world, true);
          return;
        }

        // Cup capture check (must be a released shot, never held)
        const cdx = ball.position.x - hole.cup.x;
        const cdz = ball.position.z - hole.cup.z;
        const cdy = Math.abs(ball.position.y - (hole.cup.y + BALL_RADIUS));
        const speed = ball.userData.vel.length();
        if (cdx * cdx + cdz * cdz <= CUP_CAPTURE_RADIUS * CUP_CAPTURE_RADIUS && cdy <= 0.65 && speed <= 9.5) {
          ball.userData.isActiveShot = false;
          ball.userData.vel.set(0, 0, 0);
          spawnShockwave(new THREE.Vector3(hole.cup.x, hole.cup.y + 0.08, hole.cup.z), CUP_GREEN, 2.8);
          spawnBurst(new THREE.Vector3(hole.cup.x, hole.cup.y + 0.4, hole.cup.z), GOLF_ACCENT, 26, 4.5);

          if (world.holeIndex + 1 < HOLES.length) {
            playChime('deposit');
            playChime('powerup');
            const finishedHole = hole.id;
            const holeStrokes = world.holeStrokes;
            const diff = holeStrokes - hole.par;
            const scoreCall =
              holeStrokes === 1 ? 'HOLE IN ONE!'
                : diff <= -2 ? 'EAGLE!'
                : diff === -1 ? 'BIRDIE!'
                : diff === 0 ? 'PAR!'
                : `+${diff} BOGEY`;
            const nextHole = HOLES[world.holeIndex + 1];
            world.holeAdvanceTimer = 2.0;
            world.uiRef?.showCountdown?.(
              `HOLE ${finishedHole} SUNK!`,
              `${scoreCall} (${holeStrokes} strokes) • Next: ${nextHole.name}`,
              true
            );
            updateHud(world, true);
          } else {
            world.finished = true;
            const golfScore = Math.max(100, 1000 + (TOTAL_PAR - world.totalStrokes) * 150);
            onVictory?.();
            updateHud(world, true);
            world.context?.finish({
              outcome: 'win',
              score: golfScore,
              summary: `${world.totalStrokes} Strokes (Par ${TOTAL_PAR}) • ${golfScore} pts`,
            });
            return;
          }
        } else if (ball.userData.flightTime > 0.35) {
          // Settle detection
          if (speed < 0.28) {
            ball.userData.settleTimer += dt;
          } else {
            ball.userData.settleTimer = 0;
          }

          if (ball.userData.settleTimer >= 0.25 || ball.userData.flightTime >= MAX_SETTLE_WAIT) {
            world.liePos.copy(ball.position);
            placeBallAtLie(world);
            playChime('ui');
            world.uiRef?.showToast?.('Ball settled! Walk to the Lie Ring & Grab [G] for your next shot.', 2.0);
          }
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
      clearHeldObject();
      clearHoleLayout(world);

      for (const c of world.activeColliders) {
        const idx = boxColliders.indexOf(c);
        if (idx !== -1) boxColliders.splice(idx, 1);
      }
      world.activeColliders.length = 0;

      for (const m of world.activeCameraColliders) {
        const idx = cameraColliders.indexOf(m);
        if (idx !== -1) cameraColliders.splice(idx, 1);
      }
      world.activeCameraColliders.length = 0;

      if (world.ball) {
        if (world.ball.parent) world.ball.parent.remove(world.ball);
        disposeObjectTree(world.ball);
        const bIdx = throwableCubes.indexOf(world.ball);
        if (bIdx !== -1) throwableCubes.splice(bIdx, 1);
        world.ball = null;
      }
      world.lieRing = null;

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
      world.uiRef?.hideCountdown?.();
      world.uiRef?.setStats({ carriedLabel: 'Carried:', coresLabel: 'Deposited:' });
    },
  };
}
