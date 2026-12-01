// world.js — Gravity Ball lifecycle, downward hoop-crossing detection, and shot tracking

import * as THREE from 'three';
import { throwableCubes } from '../../worlds/worldState.js';
import { clearHeldObject, setThrowObserver } from '../../player.js';
import { controls, scene, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { disposeObjectTree } from '../resources.js';
import { buildGravityBallCourt, spawnEnergyBall } from './court.js';
import { TOTAL_SHOTS, WIN_SCORE_THRESHOLD, BALL_SPAWN, BALL_RADIUS } from './config.js';

function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const sig = `${world.shotsRemaining}|${world.score}|${world.basketsMade}|${world.finished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = `Grab [G] & Slingshot [R-Click] into hoops! Goal: ${WIN_SCORE_THRESHOLD}+ pts`;
  if (world.finished) {
    objective = `Final Score: ${world.score} pts • Baskets: ${world.basketsMade}/${TOTAL_SHOTS}`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Shots:',
    carried: `${world.shotsRemaining} / ${TOTAL_SHOTS}`,
    coresLabel: 'Score:',
    cores: `${world.score}`,
    objective,
  });
}

function resetBallToDispenser(world) {
  const ball = world.ball;
  if (!ball) return;
  if (world.group && ball.parent !== world.group) {
    if (ball.parent) ball.parent.remove(ball);
    world.group.add(ball);
  }
  ball.position.set(BALL_SPAWN[0], BALL_SPAWN[1], BALL_SPAWN[2]);
  ball.rotation.set(0, 0, 0);
  ball.userData.vel.set(0, 0, 0);
  ball.userData.angVel = 0;
  ball.userData.isHeld = false;
  ball.userData.isActiveShot = false;
  ball.userData.scoredHoop = false;
  ball.userData.flightTime = 0;
  ball.userData.prevY = BALL_SPAWN[1];
  ball.userData.locked = world.shotsRemaining <= 0;
  spawnBurst(ball.position.clone(), 0x22d3ee, 12, 2.8);
}

function onBallThrown(world, obj) {
  if (!world.mounted || world.disposed || world.finished) return;
  if (obj !== world.ball) return;
  if (world.shotsRemaining <= 0) return;

  world.shotsRemaining -= 1;
  obj.userData.isActiveShot = true;
  obj.userData.scoredHoop = false;
  obj.userData.flightTime = 0;
  obj.userData.prevY = obj.position.y;
  updateHud(world, true);
}

export function createGravityBallWorld(context) {
  const world = {
    context,
    group: null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    uiRef: null,
    hoops: [],
    ball: null,
    shotsRemaining: TOTAL_SHOTS,
    score: 0,
    basketsMade: 0,
    finished: false,
    lastHudSignature: '',
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
  };

  return {
    id: 'gravity-ball',
    name: 'Gravity Ball',
    subtitle: 'Trick-Shot Hoops',
    baseFloorY: 0,
    spawnPosition: new THREE.Vector3(0, 0, 7.8),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Reset Round',

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      world.disposed = false;
      world.mountEpoch += 1;

      setAtmosphere({
        background: 0x1e3a5f,
        fogColor: 0x1e3a5f,
        fogNear: 36,
        fogFar: 110,
        lightPos: [12, 24, 14],
        lightTarget: [0, 2, -2],
        shadowExtent: 18,
        shadowFar: 60,
        hemiSky: 0xf0f9ff,
        hemiGround: 0x334155,
        hemiIntensity: 1.9,
      });
      controls.maxPolarAngle = Math.PI * 0.56;

      world.group = new THREE.Group();
      scene.add(world.group);

      buildGravityBallCourt(world);
      spawnEnergyBall(world);
      setThrowObserver(onBallThrown.bind(null, world));
      updateHud(world, true);
    },

    start() {
      clearHeldObject();
      world.shotsRemaining = TOTAL_SHOTS;
      world.score = 0;
      world.basketsMade = 0;
      world.finished = false;
      world.lastHudSignature = '';

      resetBallToDispenser(world);
      updateHud(world, true);
      world.uiRef?.showToast?.('Grab [G] & Slingshot [R-Click] into the neon hoops!', 3.2);
    },

    reset(ui) {
      world.uiRef = ui || world.uiRef;
      this.start();
    },

    update(dt, _elapsed, _raveObj, ui, onVictory) {
      if (!world.mounted || world.disposed) return;
      world.uiRef = ui || world.uiRef;
      if (world.finished) {
        updateHud(world);
        return;
      }

      const ball = world.ball;
      if (ball && !ball.userData.isHeld && ball.userData.isActiveShot) {
        ball.userData.flightTime += dt;
        const currX = ball.position.x;
        const currY = ball.position.y;
        const currZ = ball.position.z;
        const prevY = ball.userData.prevY ?? currY;

            // Check downward hoop-plane crossings
        if (!ball.userData.scoredHoop) {
          for (const hoop of world.hoops) {
            const distXZ = Math.hypot(currX - hoop.x, currZ - hoop.z);
            if (prevY > hoop.y && currY <= hoop.y && distXZ <= hoop.apertureRadius) {
              ball.userData.scoredHoop = true;
              world.score += hoop.points;
              world.basketsMade += 1;
              playChime(hoop.points >= 300 ? 'victory' : 'deposit');
              spawnShockwave(new THREE.Vector3(hoop.x, hoop.y, hoop.z), hoop.colorInt, 2.2);
              spawnBurst(new THREE.Vector3(hoop.x, hoop.y, hoop.z), hoop.colorInt, 24, 4.2);
              world.uiRef?.showToast?.(`SWISH! +${hoop.points} pts (${hoop.label})`, 2.0);
              updateHud(world, true);

              if (world.score >= WIN_SCORE_THRESHOLD) {
                world.finished = true;
                onVictory?.();
                updateHud(world, true);
                world.context?.finish({
                  outcome: 'win',
                  score: world.score,
                  summary: `Baskets: ${world.basketsMade} • Shots left: ${world.shotsRemaining}`,
                });
                return;
              }
              break;
            }
          }
        }

        ball.userData.prevY = currY;

        // Check if shot settled on the floor or timed out
        const speed = ball.userData.vel.length();
        const onFloor = currY <= BALL_RADIUS + 0.08 && speed < 0.55;
        const timedOut = ball.userData.flightTime >= 4.2;

        if ((ball.userData.flightTime > 0.5 && onFloor) || timedOut) {
          if (world.shotsRemaining > 0) {
            resetBallToDispenser(world);
          } else {
            world.finished = true;
            const won = world.score >= WIN_SCORE_THRESHOLD;
            if (won) onVictory?.();
            updateHud(world, true);
            world.context?.finish({
              outcome: won ? 'win' : 'lose',
              score: world.score,
              summary: `Baskets: ${world.basketsMade}/${TOTAL_SHOTS} • Target: ${WIN_SCORE_THRESHOLD}+ pts`,
            });
            return;
          }
        }
      } else if (ball) {
        ball.userData.prevY = ball.position.y;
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
      if (world.ball) {
        if (world.ball.parent) world.ball.parent.remove(world.ball);
        disposeObjectTree(world.ball);
        const idx = throwableCubes.indexOf(world.ball);
        if (idx !== -1) throwableCubes.splice(idx, 1);
        world.ball = null;
      }
      world.hoops.length = 0;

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
