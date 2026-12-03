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
import { mountVisorTester } from './player/visorTester.js';
import { createBootGrounding, lightShapePreview, softenPreviewShadows } from './player/shapePreview.js';

let visorTester = null;
let groundBoots;
let visorCameraHeight;

minigameManager.init({
  ui,
  switchWorld,
  resetPlayerToWorld,
  clearInput: clearInputKeys,
});

bindInput();
ui.bindControls({
  onWave: triggerWave,
  onReset: () => {
    visorTester?.stopGesture();
    resetGame();
  },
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
  // Undo the render-only gesture before locomotion and combat evaluate their poses.
  visorTester?.restoreGesturePose();
  const dt      = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  const suppressed = minigameManager.isInputSuppressed();
  if (suppressed && !inputWasSuppressed) clearInputKeys();
  inputWasSuppressed = suppressed;
  const pausedOrResult = minigameManager.isInMinigame() && !minigameManager.isPlaying();

  const moveInput = suppressed || pausedOrResult
    ? { forward: 0, strafe: 0, sprinting: false }
    : readMovementInput();
  if (!pausedOrResult) {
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
    updateFollowCamera(raveObj, dt, visorCameraHeight);
  }

  visorTester?.updateGesture(dt, {
    moving: Boolean(moveInput.forward || moveInput.strafe),
    blocked: pausedOrResult || suppressed || customCam,
  });
  if (!pausedOrResult) visorTester?.update(dt);
  if (!customCam && !pausedOrResult) groundBoots?.();
  renderer.render(scene, camera);
}

// --- Boot ---
const params = new URLSearchParams(window.location.search);
const urlWorld = params.get('world');
const model = params.get('model');
const textureTest = model === 'rebuilt' && params.get('finish') === 'weathered';
const shapeTest = model === 'rebuilt' && params.get('finish') === 'sculpted';
const playtest = model === 'low-poly' || model === 'rebuilt';
const defaultWorld = playtest ? 'arena' : 'hub';
const initialWorld = Object.hasOwn(worlds, urlWorld) ? urlWorld : defaultWorld;
if (playtest) {
  let variant = model === 'rebuilt' ? 'Rebuilt' : 'Low-poly';
  if (textureTest) variant = 'Texture Test';
  if (shapeTest) variant = 'Shape Test';
  document.title = `Rave Explorer — ${variant} Playtest`;
}
if (shapeTest) softenPreviewShadows(renderer);
switchWorld(initialWorld);
loadRave({
  model,
  textureTest,
  shapeTest,
  onLoaded: () => {
    if (shapeTest) {
      groundBoots = createBootGrounding();
      lightShapePreview(renderer).catch((error) => console.warn('Preview reflections unavailable', error));
    }
    ui.hideLoading();
    if (activeWorld.instance) resetPlayerToWorld(activeWorld.instance);
    if (model === 'rebuilt') {
      const rave = getRave();
      const normalMinDistance = controls.minDistance;
      const orbitOffset = new THREE.Vector3();
      visorTester = mountVisorTester(rave, (enabled, wide, wasInspecting) => {
        visorCameraHeight = enabled ? (wide ? .85 : 1.04) : undefined;
        controls.minDistance = enabled ? 1 : normalMinDistance;
        if (!enabled) {
          camera.position.copy(controls.target).add(orbitOffset);
          controls.update();
          return;
        }
        if (!wasInspecting) orbitOffset.subVectors(camera.position, controls.target);
        controls.target.copy(rave.position).y += visorCameraHeight;
        camera.position.set(0, .10, wide ? 1.85 : 1.18).applyQuaternion(rave.quaternion).add(controls.target);
        controls.update();
      });
    }
    if (!urlWorld && !playtest) {
      ui.openMainMenu({ canResume: false, activeWorldId: initialWorld });
    }
  },
  onProgress: ui.setLoadingProgress,
  onError: ui.showLoadingError,
});
animate();
