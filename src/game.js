// game.js — HUD, game state, input, main animate loop
import * as THREE from 'three';
import { scene, camera, renderer, controls } from './scene.js';
import { playChime } from './audio.js';
import {
  boxColliders as arenaBoxColliders,
  physicsCrates, throwableCubes,
  cameraColliders, interactables,
  activeWorld, clearWorldArrays,
} from './worlds/worldState.js';
import { createArenaWorld } from './worlds/arenaWorld.js';
import { createScifiPlaygroundWorld } from './worlds/scifiPlayground.js';
import { createOutpostWorld } from './worlds/outpostWorld.js';
import { spawnBurst, spawnShockwave, updateEffects } from './effects.js';
import {
  rave, actions, activeName, energyShield,
  isGrounded, isDashing, isWaving, isCelebrating, isLanding,
  isDodging, dodgeTimer, dodgeCooldown, dodgeDir,
  isMantling, mantleTimer, mantleStart, mantleEnd, heldObject,
  isPunching, isSpinKicking, isGroundSlamming, isSlamImpacting, isGuarding,
  isSlingshotAiming, throwPower, aimPitchAngle,
  comboStep, comboWindowTimer, comboBuffered,
  cameraShakeTimer, cameraShakeIntensity,
  jumpsUsed, velocityY, dashTimer, dashCooldown, dashDir, upVec, moveVec, upperBlend,
  // setters
  setIsWaving, setIsCelebrating, setIsGrounded, setIsLanding, setIsDashing,
  setIsDodging, setDodgeTimer, setDodgeCooldown,
  setIsMantling, setMantleTimer, clearHeldObject,
  setIsPunching, setIsSpinKicking, setIsGroundSlamming, setIsSlamImpacting, setIsGuarding,
  setComboStep, setComboWindowTimer, setComboBuffered,
  setCameraShakeTimer, setCameraShakeIntensity,
  setJumpsUsed, setVelocityY, setDashTimer, setDashCooldown, setUpperBlend,
  // functions
  fadeTo, startUpperAction, stopUpperAction,
  triggerWave, triggerVictory, triggerJump, triggerDash,
  triggerDodgeRoll, triggerInteractOrThrow,
  startSlingshotAim, updateSlingshotDrag, adjustAimPitch, cancelSlingshotAim, releaseSlingshotThrow,
  triggerPunch, triggerSpinKick, triggerGroundSlam, setGuard, applyCombatImpulse,
  getSupportHeight, resolveHorizontalCollisions, resolveDynamicObjectCollisions,
  updateMixer, updateUpperBody, updateProceduralPose, updateTrajectoryArc,
  loadRave,
  GRAVITY, DASH_SPEED, DASH_DURATION, DASH_COOLDOWN, DODGE_SPEED, MANTLE_DURATION,
  PLAYER_HEIGHT, JUMP_VELOCITY, DOUBLE_JUMP_VELOCITY, MAX_JUMPS, SLAM_DIVE_SPEED, PLAYER_RADIUS,
} from './player.js';

// --- DOM refs ---
const animStateEl     = document.getElementById('anim-state');
const carriedCountEl  = document.getElementById('carried-count');
const coreCountEl     = document.getElementById('core-count');
const objectiveEl     = document.getElementById('objective');
const victoryBannerEl = document.getElementById('victory-banner');
const aimReticleEl    = document.getElementById('aim-reticle');
const aimChargeFillEl = document.getElementById('aim-charge-fill');
const interactPromptEl = document.getElementById('interact-prompt');
const toastEl         = document.getElementById('toast');
const terminalModalEl = document.getElementById('terminal-modal');
const doorStatusBadge = document.getElementById('terminal-door-status');
const btnCloseTerminal = document.getElementById('btn-close-terminal');
const btnTerminalClose = document.getElementById('btn-terminal-close');
const btnTerminalDoor  = document.getElementById('btn-terminal-door');
const worldSelectEl   = document.getElementById('world-select');
const btnWave         = document.getElementById('btn-wave');
const btnReset        = document.getElementById('btn-reset');

// --- Worlds ---
const worlds = {
  arena: createArenaWorld(),
  scifi: createScifiPlaygroundWorld(),
  outpost: createOutpostWorld(),
};

const ui = {
  carriedCountEl,
  coreCountEl,
  objectiveEl,
  victoryBannerEl,
  toastEl,
  doorStatusBadge,
  openTerminalModal() {
    terminalModalEl.classList.remove('hidden');
  },
  closeTerminalModal() {
    terminalModalEl.classList.add('hidden');
  },
};

