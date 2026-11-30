// game.js — World orchestration, input binding, camera follow, and main animate loop
import * as THREE from 'three';
import { scene, camera, renderer, controls } from './scene.js';
import { ui } from './ui.js';
import {
  cameraColliders, interactables,
  activeWorld, clearWorldArrays,
} from './worlds/worldState.js';
import { createArenaWorld } from './worlds/arenaWorld.js';
import { createScifiPlaygroundWorld } from './worlds/scifiPlayground.js';
import { createOutpostWorld } from './worlds/outpostWorld.js';
import { createHubWorld } from './worlds/hubWorld.js';
import { minigameManager } from './minigames/manager.js';
import { updateEffects } from './effects.js';
import {
  getRave, getAnimStateLabel, isHoldingObject, isAimingSlingshot,
  getThrowPower, isPlayerGrounded, getCameraShakeOffset,
  resetPlayer, updatePlayer, updateDynamicObjects, loadRave,
  triggerWave, triggerVictory, triggerJump, triggerDash,
  triggerDodgeRoll, triggerInteractOrThrow,
  startSlingshotAim, updateSlingshotDrag, adjustAimPitch,
  cancelSlingshotAim, releaseSlingshotThrow,
  triggerPunch, triggerSpinKick, triggerGroundSlam, setGuard,
} from './player.js';

// --- Worlds ---
const worlds = {
  hub: createHubWorld(minigameManager),
  arena: createArenaWorld(),
  scifi: createScifiPlaygroundWorld(),
  outpost: createOutpostWorld(),
};

function resetPlayerToWorld(world) {
  resetPlayer(world.spawnPosition, world.spawnYaw);
  if (!getRave()) return;
  controls.target.set(world.spawnPosition.x, world.spawnPosition.y + 0.8, world.spawnPosition.z);
  camera.position.set(world.spawnPosition.x, world.spawnPosition.y + 3.0, world.spawnPosition.z + 4.4);
}

function switchWorld(worldId, customInstance = null) {
  const next = customInstance || worlds[worldId] || worlds.hub;
  if (activeWorld.instance) {
    if (typeof activeWorld.instance.unmount === 'function') {
      activeWorld.instance.unmount();
    } else if (typeof activeWorld.instance.dispose === 'function') {
      activeWorld.instance.dispose();
    }
  }
  clearWorldArrays();
  clearInputKeys();
  activeWorld.id = next.id;
  activeWorld.name = next.name;
  activeWorld.instance = next;
  ui.setWorldSelection(next.id, next.resetButtonLabel || 'Reset');
  next.mount(ui);
  resetPlayerToWorld(next);
}

function resetGame() {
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

minigameManager.init({
  ui,
  switchWorld,
  resetPlayerToWorld,
});

let nearestInteractable = null;
function triggerNearestInteractable() {
  if (nearestInteractable && nearestInteractable.onInteract) {
    nearestInteractable.onInteract();
  }
}

// --- Input ---
const keys = new Set();

function clearInputKeys() {
  keys.clear();
  setGuard(false);
  if (isAimingSlingshot()) {
    controls.enabled = true;
    cancelSlingshotAim();
  }
  leftDownPos  = null;
  rightDownPos = null;
  rightDragged = false;
}

window.addEventListener('blur', clearInputKeys);
window.addEventListener('focus', clearInputKeys);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearInputKeys();
});
window.addEventListener('pointercancel', clearInputKeys);

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    ui.closeTerminalModal();
    minigameManager.closeModals();
    clearInputKeys();
    if (minigameManager.isInMinigame()) {
      if (minigameManager.isPaused()) {
        minigameManager.resumeMinigame();
      } else if (minigameManager.isPlaying()) {
        minigameManager.pauseMinigame();
      }
    }
    return;
  }

  if (minigameManager.isInputSuppressed()) {
    keys.clear();
    return;
  }

  // Prevent Windows menu bar activation on Alt press
  if (e.code === 'AltLeft' || e.code === 'AltRight') {
    e.preventDefault();
    triggerDodgeRoll();
    return;
  }

  keys.add(e.code);
  if (e.code === 'KeyE') {
    e.preventDefault();
    triggerWave();
  } else if (e.code === 'Space') {
    e.preventDefault();
    triggerJump();
  } else if (e.code === 'KeyQ') {
    e.preventDefault();
    triggerDash();
  } else if (e.code === 'KeyF') {
    e.preventDefault();
    if (!isPlayerGrounded()) {
      triggerGroundSlam();
    } else if (e.shiftKey) {
      triggerSpinKick();
    } else {
      triggerPunch();
    }
  } else if (e.code === 'KeyV') {
    e.preventDefault();
    triggerSpinKick();
  } else if (e.code === 'KeyC') {
    if (!isPlayerGrounded()) {
      e.preventDefault();
      triggerGroundSlam();
    }
  } else if (e.code === 'KeyX') {
    e.preventDefault();
    triggerDodgeRoll();
  } else if (e.code === 'KeyG') {
    e.preventDefault();
    triggerInteractOrThrow();
  } else if (e.code === 'KeyB') {
    e.preventDefault();
    setGuard(true);
  } else if (e.code === 'KeyT') {
    e.preventDefault();
    triggerNearestInteractable();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'AltLeft' || e.code === 'AltRight') {
    e.preventDefault();
  }
  keys.delete(e.code);
  if (e.code === 'KeyB') {
    setGuard(false);
  }
});

