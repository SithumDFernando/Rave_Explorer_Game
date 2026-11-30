import {
  heldObject,
  setEquipmentState,
  isSlingshotAiming,
  aimPitchAngle,
  throwPower,
  aimYawOffset,
} from './equipmentState.js';
import { rave } from './rig.js';
import { isDashing, isDodging, isMantling, upVec, moveVec } from './motionState.js';
import { isSpinKicking, isGroundSlamming, isSlamImpacting } from './combatState.js';
import * as THREE from 'three';
import {
  MIN_AIM_PITCH,
  MAX_AIM_PITCH,
  THROW_HEAVY_SPEED,
  THROW_LIGHT_SPEED,
  THROW_HEAVY_MAX_SPEED,
  THROW_LIGHT_MAX_SPEED,
} from './tuning.js';

export function startSlingshotAim() {
  if (!heldObject || !rave || isDashing || isDodging || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting) return false;
  setEquipmentState({ isSlingshotAiming: true, throwPower: 0.55, aimYawOffset: 0 });
  return true;
}

export function updateSlingshotDrag(dx, dy, camera) {
  if (!isSlingshotAiming || !rave || !heldObject) return;
  const pullMag = Math.hypot(dx, dy);
  setEquipmentState({ throwPower: THREE.MathUtils.clamp(0.20 + (pullMag / 180) * 0.80, 0.20, 1.0) });

  if (pullMag > 8) {
    // Screen-space slingshot pullback: pulling down-left shoots forward-right
    const camFwd = new THREE.Vector3();
    camera.getWorldDirection(camFwd);
    camFwd.y = 0;
    if (camFwd.lengthSq() < 1e-5) camFwd.set(0, 0, -1);
    camFwd.normalize();
    const camRight = new THREE.Vector3().crossVectors(camFwd, upVec).normalize();

    const shotHoriz = new THREE.Vector3()
      .addScaledVector(camRight, -dx)
      .addScaledVector(camFwd, dy);
    if (shotHoriz.lengthSq() > 1e-5) {
      shotHoriz.normalize();
      const raveFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rave.quaternion);
      raveFwd.y = 0;
      if (raveFwd.lengthSq() < 1e-5) raveFwd.set(0, 0, 1);
      raveFwd.normalize();
      const raveRight = new THREE.Vector3().crossVectors(raveFwd, upVec).normalize();

      // Signed angle relative to Rave's forward, strictly clamped to [-90 deg, +90 deg] (front 180 FOV)
      const fwdDot = THREE.MathUtils.clamp(shotHoriz.dot(raveFwd), -1, 1);
      const rightDot = shotHoriz.dot(raveRight);
      const rawAngle = Math.atan2(rightDot, fwdDot);
      setEquipmentState({ aimYawOffset: THREE.MathUtils.clamp(rawAngle, -Math.PI * 0.5, Math.PI * 0.5) });
    }
  }
}

export function adjustAimPitch(deltaRad) {
  setEquipmentState({ aimPitchAngle: THREE.MathUtils.clamp(aimPitchAngle + deltaRad, MIN_AIM_PITCH, MAX_AIM_PITCH) });
}

export function cancelSlingshotAim() {
  setEquipmentState({ isSlingshotAiming: false, throwPower: 0.55, aimYawOffset: 0 });
}

export function computeThrowVelocity(isHeavy, power = throwPower, yawOffset = aimYawOffset, pitch = aimPitchAngle) {
  if (!rave) return new THREE.Vector3(0, 4, 8);
  // Strictly forward 180-degree hemisphere relative to Rave's facing (+Z local)
  const clampedYaw = THREE.MathUtils.clamp(yawOffset, -Math.PI * 0.5, Math.PI * 0.5);
  const clampedPitch = THREE.MathUtils.clamp(pitch, MIN_AIM_PITCH, MAX_AIM_PITCH);

  const horizDir = new THREE.Vector3(0, 0, 1).applyQuaternion(rave.quaternion);
  horizDir.y = 0;
  if (horizDir.lengthSq() < 1e-5) horizDir.set(0, 0, 1);
  horizDir.normalize();
  horizDir.applyAxisAngle(upVec, -clampedYaw);

  const cosP = Math.cos(clampedPitch);
  const sinP = Math.sin(clampedPitch);
  const dir = new THREE.Vector3(horizDir.x * cosP, sinP, horizDir.z * cosP).normalize();

  const baseSpeed = isHeavy ? THROW_HEAVY_SPEED : THROW_LIGHT_SPEED;
  const maxSpeed  = isHeavy ? THROW_HEAVY_MAX_SPEED : THROW_LIGHT_MAX_SPEED;
  const speed     = THREE.MathUtils.lerp(baseSpeed, maxSpeed, THREE.MathUtils.clamp(power, 0.15, 1.0));
  const vel = dir.multiplyScalar(speed);
  vel.addScaledVector(moveVec, 0.8);
  return vel;
}