function resetPlayerToWorld(world) {
  clearHeldObject();
  const raveObj = rave;
  if (!raveObj) return;
  raveObj.position.copy(world.spawnPosition);
  raveObj.quaternion.setFromAxisAngle(upVec, world.spawnYaw);
  setIsGrounded(true);
  setJumpsUsed(0);
  setVelocityY(0);
  setIsDashing(false);
  setIsDodging(false);
  setDodgeTimer(0);
  setDodgeCooldown(0);
  setIsMantling(false);
  setMantleTimer(0);
  setIsWaving(false);
  setIsCelebrating(false);
  setIsLanding(false);
  setIsPunching(false);
  setIsSpinKicking(false);
  setIsGroundSlamming(false);
  setIsSlamImpacting(false);
  setIsGuarding(false);
  setComboStep(0);
  setComboWindowTimer(0);
  setComboBuffered(false);
  if (energyShield) energyShield.visible = false;
  setUpperBlend(0);
  stopUpperAction();
  fadeTo('Idle', 0.15, 1.0);

  controls.target.set(world.spawnPosition.x, world.spawnPosition.y + 0.8, world.spawnPosition.z);
  camera.position.set(world.spawnPosition.x, world.spawnPosition.y + 3.0, world.spawnPosition.z + 4.4);
}

function switchWorld(worldId) {
  const next = worlds[worldId] || worlds.arena;
  if (activeWorld.instance) {
    activeWorld.instance.unmount();
  }
  clearWorldArrays();
  activeWorld.id = next.id;
  activeWorld.name = next.name;
  activeWorld.instance = next;
  btnReset.textContent = next.resetButtonLabel;
  if (worldSelectEl.value !== next.id) worldSelectEl.value = next.id;
  next.mount(ui);
  resetPlayerToWorld(next);
}

function resetGame() {
  if (!activeWorld.instance) return;
  clearHeldObject();
  activeWorld.instance.reset(ui);
  resetPlayerToWorld(activeWorld.instance);
}

let nearestInteractable = null;
function triggerNearestInteractable() {
  if (nearestInteractable && nearestInteractable.onInteract) {
    nearestInteractable.onInteract();
  }
}