// Mouse combat:
// - Left-Click (drag): ALWAYS orbits camera (even when carrying an object!)
// - Left-Click (tap empty-handed): Punch / Aerial Slam
// - Right-Click (hold + drag while carrying): 3D Angry Birds Slingshot (POV stays locked; release to throw, <12px drag cancels)
// - Right-Click (hold empty-handed): Energy Shield
let leftDownPos  = null;
let leftDownTime = 0;
let rightDownPos = null;
let rightDragged = false;
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (minigameManager.isInputSuppressed()) return;
  if (e.button === 0) {
    leftDownPos  = { x: e.clientX, y: e.clientY };
    leftDownTime = performance.now();
  } else if (e.button === 2) {
    if (isHoldingObject()) {
      rightDownPos = { x: e.clientX, y: e.clientY };
      rightDragged = false;
      if (startSlingshotAim()) {
        controls.enabled = false; // Freeze camera POV during slingshot drag
      }
    } else {
      setGuard(true);
    }
  }
});
window.addEventListener('pointermove', (e) => {
  if (isAimingSlingshot() && rightDownPos) {
    const dx = e.clientX - rightDownPos.x;
    const dy = e.clientY - rightDownPos.y;
    if (dx * dx + dy * dy > 144) rightDragged = true;
    updateSlingshotDrag(dx, dy, camera);
  }
});
renderer.domElement.addEventListener('wheel', (e) => {
  if (isAimingSlingshot()) {
    e.preventDefault();
    adjustAimPitch(e.deltaY < 0 ? 0.06 : -0.06);
  }
}, { passive: false });
window.addEventListener('pointerup', (e) => {
  if (e.button === 0 && leftDownPos) {
    const dx   = e.clientX - leftDownPos.x;
    const dy   = e.clientY - leftDownPos.y;
    const dtMs = performance.now() - leftDownTime;
    leftDownPos = null;
    if (dx * dx + dy * dy < 36 && dtMs < 260 && !isHoldingObject()) {
      if (!isPlayerGrounded()) triggerGroundSlam();
      else triggerPunch();
    }
  } else if (e.button === 2) {
    if (isAimingSlingshot()) {
      controls.enabled = true;
      if (rightDragged) {
        releaseSlingshotThrow();
      } else {
        cancelSlingshotAim();
      }
    }
    rightDownPos = null;
    rightDragged = false;
    setGuard(false);
  }
});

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
const camRaycaster = new THREE.Raycaster();
const camRayDir    = new THREE.Vector3();
const desiredTarget = new THREE.Vector3();
const deltaTarget   = new THREE.Vector3();
const shakeOffset   = new THREE.Vector3();

function readMovementInput() {
  if (!document.hasFocus() || minigameManager.isInputSuppressed()) {
    keys.clear();
    return { forward: 0, strafe: 0, sprinting: false };
  }
  let forward = 0;
  let strafe  = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp'))    forward += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown'))  forward -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) strafe  += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft'))  strafe  -= 1;
  const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
  return { forward, strafe, sprinting };
}

function animate() {
  requestAnimationFrame(animate);
  const dt      = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  const suppressed = minigameManager.isInputSuppressed();
  const pausedOrResult = minigameManager.isInMinigame() && !minigameManager.isPlaying();

  if (!pausedOrResult) {
    const moveInput = suppressed ? { forward: 0, strafe: 0, sprinting: false } : readMovementInput();
    updatePlayer(dt, elapsed, moveInput, camera, activeWorld.instance);
    minigameManager.update(dt);
  }

  const holding = isHoldingObject();
  if (suppressed) {
    controls.enabled = false;
  } else if (!holding && !controls.enabled) {
    controls.enabled = true;
  }
  ui.setAimReticle(!suppressed && holding && isAimingSlingshot(), getThrowPower());

  const raveObj = getRave();
  if (activeWorld.instance && !pausedOrResult) {
    activeWorld.instance.update(dt, elapsed, raveObj, ui, triggerVictory);
  }

  updateEffects(dt);
  ui.updateToast(dt);
  if (!pausedOrResult) {
    updateDynamicObjects(dt, activeWorld.instance);
  }

  if (raveObj) {
    ui.setAnimState(getAnimStateLabel());

    // Nearest interactable prompt
    nearestInteractable = null;
    let bestDist = Infinity;
    for (const item of interactables) {
      const d = raveObj.position.distanceTo(item.position);
      if (d <= item.radius && d < bestDist) {
        bestDist = d;
        nearestInteractable = item;
      }
    }
    ui.setInteractPrompt(nearestInteractable ? nearestInteractable.getLabel() : null);

    // Smooth camera follow + Ground Slam shake
    getCameraShakeOffset(shakeOffset);
    desiredTarget.set(
      raveObj.position.x + shakeOffset.x,
      raveObj.position.y + 0.8 + shakeOffset.y,
      raveObj.position.z + shakeOffset.z
    );
    deltaTarget.subVectors(desiredTarget, controls.target);
    const followAlpha = Math.min(1, dt * 6);
    controls.target.addScaledVector(deltaTarget, followAlpha);
    camera.position.addScaledVector(deltaTarget, followAlpha);
  }

  controls.update();

  // Indoor camera-wall occlusion clamp
  if (cameraColliders.length > 0 && raveObj) {
    camRayDir.subVectors(camera.position, controls.target);
    const camDist = camRayDir.length();
    if (camDist > 0.2) {
      camRayDir.normalize();
      camRaycaster.set(controls.target, camRayDir);
      camRaycaster.far = camDist;
      const hits = camRaycaster.intersectObjects(cameraColliders, false);
      if (hits.length > 0 && hits[0].distance < camDist - 0.25) {
        const clampedDist = Math.max(1.2, hits[0].distance - 0.25);
        camera.position.copy(controls.target).addScaledVector(camRayDir, clampedDist);
      }
    }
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
