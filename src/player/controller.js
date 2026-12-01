import * as THREE from 'three';
import { rave, energyShield } from './rig.js';
import { animStateLabel, setAnimationState, isWaving, isCelebrating, isLanding } from './animationState.js';
import { heldObject, isSlingshotAiming, throwPower } from './equipmentState.js';
import {
  isGrounded,
  moveVec,
  dashDir,
  dodgeDir,
  upVec,
  setMotionState,
  dashCooldown,
  dodgeCooldown,
  isMantling,
  mantleTimer,
  mantleStart,
  mantleEnd,
  isDodging,
  dodgeTimer,
  isDashing,
  dashTimer,
  velocityY,
} from './motionState.js';
import { clearHeldObject } from './carrying.js';
import {
  setCombatState,
  comboWindowTimer,
  isPunching,
  isSpinKicking,
  isGroundSlamming,
  isSlamImpacting,
  isGuarding,
} from './combatState.js';
import {
  stopUpperAction,
  fadeTo,
  updateMixer,
  updateUpperBody,
  updateProceduralPose,
  activeName,
} from './animation.js';
import { updateTrajectoryArc } from './trajectory.js';
import { MANTLE_DURATION, DODGE_SPEED, DASH_SPEED } from './tuning.js';
import { spawnBurst, spawnShockwave } from '../effects.js';
import { resolveHorizontalCollisions, getSupportHeight } from '../physics/collisions.js';
import { MAX_STEP_HEIGHT, GRAVITY, PLAYER_HEIGHT } from '../physics/constants.js';
import { boxColliders } from '../worlds/worldState.js';
import { playChime, playFootstep } from '../audio.js';
import { applyCombatImpulse, emitCombatEvent } from './combat.js';

export let cameraShakeTimer = 0;
export let cameraShakeIntensity = 0;
const camForward = new THREE.Vector3();
const camRight   = new THREE.Vector3();
const targetQuat = new THREE.Quaternion();
const supportContact = { surface: 'metal' };
let strideDistance = 0;

export function getRave()            { return rave; }

export function getAnimStateLabel()  { return animStateLabel; }

export function isHoldingObject()    { return Boolean(heldObject); }

export function isAimingSlingshot()  { return isSlingshotAiming; }

export function getThrowPower()      { return throwPower; }

export function isPlayerGrounded()   { return isGrounded; }

export function getCameraShakeOffset(out = new THREE.Vector3()) {
  if (cameraShakeTimer <= 0) return out.set(0, 0, 0);
  const mag = cameraShakeIntensity * (cameraShakeTimer / 0.30);
  return out.set(
    (Math.random() - 0.5) * mag,
    (Math.random() - 0.5) * mag,
    (Math.random() - 0.5) * mag
  );
}

export function resetPlayer(spawnPosition, spawnYaw = 0) {
  strideDistance = 0;
  clearHeldObject();
  moveVec.set(0, 0, 0);
  dashDir.set(0, 0, 1);
  dodgeDir.set(0, 0, 1);
  if (!rave) return;
  rave.position.copy(spawnPosition);
  rave.quaternion.setFromAxisAngle(upVec, spawnYaw);
  setMotionState({
    isGrounded: true,
    jumpsUsed: 0,
    velocityY: 0,
    isDashing: false,
    dashTimer: 0,
    dashCooldown: 0,
    isDodging: false,
    dodgeTimer: 0,
    dodgeCooldown: 0,
    isMantling: false,
    mantleTimer: 0,
  });
  setAnimationState({ isWaving: false, isCelebrating: false, isLanding: false });
  setCombatState({
    isPunching: false,
    isSpinKicking: false,
    isGroundSlamming: false,
    isSlamImpacting: false,
    isGuarding: false,
    comboStep: 0,
    comboWindowTimer: 0,
    comboBuffered: false,
  });
  cameraShakeTimer = 0;
  cameraShakeIntensity = 0;
  if (energyShield) energyShield.visible = false;
  setAnimationState({ upperBlend: 0 });
  stopUpperAction();
  fadeTo('Idle', 0.15, 1.0);
}

