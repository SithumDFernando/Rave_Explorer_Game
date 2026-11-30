import { rave, actions } from './rig.js';
import { isWaving, isCelebrating, setAnimationState } from './animationState.js';
import { isGrounded, isDashing } from './motionState.js';
import { fadeTo } from './animation.js';
import { playChime } from '../audio.js';
import { spawnBurst } from '../effects.js';
import * as THREE from 'three';

export function triggerWave() {
  if (!rave || isWaving || isCelebrating || !isGrounded || isDashing || !actions['Wave']) return;
  setAnimationState({ isWaving: true, isLanding: false });
  fadeTo('Wave', 0.15, 1.0);
}

export function triggerVictory() {
  if (!rave || isDashing) return;
  setAnimationState({ isWaving: false, isLanding: false });
  if (actions['Victory']) {
    setAnimationState({ isCelebrating: true });
    fadeTo('Victory', 0.12, 1.0);
  } else {
    triggerWave();
  }
  playChime('victory');
  spawnBurst(new THREE.Vector3(0, 1.2, 0), 0xffc400, 32, 5.2);
  spawnBurst(new THREE.Vector3(rave.position.x, rave.position.y + 1.0, rave.position.z), 0x22d3ee, 24, 4.4);
}
