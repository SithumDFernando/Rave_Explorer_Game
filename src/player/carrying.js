import {
  heldObject,
  setEquipmentState,
  throwPower,
  aimYawOffset,
  aimPitchAngle,
  isSlingshotAiming,
} from './equipmentState.js';
import { DEFAULT_AIM_PITCH } from './tuning.js';
import {
  trajectoryLine,
  slingshotLine,
  aimReticle,
  trajectoryBeads,
  rave,
  chestSocket,
  handRSocket,
} from './rig.js';
import * as THREE from 'three';
import { scene } from '../scene.js';
import { computeThrowVelocity } from './slingshot.js';
import { playChime, ensureAudio } from '../audio.js';
import { spawnBurst } from '../effects.js';
import { isDashing, isDodging, isMantling } from './motionState.js';
import { isSpinKicking, isGroundSlamming, isSlamImpacting, setCombatState } from './combatState.js';
import { throwableCubes, physicsCrates } from '../worlds/worldState.js';
import { setAnimationState } from './animationState.js';
import { setGuard } from './combat.js';

let throwObserver = null;

export function setThrowObserver(fn) {
  throwObserver = typeof fn === 'function' ? fn : null;
}

function resetAimVisuals({ resetPitch = true } = {}) {
  setEquipmentState({
    isSlingshotAiming: false,
    throwPower: 0.55,
    aimYawOffset: 0,
    ...(resetPitch ? { aimPitchAngle: DEFAULT_AIM_PITCH } : {}),
  });
  if (trajectoryLine) trajectoryLine.visible = false;
  if (slingshotLine) slingshotLine.visible = false;
  if (aimReticle) aimReticle.visible = false;
  for (const b of trajectoryBeads) b.visible = false;
}

export function clearHeldObject() {
  if (heldObject) {
    heldObject.userData.isHeld = false;
    if (heldObject.parent) heldObject.parent.remove(heldObject);
    setEquipmentState({ heldObject: null });
  }
  resetAimVisuals();
}

export function detachHeldObject() {
  const obj = heldObject;
  if (!obj) return null;
  setEquipmentState({ heldObject: null });
  obj.userData.isHeld = false;
  resetAimVisuals();
  return obj;
}

function throwHeldObject(power = throwPower, yawOffset = aimYawOffset, pitch = aimPitchAngle) {
  if (!heldObject) return;
  const thrown = heldObject;
  const worldPos = new THREE.Vector3();
  thrown.getWorldPosition(worldPos);
  if (thrown.parent) thrown.parent.remove(thrown);
  scene.add(thrown);
  thrown.position.copy(worldPos);
  thrown.rotation.set(0, rave.rotation.y, 0);
  thrown.userData.isHeld = false;
  thrown.userData.throwCooldown = 0.5; // Immunity from thrower body collision while clearing launch radius
  thrown.userData.vel.copy(computeThrowVelocity(thrown.userData.isHeavy, power, yawOffset, pitch));
  thrown.userData.angVel = (Math.random() - 0.5) * (5.0 + power * 6.0);
  playChime(thrown.userData.isHeavy ? 'throwHeavy' : 'throwLight');
  spawnBurst(worldPos, power > 0.65 ? 0xfbbf24 : (thrown.userData.isHeavy ? 0x22d3ee : 0xfbbf24), 12 + Math.round(power * 10), 3.0 + power * 2.0);
  setEquipmentState({ heldObject: null });
  resetAimVisuals({ resetPitch: false });
  if (throwObserver) {
    throwObserver(thrown, { power, yawOffset, pitch });
  }
}

export function releaseSlingshotThrow() {
  if (!isSlingshotAiming) return;
  const p = throwPower;
  const y = aimYawOffset;
  const pitch = aimPitchAngle;
  setEquipmentState({ isSlingshotAiming: false });
  throwHeldObject(p, y, pitch);
}

export function triggerInteractOrThrow() {
  if (!rave || isDashing || isDodging || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting) return;
  ensureAudio();

  if (heldObject) {
    throwHeldObject(throwPower, aimYawOffset, aimPitchAngle);
    return;
  }

  // Find nearest pickable object (prefer light mini-cubes, then heavy physics crates)
  let best = null;
  let bestDist = Infinity;
  const raveCenter = rave.position;

  for (const cube of throwableCubes) {
    if (cube.userData.isHeld || cube.userData.locked) continue;
    const d = Math.hypot(cube.position.x - raveCenter.x, cube.position.z - raveCenter.z);
    if (d < 1.5 && Math.abs(cube.position.y - raveCenter.y) < 1.4 && d < bestDist) {
      best = cube;
      bestDist = d;
    }
  }
  if (!best) {
    for (const crate of physicsCrates) {
      if (crate.userData.isHeld || crate.userData.locked) continue;
      const d = Math.hypot(crate.position.x - raveCenter.x, crate.position.z - raveCenter.z);
      if (d < 1.65 && Math.abs(crate.position.y - raveCenter.y) < 1.5 && d < bestDist) {
        best = crate;
        bestDist = d;
      }
    }
  }

  if (!best) return;

  setAnimationState({ isWaving: false, isCelebrating: false });
  setCombatState({ isPunching: false, comboStep: 0, comboBuffered: false });
  setGuard(false);

  best.userData.isHeld = true;
  best.userData.vel.set(0, 0, 0);
  best.userData.angVel = 0;
  if (best.parent) best.parent.remove(best);

  const socket = best.userData.isHeavy ? chestSocket : handRSocket;
  if (socket) {
    socket.add(best);
    best.position.set(0, 0, 0);
    best.rotation.set(0, 0, 0);
  } else {
    rave.add(best);
    best.position.set(0, 0.72, 0.48);
  }
  setEquipmentState({ heldObject: best });
  playChime('pickupObj');
}