// --- Input ---
const keys = new Set();
window.addEventListener('keydown', (e) => {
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
    if (!isGrounded) {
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
    if (!isGrounded) {
      e.preventDefault();
      triggerGroundSlam();
    }
  } else if (e.code === 'AltLeft' || e.code === 'AltRight' || e.code === 'KeyX') {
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
  } else if (e.code === 'Escape') {
    ui.closeTerminalModal();
  }
});
window.addEventListener('keyup', (e) => {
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
  if (e.button === 0) {
    leftDownPos  = { x: e.clientX, y: e.clientY };
    leftDownTime = performance.now();
  } else if (e.button === 2) {
    if (heldObject) {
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
  if (isSlingshotAiming && rightDownPos) {
    const dx = e.clientX - rightDownPos.x;
    const dy = e.clientY - rightDownPos.y;
    if (dx * dx + dy * dy > 144) rightDragged = true;
    updateSlingshotDrag(dx, dy, camera);
  }
});
renderer.domElement.addEventListener('wheel', (e) => {
  if (isSlingshotAiming) {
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
    if (dx * dx + dy * dy < 36 && dtMs < 260 && !heldObject) {
      if (!isGrounded) triggerGroundSlam();
      else triggerPunch();
    }
  } else if (e.button === 2) {
    if (isSlingshotAiming) {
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

btnWave.addEventListener('click', triggerWave);
btnReset.addEventListener('click', resetGame);
worldSelectEl.addEventListener('change', (e) => {
  switchWorld(e.target.value);
  worldSelectEl.blur();
});
btnCloseTerminal.addEventListener('click', () => ui.closeTerminalModal());
btnTerminalClose.addEventListener('click', () => ui.closeTerminalModal());
btnTerminalDoor.addEventListener('click', () => {
  if (worlds.scifi.toggleDoorFromTerminal) {
    worlds.scifi.toggleDoorFromTerminal();
  }
});

// --- Main Loop ---
const clock     = new THREE.Clock();
const camForward = new THREE.Vector3();
const camRight   = new THREE.Vector3();
const targetQuat = new THREE.Quaternion();
const camRaycaster = new THREE.Raycaster();
const camRayDir = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt      = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  updateMixer(dt);
  updateUpperBody(dt);
  updateProceduralPose(dt);
  updateTrajectoryArc(elapsed);

  if (!heldObject && !controls.enabled) {
    controls.enabled = true;
  }

  if (aimReticleEl) {
    const showHud = Boolean(heldObject && isSlingshotAiming);
    aimReticleEl.classList.toggle('hidden', !showHud);
    if (aimChargeFillEl) {
      aimChargeFillEl.style.width = `${Math.round(throwPower * 100)}%`;
    }
  }

  // Combo window decay
  if (comboWindowTimer > 0) {
    setComboWindowTimer(Math.max(0, comboWindowTimer - dt));
    if (comboWindowTimer === 0 && !isPunching) {
      setComboStep(0);
    }
  }

  // Energy shield pulse
  if (energyShield && energyShield.visible) {
    const pulse = 0.96 + Math.sin(elapsed * 10.0) * 0.04;
    energyShield.scale.setScalar(pulse);
  }

  // Active world update (platforms, cores, door, NPC, drone)
  if (activeWorld.instance) {
    activeWorld.instance.update(dt, elapsed, rave, ui, triggerVictory);
  }

  updateEffects(dt);

  // Dynamic Physics Objects (Crates & Throwable Mini-Cubes)
  for (const obj of [...physicsCrates, ...throwableCubes]) {
    if (obj.userData.isHeld) continue;
    const halfH = obj.userData.halfHeight || 0.36;
    const support = getSupportHeight(obj.position.x, obj.position.z, obj.position.y - halfH) + halfH;
    const airborne = obj.position.y > support + 0.01 || obj.userData.vel.y > 0.05;

    if (airborne) {
      obj.userData.vel.y += GRAVITY * dt;
    }

    if (obj.userData.vel.lengthSq() > 1e-4 || airborne) {
      obj.position.addScaledVector(obj.userData.vel, dt);
      obj.rotation.y += obj.userData.angVel * dt;
      resolveDynamicObjectCollisions(obj);

      if (obj.position.y <= support) {
        obj.position.y = support;
        if (obj.userData.vel.y < -1.8) {
          obj.userData.vel.y *= -0.38;
          if (obj.userData.isHeavy) {
            spawnBurst(obj.position.clone().setY(support - halfH + 0.1), 0x22d3ee, 10, 3.0);
          }
        } else {
          obj.userData.vel.y = 0;
        }
        const damp = Math.exp(-5.5 * dt);
        obj.userData.vel.x *= damp;
        obj.userData.vel.z *= damp;
        obj.userData.angVel *= damp;
      }

      if (activeWorld.instance && activeWorld.instance.clampDynamicObject) {
        activeWorld.instance.clampDynamicObject(obj);
      }
    }
  }

  // Player movement & physics
  const raveObj = rave;
  if (raveObj) {
    if (dashCooldown > 0) setDashCooldown(Math.max(0, dashCooldown - dt));
    if (dodgeCooldown > 0) setDodgeCooldown(Math.max(0, dodgeCooldown - dt));

    let forward = 0;
    let strafe  = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp'))    forward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown'))  forward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafe  += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft'))  strafe  -= 1;

    const moving    = forward !== 0 || strafe !== 0;
    const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');

    if (moving) {
      camera.getWorldDirection(camForward);
      camForward.y = 0;
      camForward.normalize();
      camRight.crossVectors(camForward, upVec).normalize();

      moveVec.set(0, 0, 0)
        .addScaledVector(camForward, forward)
        .addScaledVector(camRight, strafe)
        .normalize();
    } else {
      moveVec.set(0, 0, 0);
    }

    if (isMantling) {
      const nextT = mantleTimer + dt;
      setMantleTimer(nextT);
      const t = Math.min(1, nextT / MANTLE_DURATION);
      raveObj.position.lerpVectors(mantleStart, mantleEnd, t);
      raveObj.position.y += Math.sin(t * Math.PI) * 0.22;
      if (t >= 1) {
        raveObj.position.copy(mantleEnd);
        setIsMantling(false);
        setIsGrounded(true);
        setJumpsUsed(0);
        setVelocityY(0);
      }
    } else if (isDodging) {
      setDodgeTimer(dodgeTimer - dt);
      raveObj.position.addScaledVector(dodgeDir, DODGE_SPEED * dt);
      if (dodgeTimer <= 0) {
        setIsDodging(false);
        spawnBurst(raveObj.position.clone().add(new THREE.Vector3(0, 0.15, 0)), 0x94a3b8, 10, 2.5);
      }
    } else if (isDashing) {
      setDashTimer(dashTimer - dt);
      raveObj.position.addScaledVector(dashDir, DASH_SPEED * dt);
      if (dashTimer <= 0) {
        setIsDashing(false);
      }
    } else if (moving && !isSpinKicking && !isGroundSlamming && !isSlamImpacting) {
      if (isWaving)      setIsWaving(false);
      if (isCelebrating) setIsCelebrating(false);
      if (isLanding)     setIsLanding(false);

      let baseSpeed = isGuarding ? 1.6 : sprinting ? 4.6 : 2.5;
      if (heldObject && heldObject.userData.isHeavy) baseSpeed *= 0.72;
      const speed     = isGrounded ? baseSpeed : baseSpeed * 0.85;
      raveObj.position.addScaledVector(moveVec, speed * dt);

      const angle = Math.atan2(moveVec.x, moveVec.z);
      targetQuat.setFromAxisAngle(upVec, angle);
      raveObj.quaternion.slerp(targetQuat, Math.min(1, dt * 10));
    }

    if (!isMantling) {
      resolveHorizontalCollisions(raveObj.position);
    }

    const supportY = getSupportHeight(raveObj.position.x, raveObj.position.z, raveObj.position.y);

    if (isMantling) {
      // Position is driven by mantle interpolation
    } else if (isGrounded) {
      if (supportY >= raveObj.position.y - 0.24) {
        raveObj.position.y = supportY;
      } else {
        setIsGrounded(false);
        setVelocityY(0);
      }
    } else {
      setVelocityY(velocityY + GRAVITY * dt);
      raveObj.position.y += velocityY * dt;

      // Ceiling bonk
      if (velocityY > 0) {
        for (const box of arenaBoxColliders) {
          if (
            raveObj.position.x >= box.minX - 0.2 &&
            raveObj.position.x <= box.maxX + 0.2 &&
            raveObj.position.z >= box.minZ - 0.2 &&
            raveObj.position.z <= box.maxZ + 0.2 &&
            raveObj.position.y + PLAYER_HEIGHT > box.minY &&
            raveObj.position.y < box.minY
          ) {
            raveObj.position.y = box.minY - PLAYER_HEIGHT;
            setVelocityY(0);
          }
        }
      }

      if (velocityY <= 0 && raveObj.position.y <= supportY) {
        raveObj.position.y = supportY;
        setVelocityY(0);
        setIsGrounded(true);
        setJumpsUsed(0);
        if (isGroundSlamming) {
          setIsGroundSlamming(false);
          setIsSlamImpacting(true);
          setCameraShakeTimer(0.30);
          setCameraShakeIntensity(0.22);
          fadeTo('Ground_Slam_Impact', 0.05, 1.15);
          playChime('slam');
          spawnShockwave(raveObj.position, 0x22d3ee, 3.6);
          spawnBurst(raveObj.position.clone().add(new THREE.Vector3(0, 0.2, 0)), 0xffc400, 26, 5.5);
          applyCombatImpulse(3.2, 11.5, true);
        } else if (!isDashing && !moving) {
          setIsLanding(true);
          fadeTo('Jump_Land', 0.08, 1.0);
        }
      }
    }

    // World boundary
    if (activeWorld.instance && activeWorld.instance.clampPosition) {
      activeWorld.instance.clampPosition(raveObj.position);
    }

    // Animation state selection
    if (isMantling) {
      animStateEl.textContent = 'Mantle';
    } else if (isDodging) {
      animStateEl.textContent = 'Dodge_Roll';
    } else if (!isDashing && !isSpinKicking && !isGroundSlamming && !isSlamImpacting) {
      if (!isGrounded) {
        if (activeName !== 'Jump_Start' && activeName !== 'Frontflip') {
          fadeTo('Jump_Air', 0.14, 1.0);
        }
      } else if (moving) {
        fadeTo(sprinting && !isGuarding ? 'Run' : 'Walk', 0.15, 1.0);
      } else if (!isWaving && !isCelebrating && !isLanding) {
        fadeTo('Idle', 0.22, 1.0);
      }
    }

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
    if (nearestInteractable) {
      interactPromptEl.textContent = nearestInteractable.getLabel();
      interactPromptEl.classList.remove('hidden');
    } else {
      interactPromptEl.classList.add('hidden');
    }

    // Smooth camera follow + Ground Slam shake (POV unchanged during slingshot aiming)
    const desiredTarget = new THREE.Vector3(raveObj.position.x, raveObj.position.y + 0.8, raveObj.position.z);
    if (cameraShakeTimer > 0) {
      setCameraShakeTimer(Math.max(0, cameraShakeTimer - dt));
      const mag = cameraShakeIntensity * (cameraShakeTimer / 0.30);
      desiredTarget.x += (Math.random() - 0.5) * mag;
      desiredTarget.y += (Math.random() - 0.5) * mag;
      desiredTarget.z += (Math.random() - 0.5) * mag;
    }
    const deltaTarget = desiredTarget.clone().sub(controls.target);
    controls.target.addScaledVector(deltaTarget, Math.min(1, dt * 6));
    camera.position.addScaledVector(deltaTarget, Math.min(1, dt * 6));
  }

  controls.update();

  // Indoor camera-wall occlusion clamp
  if (cameraColliders.length > 0 && rave) {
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
const initialWorld = worlds[urlWorld] ? urlWorld : 'arena';
switchWorld(initialWorld);
loadRave(() => {
  if (activeWorld.instance) resetPlayerToWorld(activeWorld.instance);
});
animate();
