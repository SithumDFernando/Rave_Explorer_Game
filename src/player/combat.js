import { rave, actions, energyShield } from './rig.js';
import * as THREE from 'three';
import { physicsCrates } from '../worlds/worldState.js';
import { spawnBurst, spawnShockwave } from '../effects.js';
import { isDashing, isDodging, isMantling, isGrounded, setMotionState, velocityY } from './motionState.js';
import {
  isSpinKicking,
  isGroundSlamming,
  isSlamImpacting,
  isPunching,
  comboStep,
  setCombatState,
  comboWindowTimer,
  isGuarding,
} from './combatState.js';
import { heldObject } from './equipmentState.js';
import { ensureAudio, playChime } from '../audio.js';
import { setAnimationState } from './animationState.js';
import { startUpperAction, stopUpperAction, fadeTo } from './animation.js';
import { SLAM_DIVE_SPEED } from './tuning.js';

let combatObserver = null;

export function setCombatObserver(fn) {
  combatObserver = typeof fn === 'function' ? fn : null;
}

export function emitCombatEvent(event) {
  if (combatObserver) combatObserver(event);
}

export function applyCombatImpulse(range, force, radial = false) {
  if (!rave) return 0;
  let hitCount = 0;
  const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(rave.quaternion).normalize();
  for (const crate of physicsCrates) {
    const toCrate = new THREE.Vector3().subVectors(crate.position, rave.position);
    toCrate.y = 0;
    const dist = toCrate.length();
    if (dist > range || dist < 0.001) continue;
    const dir = toCrate.clone().normalize();
    if (!radial && dir.dot(forward) < 0.15) continue;
    crate.userData.vel.addScaledVector(dir, force);
    crate.userData.angVel = (Math.random() - 0.5) * force * 0.9;
    spawnBurst(crate.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 0x22d3ee, 12, 3.4);
    hitCount++;
  }
  return hitCount;
}

export function triggerPunch() {
  if (!rave || isDashing || isDodging || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting || heldObject) return;
  if (!isGrounded) {
    triggerGroundSlam();
    return;
  }
  ensureAudio();
  setAnimationState({ isWaving: false, isCelebrating: false, isLanding: false });

  if (isPunching) {
    if (comboStep < 3) setCombatState({ comboBuffered: true });
    return;
  }

  setCombatState({
    comboStep: comboWindowTimer > 0 && comboStep < 3 ? comboStep + 1 : 1,
    comboWindowTimer: 0.65,
    isPunching: true,
  });

  const clipName = `Punch_${comboStep}`;
  const speed = comboStep === 1 ? 1.3 : comboStep === 2 ? 1.25 : 1.1;
  startUpperAction(clipName, speed);
  playChime(`punch${comboStep}`);

  if (comboStep === 3) {
    applyCombatImpulse(1.75, 7.8, false);
  } else {
    applyCombatImpulse(1.55, 5.0, false);
  }

  emitCombatEvent({
    kind: `punch${comboStep}`,
    comboStep,
    range: comboStep === 3 ? 2.0 : 1.75,
    damage: comboStep === 3 ? 2 : 1,
    force: comboStep === 3 ? 7.8 : 5.0,
    radial: false,
    windowDuration: 0.16,
  });
}

export function triggerSpinKick() {
  if (!rave || !isGrounded || isDashing || isSpinKicking || isGroundSlamming || isSlamImpacting || heldObject || !actions['Spin_Kick']) return;
  ensureAudio();
  setAnimationState({ isWaving: false, isCelebrating: false, isLanding: false });
  setCombatState({ isPunching: false, comboStep: 0, comboBuffered: false });
  stopUpperAction();
  setGuard(false);

  setCombatState({ isSpinKicking: true });
  fadeTo('Spin_Kick', 0.08, 1.2);
  playChime('kick');
  spawnShockwave(rave.position, 0xfbbf24, 2.1);
  applyCombatImpulse(2.2, 9.2, true);

  emitCombatEvent({
    kind: 'spinKick',
    comboStep: 0,
    range: 2.45,
    damage: 1,
    force: 9.2,
    radial: true,
    windowDuration: 0.28,
  });
}

export function triggerGroundSlam() {
  if (!rave || isGrounded || isDashing || isDodging || isMantling || isSpinKicking ||
      isGroundSlamming || isSlamImpacting || heldObject || !actions['Ground_Slam_Dive']) return;
  ensureAudio();
  setAnimationState({ isWaving: false, isCelebrating: false, isLanding: false });
  setCombatState({ isPunching: false, comboStep: 0, comboBuffered: false });
  stopUpperAction();
  setGuard(false);

  setCombatState({ isGroundSlamming: true });
  setMotionState({ velocityY: Math.min(velocityY, SLAM_DIVE_SPEED) });
  fadeTo('Ground_Slam_Dive', 0.08, 1.2);
  playChime('kick');
}

export function setGuard(active) {
  if (!rave) return;
  const nextGuard = Boolean(active) && !heldObject && !isDashing && !isSpinKicking && !isGroundSlamming && !isSlamImpacting;
  if (nextGuard === isGuarding) return;
  setCombatState({ isGuarding: nextGuard });
  if (energyShield) energyShield.visible = isGuarding;

  if (isGuarding) {
    ensureAudio();
    setAnimationState({ isWaving: false, isCelebrating: false });
    setCombatState({ isPunching: false, comboStep: 0, comboBuffered: false });
    startUpperAction('Guard', 1.0);
    playChime('shield');
  } else if (!isPunching) {
    stopUpperAction();
  }
}
