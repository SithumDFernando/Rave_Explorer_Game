import * as THREE from 'three';
import { boxColliders, interactables } from '../worldState.js';
import { playUiCue } from '../../audio.js';
import { spawnBurst } from '../../effects.js';
import { anchor, collider, opening, travel } from './layout.js';

function remove(array, item) {
  const index = array.indexOf(item);
  if (index !== -1) array.splice(index, 1);
}

export function createDoor(build, ui, getPlayer, onAccess) {
  const blocker = collider(opening);
  let t = 0, activated = false;
  const consoleUse = {
    id: 'facility-access',
    position: new THREE.Vector3(...anchor),
    radius: 1.8,
    getLabel: () => '[T] Open access door',
    onInteract() {
      const player = getPlayer();
      if (!player || activated || ui.isMainMenuOpen() || !interactables.includes(consoleUse)
          || player.position.distanceTo(consoleUse.position) > consoleUse.radius) return;
      activated = true;
      remove(interactables, consoleUse);
      ui.setInteractPrompt(null);
      build.setAccess(true);
      playUiCue();
      spawnBurst(consoleUse.position, 0x70efff, 8, 1.4);
      onAccess();
    },
  };
  function positionLeaves() {
    const offset = travel * t * t * (3 - 2*t);
    for (const leaf of build.leaves) {
      leaf.position.x = Math.sign(leaf.position.x) * (leaf.scale.x/2 + offset);
      leaf.updateMatrixWorld();
    }
    if (build.leaves.every(leaf => Math.abs(leaf.position.x) - leaf.scale.x/2 >= blocker.maxX)) {
      remove(boxColliders, blocker);
    }
  }
  return {
    reset() {
      activated = false;
      t = 0;
      positionLeaves();
      build.setAccess(false);
      if (!boxColliders.includes(blocker)) boxColliders.push(blocker);
      if (!interactables.includes(consoleUse)) interactables.push(consoleUse);
      ui.setInteractPrompt(null);
    },
    update(dt) {
      if (!activated || t === 1) return;
      t = Math.min(1, t + dt/.9);
      positionLeaves();
    },
  };
}
