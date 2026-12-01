import { minigameManager } from './minigames/manager.js';
import { ui } from './ui.js';
import { switchWorld, resetPlayerToWorld, resetGame, worlds } from './game/worldSwitch.js';
import { bindInput, clearInputKeys, readMovementInput } from './game/input.js';
import { updateTouchControls } from './ui/touchControls.js';
import {
  triggerWave,
  updatePlayer,
  isHoldingObject,
  isAimingSlingshot,
  getThrowPower,
  getRave,
  triggerVictory,
  updateDynamicObjects,
  getAnimStateLabel,
  loadRave,
} from './player.js';
import * as THREE from 'three';
import { camera, controls, renderer, scene } from './scene.js';
import { activeWorld } from './worlds/worldState.js';
import { updateEffects } from './effects.js';
import { updateInteractPrompt } from './game/interactions.js';
import { updateFollowCamera } from './game/cameraFollow.js';

minigameManager.init({
  ui,
  switchWorld,
  resetPlayerToWorld,
  clearInput: clearInputKeys,
});

bindInput();
ui.bindControls({
  onWave: triggerWave,
  onReset: resetGame,
  onWorldChange: (worldId) => {
    minigameManager.onSandboxWorldSwitch();
    switchWorld(worldId);
  },
});

// --- Main Loop ---
const clock        = new THREE.Clock();
let inputWasSuppressed = false;

function animate() {
  requestAnimationFrame(animate);
  const dt      = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  const suppressed = minigameManager.isInputSuppressed();
  if (suppressed && !inputWasSuppressed) clearInputKeys();
  inputWasSuppressed = suppressed;
  const pausedOrResult = minigameManager.isInMinigame() && !minigameManager.isPlaying();

  if (!pausedOrResult) {
    const moveInput = suppressed ? { forward: 0, strafe: 0, sprinting: false } : readMovementInput();
    updatePlayer(dt, elapsed, moveInput, camera, activeWorld.instance);
    minigameManager.update(dt);
  }

  const holding = isHoldingObject();
  const customCam = Boolean(activeWorld.instance?.overrideLocomotion);
  if (suppressed || customCam) {
    controls.enabled = false;
  } else if (!holding && !controls.enabled) {
    controls.enabled = true;
  }
  ui.setAimReticle(!suppressed && !customCam && holding && isAimingSlingshot(), getThrowPower());

  const raveObj = getRave();
  updateTouchControls(activeWorld.instance, {
    suppressed,
    holding,
    ready: Boolean(raveObj),
    playing: minigameManager.isPlaying(),
  });
  if (activeWorld.instance && !pausedOrResult) {
    const worldTime = minigameManager.isInMinigame() ? minigameManager.elapsedSeconds : elapsed;
    activeWorld.instance.update(dt, worldTime, raveObj, ui, triggerVictory);
  }

  updateEffects(dt);
  ui.updateToast(dt);
  if (!pausedOrResult) {
    updateDynamicObjects(dt, activeWorld.instance);
  }

  if (raveObj) {
    ui.setAnimState(getAnimStateLabel());
    updateInteractPrompt(raveObj);
  }

  if (!activeWorld.instance?.updateCamera?.(camera, controls, raveObj, dt)) {
    updateFollowCamera(raveObj, dt);
  }

  renderer.render(scene, camera);
}

// --- Boot ---
const urlWorld = new URLSearchParams(window.location.search).get('world');
const initialWorld = worlds[urlWorld] ? urlWorld : 'hub';
switchWorld(initialWorld);
loadRave({
  onLoaded: () => {
    ui.hideLoading();
    if (activeWorld.instance) resetPlayerToWorld(activeWorld.instance);
  },
  onProgress: ui.setLoadingProgress,
  onError: ui.showLoadingError,
});
animate();
