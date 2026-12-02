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
  onMenu: () => {
    if (minigameManager.isInMinigame()) {
      minigameManager.pauseMinigame();
      return;
    }
    clearInputKeys();
    ui.openMainMenu({ canResume: true, activeWorldId: activeWorld.id });
  },
});

function closeMenuAndSnapCamera() {
  ui.closeMainMenu();
}

ui.bindMainMenu({
  onSelectWorld: (worldId) => {
    ui.closeMainMenu();
    minigameManager.onSandboxWorldSwitch();
    switchWorld(worldId);
  },
  onResume: () => {
    closeMenuAndSnapCamera();
  },
  onWave: () => {
    triggerWave();
  },
  onControls: () => {
    minigameManager.openControlsModal();
  },
  onDirectory: () => {
    minigameManager.openKioskModal();
  },
});

// --- Main Loop ---
const clock        = new THREE.Clock();
let inputWasSuppressed = false;
let wasMainMenuOpen = false;

function updateMenuShowcaseCamera(raveObj, elapsed) {
  if (!raveObj) return;
  const frontAngle = raveObj.rotation.y + 0.32 + Math.sin(elapsed * 0.35) * 0.25;
  const dist = 3.5;
  controls.enabled = false;
  controls.target.set(raveObj.position.x, raveObj.position.y + 0.85, raveObj.position.z);
  camera.position.set(
    raveObj.position.x + Math.sin(frontAngle) * dist,
    raveObj.position.y + 1.55,
    raveObj.position.z + Math.cos(frontAngle) * dist
  );
  camera.lookAt(controls.target);
}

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
    const animLabel = getAnimStateLabel();
    ui.setAnimState(animLabel);
    if (ui.isMainMenuOpen()) {
      ui.setMenuRaveState(animLabel);
    } else {
      updateInteractPrompt(raveObj);
    }
  }

  const menuOpen = ui.isMainMenuOpen();
  if (wasMainMenuOpen && !menuOpen && raveObj && !minigameManager.isInMinigame()) {
    controls.target.set(raveObj.position.x, raveObj.position.y + 0.8, raveObj.position.z);
    camera.position.set(raveObj.position.x, raveObj.position.y + 3.0, raveObj.position.z + 4.4);
    controls.enabled = true;
  }
  wasMainMenuOpen = menuOpen;

  if (menuOpen) {
    updateMenuShowcaseCamera(raveObj, elapsed);
  } else if (!activeWorld.instance?.updateCamera?.(camera, controls, raveObj, dt)) {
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
    if (!urlWorld) {
      ui.openMainMenu({ canResume: false, activeWorldId: initialWorld });
    }
  },
  onProgress: ui.setLoadingProgress,
  onError: ui.showLoadingError,
});
animate();
