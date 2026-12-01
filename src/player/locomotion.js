import { rave, actions } from './rig.js';
import {
  isDashing,
  isDodging,
  isMantling,
  moveVec,
  setMotionState,
  mantleStart,
  mantleEnd,
  upVec,
  isGrounded,
  dodgeCooldown,
  dodgeDir,
  jumpsUsed,
  dashCooldown,
  dashDir,
} from './motionState.js';
import { isSpinKicking, isGroundSlamming, isSlamImpacting, setCombatState } from './combatState.js';
import { PLAYER_RADIUS } from '../physics/constants.js';
import { boxColliders } from '../worlds/worldState.js';
import { fadeTo, stopUpperAction } from './animation.js';
import { playChime, playThruster, ensureAudio } from '../audio.js';
import { spawnBurst } from '../effects.js';
import * as THREE from 'three';
import { heldObject } from './equipmentState.js';
import { setAnimationState } from './animationState.js';
import { setGuard } from './combat.js';
import {
  DODGE_DURATION,
  DODGE_COOLDOWN,
  JUMP_VELOCITY,
  MAX_JUMPS,
  DOUBLE_JUMP_VELOCITY,
  DASH_DURATION,
  DASH_COOLDOWN,
} from './tuning.js';

export function tryMantle() {
  if (!rave || isDashing || isDodging || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting) return false;
  if (moveVec.lengthSq() < 0.01) return false;
  const pos = rave.position;
  const probeX = pos.x + moveVec.x * (PLAYER_RADIUS + 0.35);
  const probeZ = pos.z + moveVec.z * (PLAYER_RADIUS + 0.35);

  for (const box of boxColliders) {
    if (
      probeX >= box.minX - 0.12 &&
      probeX <= box.maxX + 0.12 &&
      probeZ >= box.minZ - 0.12 &&
      probeZ <= box.maxZ + 0.12
    ) {
      const ledgeH = box.maxY - pos.y;
      if (ledgeH > 0.38 && ledgeH <= 1.18) {
        setMotionState({ isMantling: true, mantleTimer: 0, isGrounded: false, velocityY: 0 });
        mantleStart.copy(pos);
        mantleEnd.set(pos.x + moveVec.x * 0.62, box.maxY, pos.z + moveVec.z * 0.62);
        const angle = Math.atan2(moveVec.x, moveVec.z);
        rave.quaternion.setFromAxisAngle(upVec, angle);
        fadeTo('Jump_Start', 0.06, 1.4);
        playChime('mantle');
        spawnBurst(pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 0x38bdf8, 12, 2.8);
        return true;
      }
    }
  }
  return false;
}

export function triggerDodgeRoll() {
  if (!rave || !isGrounded || isDashing || isDodging || dodgeCooldown > 0 || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting || heldObject) return;
  ensureAudio();
  setAnimationState({ isWaving: false, isCelebrating: false, isLanding: false });
  setCombatState({ isPunching: false, comboStep: 0, comboBuffered: false });
  stopUpperAction();
  setGuard(false);

  setMotionState({ isDodging: true, dodgeTimer: DODGE_DURATION, dodgeCooldown: DODGE_COOLDOWN });

  if (moveVec.lengthSq() > 0.001) {
    dodgeDir.copy(moveVec).normalize();
  } else {
    dodgeDir.set(0, 0, 1).applyQuaternion(rave.quaternion).normalize();
  }
  const angle = Math.atan2(dodgeDir.x, dodgeDir.z);
  rave.quaternion.setFromAxisAngle(upVec, angle);
  fadeTo('Jump_Air', 0.06, 1.2);
  playChime('dodge');
  spawnBurst(rave.position.clone().add(new THREE.Vector3(0, 0.15, 0)), 0x94a3b8, 14, 3.0);
}

export function triggerJump() {
  if (!rave || isDashing || isDodging || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting) return;
  ensureAudio();
  setAnimationState({ isWaving: false, isCelebrating: false, isLanding: false });

  if (tryMantle()) return;

  if (isGrounded) {
    setMotionState({ isGrounded: false, jumpsUsed: 1, velocityY: JUMP_VELOCITY });
    fadeTo('Jump_Start', 0.08, 1.0);
    playChime('jump');
    spawnBurst(rave.position, 0x94a3b8, 6, 1.6);
  } else if (jumpsUsed < MAX_JUMPS && actions['Frontflip']) {
    setMotionState({ jumpsUsed: 2, velocityY: DOUBLE_JUMP_VELOCITY });
    fadeTo('Frontflip', 0.06, 1.25);
    playThruster(0.85);
    spawnBurst(rave.position, 0x22d3ee, 12, 2.6);
  }
}

export function triggerDash() {
  if (!rave || isDashing || isDodging || isMantling || dashCooldown > 0 || !actions['Dash']) return;
  ensureAudio();
  setAnimationState({ isWaving: false, isCelebrating: false, isLanding: false });
  setMotionState({ isDashing: true, dashTimer: DASH_DURATION, dashCooldown: DASH_COOLDOWN });

  if (moveVec.lengthSq() > 0.001) {
    dashDir.copy(moveVec).normalize();
  } else {
    dashDir.set(0, 0, 1).applyQuaternion(rave.quaternion).normalize();
  }
  const angle = Math.atan2(dashDir.x, dashDir.z);
  rave.quaternion.setFromAxisAngle(upVec, angle);
  fadeTo('Dash', 0.08, 1.25);
  playThruster(0.95);
  spawnBurst(rave.position, 0x38bdf8, 10, 2.1);
}

export function launchPlayer(vy, { resetDoubleJump = true, sound = 'launch' } = {}) {
  if (!rave) return;
  ensureAudio();
  setAnimationState({ isWaving: false, isCelebrating: false, isLanding: false });
  setMotionState({ isDashing: false, dashTimer: 0, isDodging: false, dodgeTimer: 0, isMantling: false });
  setCombatState({ isGroundSlamming: false, isSlamImpacting: false });
  setMotionState({ isGrounded: false, velocityY: vy });
  if (resetDoubleJump) setMotionState({ jumpsUsed: 1 });
  fadeTo('Jump_Start', 0.06, 1.25);
  if (sound) playChime(sound);
}
