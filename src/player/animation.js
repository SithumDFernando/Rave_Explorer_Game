import * as THREE from 'three';
import {
  actions,
  upperMixer,
  upperActions,
  upperBoneNodes,
  locoQuats,
  mixer,
  rave,
  visualRoot,
  bones,
} from './rig.js';
import { activeAction, setAnimationState, upperBlend } from './animationState.js';
import { isPunching, isGuarding } from './combatState.js';
import { isDodging, dodgeTimer } from './motionState.js';
import { DODGE_DURATION } from './tuning.js';
import { heldObject } from './equipmentState.js';

let activeUpperAction = null;
export let activeName = 'Idle';
const tmpUpperQuat = new THREE.Quaternion();
const tmpProcQuat = new THREE.Quaternion();
const tmpEuler = new THREE.Euler();

export function fadeTo(name, duration = 0.2, timeScale = 1.0) {
  if (!actions[name]) return;
  const next = actions[name];
  next.timeScale = timeScale;
  if (activeAction === next) return;
  next.reset();
  next.play();
  if (activeAction) {
    activeAction.crossFadeTo(next, duration, true);
  }
  setAnimationState({ activeAction: next });
  activeName = name;
  setAnimationState({ animStateLabel: name });
}

export function startUpperAction(name, timeScale = 1.0) {
  if (!upperMixer || !upperActions[name]) return;
  const next = upperActions[name];
  next.timeScale = timeScale;
  if (activeUpperAction && activeUpperAction !== next && upperBlend > 0.05) {
    next.reset();
    next.play();
    activeUpperAction.crossFadeTo(next, 0.08, false);
  } else {
    if (activeUpperAction && activeUpperAction !== next) {
      activeUpperAction.stop();
    }
    next.reset();
    next.play();
  }
  activeUpperAction = next;
  setAnimationState({ animStateLabel: name });
}

export function stopUpperAction({ fade = false } = {}) {
  if (activeUpperAction && !fade) {
    activeUpperAction.stop();
    activeUpperAction = null;
  }
  if (activeName) setAnimationState({ animStateLabel: activeName });
}

export function updateUpperBody(dt) {
  const wantUpper = isPunching || isGuarding;
  if (wantUpper) {
    setAnimationState({ upperBlend: Math.min(1, upperBlend + dt * 14) });
  } else {
    setAnimationState({ upperBlend: Math.max(0, upperBlend - dt * 8) });
    if (upperBlend === 0 && activeUpperAction) {
      activeUpperAction.stop();
      activeUpperAction = null;
    }
  }

  if (upperMixer && upperBlend > 0 && upperBoneNodes.length > 0) {
    for (let i = 0; i < upperBoneNodes.length; i++) {
      locoQuats[i].copy(upperBoneNodes[i].quaternion);
    }
    upperMixer.update(dt);
    for (let i = 0; i < upperBoneNodes.length; i++) {
      tmpUpperQuat.copy(upperBoneNodes[i].quaternion);
      upperBoneNodes[i].quaternion.copy(locoQuats[i]).slerp(tmpUpperQuat, upperBlend);
    }
  }
}

export function updateMixer(dt) {
  if (mixer) mixer.update(dt);
}

export function updateProceduralPose(dt) {
  if (!rave || !visualRoot) return;

  if (isDodging) {
    const p = THREE.MathUtils.clamp(1 - dodgeTimer / DODGE_DURATION, 0, 1);
    const angle = p * Math.PI * 2;
    visualRoot.position.set(0, 0.55 - 0.55 * Math.cos(angle), -0.55 * Math.sin(angle));
    visualRoot.rotation.set(angle, 0, 0);
  } else {
    visualRoot.position.set(0, 0, 0);
    visualRoot.rotation.set(0, 0, 0);
  }

  // Two-handed heavy carry arm pose
  if (heldObject && heldObject.userData.isHeavy && !isPunching && !isGuarding) {
    if (bones['UpperArmL']) {
      tmpEuler.set(-0.85, 0, -0.35);
      tmpProcQuat.setFromEuler(tmpEuler);
      bones['UpperArmL'].quaternion.slerp(tmpProcQuat, 0.85);
    }
    if (bones['UpperArmR']) {
      tmpEuler.set(-0.85, 0, 0.35);
      tmpProcQuat.setFromEuler(tmpEuler);
      bones['UpperArmR'].quaternion.slerp(tmpProcQuat, 0.85);
    }
    if (bones['ForearmL']) {
      tmpEuler.set(-0.65, 0, 0.25);
      tmpProcQuat.setFromEuler(tmpEuler);
      bones['ForearmL'].quaternion.slerp(tmpProcQuat, 0.85);
    }
    if (bones['ForearmR']) {
      tmpEuler.set(-0.65, 0, -0.25);
      tmpProcQuat.setFromEuler(tmpEuler);
      bones['ForearmR'].quaternion.slerp(tmpProcQuat, 0.85);
    }
  }
}
