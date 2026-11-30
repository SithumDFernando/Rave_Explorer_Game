import {
  setGuard,
  isAimingSlingshot,
  cancelSlingshotAim,
  triggerDodgeRoll,
  triggerWave,
  triggerJump,
  triggerDash,
  isPlayerGrounded,
  triggerGroundSlam,
  triggerSpinKick,
  triggerPunch,
  triggerInteractOrThrow,
  isHoldingObject,
  startSlingshotAim,
  updateSlingshotDrag,
  adjustAimPitch,
  releaseSlingshotThrow,
} from '../player.js';
import { controls, renderer, camera } from '../scene.js';
import { ui } from '../ui.js';
import { minigameManager } from '../minigames/manager.js';
import { activeWorld } from '../worlds/worldState.js';
import { triggerNearestInteractable } from './interactions.js';

// --- Input ---
const keys = new Set();

export function clearInputKeys() {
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

// Mouse combat:
// - Left-Click (drag): ALWAYS orbits camera (even when carrying an object!)
// - Left-Click (tap empty-handed): Punch / Aerial Slam
// - Right-Click (hold + drag while carrying): 3D Angry Birds Slingshot (POV stays locked; release to throw, <12px drag cancels)
// - Right-Click (hold empty-handed): Energy Shield
let leftDownPos  = null;
let leftDownTime = 0;
let rightDownPos = null;
let rightDragged = false;

export function bindInput() {
  window.addEventListener('blur', clearInputKeys);
  window.addEventListener('focus', clearInputKeys);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInputKeys();
  });
  window.addEventListener('pointercancel', clearInputKeys);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      const hadOpenModal = minigameManager.modalOpen;
      ui.closeTerminalModal();
      minigameManager.closeModals();
      clearInputKeys();
      if (!hadOpenModal && minigameManager.isInMinigame()) {
        if (minigameManager.isPaused()) {
          minigameManager.resumeMinigame();
        } else if (minigameManager.isPlaying()) {
          minigameManager.pauseMinigame();
        }
      }
      return;
    }

    if (e.code === 'KeyH') {
      if (ui.isControlsModalOpen?.()) {
        e.preventDefault();
        minigameManager.closeControlsModal();
        clearInputKeys();
        return;
      }
      if (!minigameManager.isInputSuppressed()) {
        e.preventDefault();
        clearInputKeys();
        minigameManager.openControlsModal();
        return;
      }
    }

    if (minigameManager.isInputSuppressed()) {
      keys.clear();
      return;
    }

    if (activeWorld.instance?.overrideLocomotion) {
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

  renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (minigameManager.isInputSuppressed() || activeWorld.instance?.overrideLocomotion) return;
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
    if (activeWorld.instance?.overrideLocomotion) {
      leftDownPos = null;
      rightDownPos = null;
      rightDragged = false;
      return;
    }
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
}

export function readMovementInput() {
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
