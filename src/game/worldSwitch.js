import { createHubWorld } from '../worlds/hub/world.js';
import { createFacilityWorld } from '../worlds/facility/world.js';
import { createFacilityMasterWorld } from '../worlds/facilityMaster/world.js';
import { minigameManager } from '../minigames/manager.js';
import { createArenaWorld } from '../worlds/arena/world.js';
import { createScifiPlaygroundWorld } from '../worlds/scifi/world.js';
import { createOutpostWorld } from '../worlds/outpost/world.js';
import { createAuroraWorld } from '../worlds/aurora/world.js';
import { resetPlayer, getRave } from '../player.js';
import { controls, camera } from '../scene.js';
import { activeWorld, clearWorldArrays } from '../worlds/worldState.js';
import { clearInputKeys } from './input.js';
import { ui } from '../ui.js';
import { clearEffects } from '../effects.js';

// --- Worlds ---
export const worlds = {
  hub: createHubWorld(minigameManager),
  arena: createArenaWorld(),
  scifi: createScifiPlaygroundWorld(),
  outpost: createOutpostWorld(),
  aurora: createAuroraWorld(),
  'facility-master': createFacilityMasterWorld(() => {
    clearInputKeys();
    resetPlayerToWorld(worlds['facility-master']);
  }),
  facility: createFacilityWorld(() => {
    if (activeWorld.instance !== worlds.facility) return;
    clearInputKeys();
    resetPlayerToWorld(worlds.facility);
  }),
};

export function resetPlayerToWorld(world) {
  resetPlayer(world.spawnPosition, world.spawnYaw);
  if (!getRave()) return;
  controls.target.set(world.spawnPosition.x, world.spawnPosition.y + 0.8, world.spawnPosition.z);
  camera.position.set(world.spawnPosition.x, world.spawnPosition.y + 3.0, world.spawnPosition.z + 4.4);
}

export function switchWorld(worldId, customInstance = null) {
  const next = customInstance || worlds[worldId] || worlds.hub;
  if (activeWorld.instance) {
    if (typeof activeWorld.instance.unmount === 'function') {
      activeWorld.instance.unmount();
    } else if (typeof activeWorld.instance.dispose === 'function') {
      activeWorld.instance.dispose();
    }
  }
  clearWorldArrays();
  clearEffects();
  clearInputKeys();
  ui.hideToast();
  activeWorld.id = next.id;
  activeWorld.name = next.name;
  activeWorld.instance = next;
  ui.setWorldSelection(next.id, next.resetButtonLabel || 'Reset', next.name);
  next.mount(ui);
  resetPlayerToWorld(next);
}

export function resetGame() {
  clearInputKeys();
  if (minigameManager.isInMinigame()) {
    minigameManager.retryMinigame();
    return;
  }
  if (!activeWorld.instance) return;
  resetPlayer(activeWorld.instance.spawnPosition, activeWorld.instance.spawnYaw);
  activeWorld.instance.reset(ui);
  resetPlayerToWorld(activeWorld.instance);
}
