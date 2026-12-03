import * as THREE from 'three';
import { boxColliders, interactables } from '../worldState.js';
import { playUiCue } from '../../audio.js';
import { spawnBurst } from '../../effects.js';
import { anchor, collider, opening, travel } from './layout.js';

function remove(array, item) {
  const index = array.indexOf(item);
  if (index !== -1) array.splice(index, 1);
}

export function createDoor(build, ui, getPlayer, onAccess, state) {
  const blocker = collider(opening);
  const consoleUse = {
    id: 'facility-access',
    position: new THREE.Vector3(...anchor),
    radius: 1.8,
    getLabel: () => '[T] Open access door',
    onInteract() {
      const player = getPlayer();
      if (!player || state.activated || ui.isMainMenuOpen() || !interactables.includes(consoleUse)
          || player.position.distanceTo(consoleUse.position) > consoleUse.radius) return;
      state.activated = true;
      remove(interactables, consoleUse);
      ui.setInteractPrompt(null);
      build.setAccess(true);
      playUiCue();
      spawnBurst(consoleUse.position, 0x70efff, 8, 1.4);
      onAccess();
    },
  };
  function positionLeaves() {
    const { t } = state;
    const offset = travel * t * t * (3 - 2*t);
    for (const leaf of build.leaves) {
      leaf.position.x = Math.sign(leaf.position.x) * (leaf.scale.x/2 + offset);
      leaf.updateMatrixWorld();
    }
    if (build.leaves.every(leaf => Math.abs(leaf.position.x) - leaf.scale.x/2 >= blocker.maxX)) {
      remove(boxColliders, blocker);
    }
  }
  function restore() {
    if (!boxColliders.includes(blocker)) boxColliders.push(blocker);
    positionLeaves();
    build.setAccess(state.activated);
    if (!state.activated && !interactables.includes(consoleUse)) interactables.push(consoleUse);
    ui.setInteractPrompt(null);
  }
  restore();
  return {
    restore,
    update(dt) {
      if (!state.activated || state.t === 1) return;
      state.t = Math.min(1, state.t + dt/.9);
      positionLeaves();
    },
    dispose() {
      remove(boxColliders, blocker);
      remove(interactables, consoleUse);
    },
  };
}