export function updatePlayer(dt, elapsed, input, camera, worldInstance) {
  updateMixer(dt);
  if (isSlamImpacting && activeName !== 'Ground_Slam_Impact') {
    setCombatState({ isSlamImpacting: false });
  }
  updateUpperBody(dt);
  updateProceduralPose(dt);
  updateTrajectoryArc(elapsed);

  // Combo window decay
  if (comboWindowTimer > 0) {
    setCombatState({ comboWindowTimer: Math.max(0, comboWindowTimer - dt) });
    if (comboWindowTimer === 0 && !isPunching) {
      setCombatState({ comboStep: 0 });
    }
  }

  // Energy shield pulse
  if (energyShield && energyShield.visible) {
    const pulse = 0.96 + Math.sin(elapsed * 10.0) * 0.04;
    energyShield.scale.setScalar(pulse);
  }

  // Camera shake timer decay
  if (cameraShakeTimer > 0) {
    cameraShakeTimer = Math.max(0, cameraShakeTimer - dt);
  }

  if (!rave) return;

  if (worldInstance && worldInstance.overrideLocomotion) {
    return;
  }

  if (dashCooldown > 0) setMotionState({ dashCooldown: Math.max(0, dashCooldown - dt) });
  if (dodgeCooldown > 0) setMotionState({ dodgeCooldown: Math.max(0, dodgeCooldown - dt) });

  const forward   = input?.forward || 0;
  const strafe    = input?.strafe || 0;
  const moving    = forward !== 0 || strafe !== 0;
  const sprinting = Boolean(input?.sprinting);
  const previousX = rave.position.x;
  const previousZ = rave.position.z;
  const wasGrounded = isGrounded;
  let takingStep = false;

  if (moving) {
    camera.getWorldDirection(camForward);
    camForward.y = 0;
    camForward.normalize();
    camRight.crossVectors(camForward, upVec).normalize();

    moveVec.set(0, 0, 0)
      .addScaledVector(camForward, forward)
      .addScaledVector(camRight, strafe)
      .normalize();
  } else {
    moveVec.set(0, 0, 0);
  }

  if (isMantling) {
    setMotionState({ mantleTimer: mantleTimer + dt });
    const t = Math.min(1, mantleTimer / MANTLE_DURATION);
    rave.position.lerpVectors(mantleStart, mantleEnd, t);
    rave.position.y += Math.sin(t * Math.PI) * 0.22;
    if (t >= 1) {
      rave.position.copy(mantleEnd);
      setMotionState({ isMantling: false, isGrounded: true, jumpsUsed: 0, velocityY: 0 });
    }
  } else if (isDodging) {
    setMotionState({ dodgeTimer: dodgeTimer - dt });
    rave.position.addScaledVector(dodgeDir, DODGE_SPEED * dt);
    if (dodgeTimer <= 0) {
      setMotionState({ isDodging: false });
      spawnBurst(rave.position.clone().add(new THREE.Vector3(0, 0.15, 0)), 0x94a3b8, 10, 2.5);
    }
  } else if (isDashing) {
    setMotionState({ dashTimer: dashTimer - dt });
    rave.position.addScaledVector(dashDir, DASH_SPEED * dt);
    if (dashTimer <= 0) {
      setMotionState({ isDashing: false });
    }
  } else if (moving && !isSpinKicking && !isGroundSlamming && !isSlamImpacting) {
    if (isWaving)      setAnimationState({ isWaving: false });
    if (isCelebrating) setAnimationState({ isCelebrating: false });
    if (isLanding)     setAnimationState({ isLanding: false });

    let baseSpeed = isGuarding ? 1.6 : sprinting ? 4.6 : 2.5;
    if (heldObject && heldObject.userData.isHeavy) baseSpeed *= 0.72;
    const speed = isGrounded ? baseSpeed : baseSpeed * 0.85;
    rave.position.addScaledVector(moveVec, speed * dt * Math.min(1, Math.hypot(forward, strafe)));
    takingStep = true;

    const angle = Math.atan2(moveVec.x, moveVec.z);
    targetQuat.setFromAxisAngle(upVec, angle);
    rave.quaternion.slerp(targetQuat, Math.min(1, dt * 10));
  }

  if (!isMantling) {
    resolveHorizontalCollisions(rave.position);
  }

  const supportY = getSupportHeight(rave.position.x, rave.position.z, rave.position.y, worldInstance, supportContact);

  if (isMantling) {
    // Position is driven by mantle interpolation
  } else if (isGrounded) {
    if (supportY >= rave.position.y - MAX_STEP_HEIGHT) {
      rave.position.y = supportY;
    } else {
      setMotionState({ isGrounded: false, velocityY: 0 });
    }
  } else {
    setMotionState({ velocityY: velocityY + GRAVITY * dt });
    rave.position.y += velocityY * dt;

    // Ceiling bonk
    if (velocityY > 0) {
      for (const box of boxColliders) {
        if (
          rave.position.x >= box.minX - 0.2 &&
          rave.position.x <= box.maxX + 0.2 &&
          rave.position.z >= box.minZ - 0.2 &&
          rave.position.z <= box.maxZ + 0.2 &&
          rave.position.y + PLAYER_HEIGHT > box.minY &&
          rave.position.y < box.minY
        ) {
          rave.position.y = box.minY - PLAYER_HEIGHT;
          setMotionState({ velocityY: 0 });
        }
      }
    }

    if (velocityY <= 0 && rave.position.y <= supportY) {
      rave.position.y = supportY;
      setMotionState({ velocityY: 0, isGrounded: true, jumpsUsed: 0 });
      if (isGroundSlamming) {
        setCombatState({ isGroundSlamming: false, isSlamImpacting: true });
        cameraShakeTimer = 0.30;
        cameraShakeIntensity = 0.22;
        fadeTo('Ground_Slam_Impact', 0.05, 1.15);
        playChime('slam');
        spawnShockwave(rave.position, 0x22d3ee, 3.6);
        spawnBurst(rave.position.clone().add(new THREE.Vector3(0, 0.2, 0)), 0xffc400, 26, 5.5);
        applyCombatImpulse(3.2, 11.5, true);
        emitCombatEvent({
          kind: 'groundSlam',
          comboStep: 0,
          range: 3.4,
          damage: 3,
          force: 11.5,
          radial: true,
          windowDuration: 0.01,
        });
      } else if (!isDashing && !moving) {
        setAnimationState({ isLanding: true });
        fadeTo('Jump_Land', 0.08, 1.0);
      }
    }
  }

  // World boundary
  if (worldInstance && worldInstance.clampPosition) {
    worldInstance.clampPosition(rave.position);
  }

  if (takingStep && wasGrounded && isGrounded) {
    const distance = Math.hypot(rave.position.x - previousX, rave.position.z - previousZ);
    const stride = sprinting && !isGuarding ? 1.35 : 1.1;
    strideDistance += distance;
    if (strideDistance >= stride) {
      strideDistance %= stride;
      playFootstep(supportContact.surface, sprinting && !isGuarding ? 1 : 0.72);
    }
  } else {
    strideDistance = 0;
  }

  // Animation state selection
  if (isMantling) {
    setAnimationState({ animStateLabel: 'Mantle' });
  } else if (isDodging) {
    setAnimationState({ animStateLabel: 'Dodge_Roll' });
  } else if (!isDashing && !isSpinKicking && !isGroundSlamming && !isSlamImpacting) {
    if (!isGrounded) {
      if (activeName !== 'Jump_Start' && activeName !== 'Frontflip') {
        fadeTo('Jump_Air', 0.14, 1.0);
      }
    } else if (moving) {
      fadeTo(sprinting && !isGuarding ? 'Run' : 'Walk', 0.15, 1.0);
    } else if (!isWaving && !isCelebrating && !isLanding) {
      fadeTo('Idle', 0.22, 1.0);
    }
  }
}
