// player.js — Rave model loading, animation mixers, upper-body mask, locomotion state machine,
//             collision detection, physics, and all combat/emote triggers
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene } from './scene.js';
import { ensureAudio, playChime } from './audio.js';
import { boxColliders, rampColliders, cylinderColliders, physicsCrates, throwableCubes } from './worlds/worldState.js';
import { spawnBurst, spawnShockwave } from './effects.js';

// --- Constants ---
export const GRAVITY             = -18.0;
export const JUMP_VELOCITY       = 6.8;
export const DOUBLE_JUMP_VELOCITY = 6.2;
export const MAX_JUMPS           = 2;
export const DASH_SPEED          = 8.5;
export const DASH_DURATION       = 0.36;
export const DASH_COOLDOWN       = 0.75;
export const DODGE_SPEED         = 7.2;
export const DODGE_DURATION      = 0.45;
export const DODGE_COOLDOWN      = 0.85;
export const MANTLE_DURATION     = 0.28;
export const SLAM_DIVE_SPEED     = -20.0;
export const PLAYER_RADIUS       = 0.36;
export const PLAYER_HEIGHT       = 1.33;
export const MAX_STEP_HEIGHT     = 0.34; // ~1/3 unit (33.3cm) step-up/step-down tolerance without jumping
export const THROW_LIGHT_SPEED     = 8.5;
export const THROW_LIGHT_MAX_SPEED = 24.0;
export const THROW_HEAVY_SPEED     = 6.5;
export const THROW_HEAVY_MAX_SPEED = 18.0;
export const DEFAULT_AIM_PITCH     = 0.46; // ~26 deg
export const MIN_AIM_PITCH         = 0.08; // ~4.5 deg
export const MAX_AIM_PITCH         = 1.25; // ~71.6 deg

// One-shot clips (LoopOnce + clampWhenFinished)
const ONE_SHOT_CLIPS = ['Wave', 'Victory', 'Jump_Start', 'Jump_Land', 'Dash', 'Frontflip', 'Spin_Kick', 'Ground_Slam_Impact'];

// Upper-body bone mask for layered punches & guard
const UPPER_BODY_BONES = new Set([
  'Spine', 'Chest', 'Neck', 'Head', 'EarFlapL', 'EarFlapR',
  'ClavicleL', 'UpperArmL', 'ForearmL', 'HandL',
  'Thumb1L', 'Thumb2L', 'Thumb3L', 'Index1L', 'Index2L', 'Index3L',
  'Middle1L', 'Middle2L', 'Middle3L', 'Ring1L', 'Ring2L', 'Ring3L',
  'Pinky1L', 'Pinky2L', 'Pinky3L',
  'ClavicleR', 'UpperArmR', 'ForearmR', 'HandR',
  'Thumb1R', 'Thumb2R', 'Thumb3R', 'Index1R', 'Index2R', 'Index3R',
  'Middle1R', 'Middle2R', 'Middle3R', 'Ring1R', 'Ring2R', 'Ring3R',
  'Pinky1R', 'Pinky2R', 'Pinky3R',
]);
const UPPER_MASK_CLIPS = ['Punch_1', 'Punch_2', 'Punch_3', 'Guard'];

function filterUpperBodyClip(clip) {
  const filteredTracks = clip.tracks.filter((track) => {
    const dotIdx = track.name.lastIndexOf('.');
    const rawNode = dotIdx > 0 ? track.name.slice(0, dotIdx) : track.name;
    const cleanNode = rawNode.replace(/\./g, '');
    return UPPER_BODY_BONES.has(cleanNode);
  });
  return new THREE.AnimationClip(clip.name + '_Upper', clip.duration, filteredTracks);
}

// --- Player state ---
export let rave = null;
let mixer = null;
let upperMixer = null;
export const actions = {};
const upperActions = {};
let activeAction = null;
let activeUpperAction = null;
export let activeName = 'Idle';
export let energyShield = null;
export const bones = {};
export let handRSocket = null;
export let chestSocket = null;
export let heldObject = null;
let trajectoryLine = null;
let slingshotLine = null;
const trajectoryBeads = [];
const ARC_BEAD_COUNT = 16;
let aimReticle = null;
let aimReticleRing = null;
let aimReticleDot = null;
let visualRoot = null;
let throwObserver = null;

export function setThrowObserver(fn) {
  throwObserver = typeof fn === 'function' ? fn : null;
}

const upperBoneNodes = [];
const locoQuats = [];
const tmpUpperQuat = new THREE.Quaternion();
const tmpProcQuat = new THREE.Quaternion();
const tmpEuler = new THREE.Euler();
export let upperBlend = 0;

export let isWaving        = false;
export let isCelebrating   = false;
export let isGrounded      = true;
export let isLanding       = false;
export let isDashing       = false;
export let isDodging       = false;
export let dodgeTimer      = 0;
export let dodgeCooldown   = 0;
export const dodgeDir      = new THREE.Vector3(0, 0, 1);
export let isMantling      = false;
export let mantleTimer     = 0;
export const mantleStart   = new THREE.Vector3();
export const mantleEnd     = new THREE.Vector3();
export let isPunching      = false;
export let isSpinKicking   = false;
export let isGroundSlamming = false;
export let isSlamImpacting  = false;
export let isGuarding      = false;
export let isSlingshotAiming = false;
export let throwPower      = 0.55;
export let aimYawOffset    = 0;
export let aimPitchAngle   = DEFAULT_AIM_PITCH;

export let comboStep        = 0;
export let comboWindowTimer = 0;
export let comboBuffered    = false;
export let cameraShakeTimer = 0;
export let cameraShakeIntensity = 0;
export let jumpsUsed = 0;
export let velocityY = 0;
export let dashTimer   = 0;
export let dashCooldown = 0;
export const dashDir = new THREE.Vector3(0, 0, 1);
export const upVec   = new THREE.Vector3(0, 1, 0);
export const moveVec = new THREE.Vector3();
let animStateLabel = 'Loading...';

const camForward = new THREE.Vector3();
const camRight   = new THREE.Vector3();
const targetQuat = new THREE.Quaternion();

// --- Read-only getters & lifecycle ---
export function getRave()            { return rave; }
export function getAnimStateLabel()  { return animStateLabel; }
export function isHoldingObject()    { return Boolean(heldObject); }
export function isAimingSlingshot()  { return isSlingshotAiming; }
export function getThrowPower()      { return throwPower; }
export function isPlayerGrounded()   { return isGrounded; }

export function getCameraShakeOffset(out = new THREE.Vector3()) {
  if (cameraShakeTimer <= 0) return out.set(0, 0, 0);
  const mag = cameraShakeIntensity * (cameraShakeTimer / 0.30);
  return out.set(
    (Math.random() - 0.5) * mag,
    (Math.random() - 0.5) * mag,
    (Math.random() - 0.5) * mag
  );
}

export function resetPlayer(spawnPosition, spawnYaw = 0) {
  clearHeldObject();
  moveVec.set(0, 0, 0);
  dashDir.set(0, 0, 1);
  dodgeDir.set(0, 0, 1);
  if (!rave) return;
  rave.position.copy(spawnPosition);
  rave.quaternion.setFromAxisAngle(upVec, spawnYaw);
  isGrounded = true;
  jumpsUsed = 0;
  velocityY = 0;
  isDashing = false;
  dashTimer = 0;
  dashCooldown = 0;
  isDodging = false;
  dodgeTimer = 0;
  dodgeCooldown = 0;
  isMantling = false;
  mantleTimer = 0;
  isWaving = false;
  isCelebrating = false;
  isLanding = false;
  isPunching = false;
  isSpinKicking = false;
  isGroundSlamming = false;
  isSlamImpacting = false;
  isGuarding = false;
  comboStep = 0;
  comboWindowTimer = 0;
  comboBuffered = false;
  cameraShakeTimer = 0;
  cameraShakeIntensity = 0;
  if (energyShield) energyShield.visible = false;
  upperBlend = 0;
  stopUpperAction();
  fadeTo('Idle', 0.15, 1.0);
}

export function clearHeldObject() {
  if (heldObject) {
    heldObject.userData.isHeld = false;
    if (heldObject.parent) heldObject.parent.remove(heldObject);
    heldObject = null;
  }
  isSlingshotAiming = false;
  throwPower = 0.55;
  aimYawOffset = 0;
  aimPitchAngle = DEFAULT_AIM_PITCH;
  if (trajectoryLine) trajectoryLine.visible = false;
  if (slingshotLine) slingshotLine.visible = false;
  if (aimReticle) aimReticle.visible = false;
  for (const b of trajectoryBeads) b.visible = false;
}

// --- Animation helpers ---
export function fadeTo(name, duration = 0.2, timeScale = 1.0) {
  if (!actions[name]) return;
  const next = actions[name];
  next.timeScale = timeScale;
  if (activeAction === next) return;
  next.reset();
  next.play();
  if (activeAction) {
    activeAction.crossFadeTo(next, duration, true);
  }
  activeAction = next;
  activeName = name;
  animStateLabel = name;
}

export function startUpperAction(name, timeScale = 1.0) {
  if (!upperMixer || !upperActions[name]) return;
  const next = upperActions[name];
  next.timeScale = timeScale;
  if (activeUpperAction && activeUpperAction !== next && upperBlend > 0.05) {
    next.reset();
    next.play();
    activeUpperAction.crossFadeTo(next, 0.08, false);
  } else {
    if (activeUpperAction && activeUpperAction !== next) {
      activeUpperAction.stop();
    }
    next.reset();
    next.play();
  }
  activeUpperAction = next;
  animStateLabel = name;
}

export function stopUpperAction() {
  if (activeUpperAction) {
    activeUpperAction.stop();
    activeUpperAction = null;
  }
  if (activeName) animStateLabel = activeName;
}

// --- Combat: apply impulse to physics crates ---
export function applyCombatImpulse(range, force, radial = false) {
  if (!rave) return 0;
  let hitCount = 0;
  const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(rave.quaternion).normalize();
  for (const crate of physicsCrates) {
    const toCrate = new THREE.Vector3().subVectors(crate.position, rave.position);
    toCrate.y = 0;
    const dist = toCrate.length();
    if (dist > range || dist < 0.001) continue;
    const dir = toCrate.clone().normalize();
    if (!radial && dir.dot(forward) < 0.15) continue;
    crate.userData.vel.addScaledVector(dir, force);
    crate.userData.angVel = (Math.random() - 0.5) * force * 0.9;
    spawnBurst(crate.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 0x22d3ee, 12, 3.4);
    hitCount++;
  }
  return hitCount;
}

// --- Action triggers ---
export function triggerWave() {
  if (!rave || isWaving || isCelebrating || !isGrounded || isDashing || !actions['Wave']) return;
  isWaving = true;
  isLanding = false;
  fadeTo('Wave', 0.15, 1.0);
}

export function triggerVictory() {
  if (!rave || isDashing) return;
  isWaving = false;
  isLanding = false;
  if (actions['Victory']) {
    isCelebrating = true;
    fadeTo('Victory', 0.12, 1.0);
  } else {
    triggerWave();
  }
  playChime('victory');
  spawnBurst(new THREE.Vector3(0, 1.2, 0), 0xffc400, 32, 5.2);
  spawnBurst(new THREE.Vector3(rave.position.x, rave.position.y + 1.0, rave.position.z), 0x22d3ee, 24, 4.4);
}

export function tryMantle() {
  if (!rave || isDashing || isDodging || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting) return false;
  if (moveVec.lengthSq() < 0.01) return false;
  const pos = rave.position;
  const probeX = pos.x + moveVec.x * (PLAYER_RADIUS + 0.35);
  const probeZ = pos.z + moveVec.z * (PLAYER_RADIUS + 0.35);

  for (const box of boxColliders) {
    if (
      probeX >= box.minX - 0.12 &&
      probeX <= box.maxX + 0.12 &&
      probeZ >= box.minZ - 0.12 &&
      probeZ <= box.maxZ + 0.12
    ) {
      const ledgeH = box.maxY - pos.y;
      if (ledgeH > 0.38 && ledgeH <= 1.18) {
        isMantling = true;
        mantleTimer = 0;
        isGrounded = false;
        velocityY = 0;
        mantleStart.copy(pos);
        mantleEnd.set(pos.x + moveVec.x * 0.62, box.maxY, pos.z + moveVec.z * 0.62);
        const angle = Math.atan2(moveVec.x, moveVec.z);
        rave.quaternion.setFromAxisAngle(upVec, angle);
        fadeTo('Jump_Start', 0.06, 1.4);
        playChime('mantle');
        spawnBurst(pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 0x38bdf8, 12, 2.8);
        return true;
      }
    }
  }
  return false;
}

export function triggerDodgeRoll() {
  if (!rave || !isGrounded || isDashing || isDodging || dodgeCooldown > 0 || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting || heldObject) return;
  ensureAudio();
  isWaving = false;
  isCelebrating = false;
  isLanding = false;
  isPunching = false;
  comboStep = 0;
  comboBuffered = false;
  stopUpperAction();
  setGuard(false);

  isDodging = true;
  dodgeTimer = DODGE_DURATION;
  dodgeCooldown = DODGE_COOLDOWN;

  if (moveVec.lengthSq() > 0.001) {
    dodgeDir.copy(moveVec).normalize();
  } else {
    dodgeDir.set(0, 0, 1).applyQuaternion(rave.quaternion).normalize();
  }
  const angle = Math.atan2(dodgeDir.x, dodgeDir.z);
  rave.quaternion.setFromAxisAngle(upVec, angle);
  fadeTo('Jump_Air', 0.06, 1.2);
  playChime('dodge');
  spawnBurst(rave.position.clone().add(new THREE.Vector3(0, 0.15, 0)), 0x94a3b8, 14, 3.0);
}

export function triggerJump() {
  if (!rave || isDashing || isDodging || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting) return;
  ensureAudio();
  isWaving = false;
  isCelebrating = false;
  isLanding = false;

  if (tryMantle()) return;

  if (isGrounded) {
    isGrounded = false;
    jumpsUsed = 1;
    velocityY = JUMP_VELOCITY;
    fadeTo('Jump_Start', 0.08, 1.0);
  } else if (jumpsUsed < MAX_JUMPS && actions['Frontflip']) {
    jumpsUsed = 2;
    velocityY = DOUBLE_JUMP_VELOCITY;
    fadeTo('Frontflip', 0.06, 1.25);
  }
}

export function triggerDash() {
  if (!rave || isDashing || isDodging || isMantling || dashCooldown > 0 || !actions['Dash']) return;
  ensureAudio();
  isWaving = false;
  isCelebrating = false;
  isLanding = false;
  isDashing = true;
  dashTimer = DASH_DURATION;
  dashCooldown = DASH_COOLDOWN;

  if (moveVec.lengthSq() > 0.001) {
    dashDir.copy(moveVec).normalize();
  } else {
    dashDir.set(0, 0, 1).applyQuaternion(rave.quaternion).normalize();
  }
  const angle = Math.atan2(dashDir.x, dashDir.z);
  rave.quaternion.setFromAxisAngle(upVec, angle);
  fadeTo('Dash', 0.08, 1.25);
}

export function triggerPunch() {
  if (!rave || isDashing || isDodging || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting || heldObject) return;
  if (!isGrounded) {
    triggerGroundSlam();
    return;
  }
  ensureAudio();
  isWaving = false;
  isCelebrating = false;
  isLanding = false;

  if (isPunching) {
    if (comboStep < 3) comboBuffered = true;
    return;
  }

  comboStep = comboWindowTimer > 0 && comboStep < 3 ? comboStep + 1 : 1;
  comboWindowTimer = 0.65;
  isPunching = true;

  const clipName = `Punch_${comboStep}`;
  const speed = comboStep === 1 ? 1.3 : comboStep === 2 ? 1.25 : 1.1;
  startUpperAction(clipName, speed);
  playChime(`punch${comboStep}`);

  if (comboStep === 3) {
    applyCombatImpulse(1.75, 7.8, false);
  } else {
    applyCombatImpulse(1.55, 5.0, false);
  }
}

export function triggerSpinKick() {
  if (!rave || !isGrounded || isDashing || isSpinKicking || isGroundSlamming || isSlamImpacting || heldObject || !actions['Spin_Kick']) return;
  ensureAudio();
  isWaving = false;
  isCelebrating = false;
  isLanding = false;
  isPunching = false;
  comboStep = 0;
  comboBuffered = false;
  stopUpperAction();
  setGuard(false);

  isSpinKicking = true;
  fadeTo('Spin_Kick', 0.08, 1.2);
  playChime('kick');
  spawnShockwave(rave.position, 0xfbbf24, 2.1);
  applyCombatImpulse(2.2, 9.2, true);
}

export function triggerGroundSlam() {
  if (!rave || isGrounded || isDashing || isGroundSlamming || isSlamImpacting || heldObject || !actions['Ground_Slam_Dive']) return;
  ensureAudio();
  isWaving = false;
  isCelebrating = false;
  isLanding = false;
  isPunching = false;
  comboStep = 0;
  comboBuffered = false;
  stopUpperAction();
  setGuard(false);

  isGroundSlamming = true;
  velocityY = Math.min(velocityY, SLAM_DIVE_SPEED);
  fadeTo('Ground_Slam_Dive', 0.08, 1.2);
  playChime('kick');
}

export function setGuard(active) {
  if (!rave) return;
  const nextGuard = Boolean(active) && !heldObject && !isDashing && !isSpinKicking && !isGroundSlamming && !isSlamImpacting;
  if (nextGuard === isGuarding) return;
  isGuarding = nextGuard;
  if (energyShield) energyShield.visible = isGuarding;

  if (isGuarding) {
    ensureAudio();
    isWaving = false;
    isCelebrating = false;
    isPunching = false;
    comboStep = 0;
    comboBuffered = false;
    startUpperAction('Guard', 1.0);
    playChime('shield');
  } else if (!isPunching) {
    stopUpperAction();
  }
}

export function launchPlayer(vy, { resetDoubleJump = true, sound = 'launch' } = {}) {
  if (!rave) return;
  ensureAudio();
  isWaving = false;
  isCelebrating = false;
  isLanding = false;
  isDashing = false;
  dashTimer = 0;
  isDodging = false;
  dodgeTimer = 0;
  isMantling = false;
  isGroundSlamming = false;
  isSlamImpacting = false;
  isGrounded = false;
  velocityY = vy;
  if (resetDoubleJump) jumpsUsed = 1;
  fadeTo('Jump_Start', 0.06, 1.25);
  if (sound) playChime(sound);
}

// --- Collision helpers ---
export function getSupportHeight(x, z, currentY, worldInstance = null) {
  let highest = worldInstance?.baseFloorY !== undefined ? worldInstance.baseFloorY : 0.0;
  const footMargin = 0.22;

  // Central Deposit Beacon dais (Arena Prototype only, radius ~1.62, top y = 0.18)
  if (
    (!worldInstance || worldInstance.id === 'arena') &&
    Math.hypot(x, z) <= 1.62 &&
    0.18 <= currentY + MAX_STEP_HEIGHT &&
    0.18 > highest
  ) {
    highest = 0.18;
  }

  for (const box of boxColliders) {
    if (
      x >= box.minX - footMargin &&
      x <= box.maxX + footMargin &&
      z >= box.minZ - footMargin &&
      z <= box.maxZ + footMargin
    ) {
      if (box.maxY <= currentY + MAX_STEP_HEIGHT && box.maxY > highest) {
        highest = box.maxY;
      }
    }
  }

  // Cylinder colliders & circular dais/platforms
  for (const cyl of cylinderColliders) {
    const dx = x - cyl.x;
    const dz = z - cyl.z;
    const maxR = cyl.radius + footMargin;
    if (dx * dx + dz * dz <= maxR * maxR) {
      if (cyl.maxY <= currentY + MAX_STEP_HEIGHT && cyl.maxY > highest) {
        highest = cyl.maxY;
      }
    }
  }

  // Dynamic Physics Crates (0.72 x 0.72 x 0.72)
  for (const crate of physicsCrates) {
    if (crate.userData.isHeld) continue;
    const half = 0.36;
    const topY = crate.position.y + half;
    if (
      x >= crate.position.x - half - footMargin &&
      x <= crate.position.x + half + footMargin &&
      z >= crate.position.z - half - footMargin &&
      z <= crate.position.z + half + footMargin
    ) {
      if (topY <= currentY + MAX_STEP_HEIGHT && topY > highest) {
        highest = topY;
      }
    }
  }

  for (const ramp of rampColliders) {
    if (x >= ramp.minX - footMargin && x <= ramp.maxX + footMargin) {
      const zMin = Math.min(ramp.zStart, ramp.zEnd) - 0.15;
      const zMax = Math.max(ramp.zStart, ramp.zEnd) + 0.15;
      if (z >= zMin && z <= zMax) {
        const t = THREE.MathUtils.clamp((z - ramp.zStart) / (ramp.zEnd - ramp.zStart), 0, 1);
        const ry = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, t);
        if (ry <= currentY + 0.42 && ry > highest) {
          highest = ry;
        }
      }
    }
  }

  return highest;
}

export function resolveHorizontalCollisions(pos) {
  const playerH = PLAYER_HEIGHT;

  // Cylinder colliders (10 perimeter pillars + Central Beacon core column)
  for (const cyl of cylinderColliders) {
    if (pos.y >= cyl.maxY - MAX_STEP_HEIGHT || pos.y + playerH <= cyl.minY + 0.05) continue;
    const dx = pos.x - cyl.x;
    const dz = pos.z - cyl.z;
    const dist = Math.hypot(dx, dz);
    const minDist = cyl.radius + PLAYER_RADIUS;
    if (dist < minDist) {
      if (dist > 1e-5) {
        pos.x = cyl.x + (dx / dist) * minDist;
        pos.z = cyl.z + (dz / dist) * minDist;
      } else {
        pos.z = cyl.z + minDist;
      }
    }
  }

  // Light throwable mini-cubes (physical nudge + separation)
  for (const cube of throwableCubes) {
    if (cube.userData.isHeld || (cube.userData.throwCooldown && cube.userData.throwCooldown > 0)) continue;
    // Don't nudge airborne / fast-flying projectiles with ground walking separation
    if (Math.abs(cube.userData.vel.y) > 0.8 || Math.hypot(cube.userData.vel.x, cube.userData.vel.z) > 1.2) continue;
    const halfH = cube.userData.halfHeight || 0.14;
    if (pos.y >= cube.position.y + halfH || pos.y + playerH <= cube.position.y - halfH) continue;
    const dx = pos.x - cube.position.x;
    const dz = pos.z - cube.position.z;
    const dist = Math.hypot(dx, dz);
    const minDist = PLAYER_RADIUS + (cube.userData.radius || 0.20);
    if (dist < minDist && dist > 1e-5) {
      const nx = dx / dist;
      const nz = dz / dist;
      const push = minDist - dist;
      cube.position.x -= nx * push * 0.7;
      cube.position.z -= nz * push * 0.7;
      pos.x += nx * push * 0.3;
      pos.z += nz * push * 0.3;
      cube.userData.vel.x -= nx * 2.2;
      cube.userData.vel.z -= nz * 2.2;
    }
  }
  const allBoxes = [...boxColliders];
  for (const crate of physicsCrates) {
    if (crate.userData.isHeld || (crate.userData.throwCooldown && crate.userData.throwCooldown > 0)) continue;
    if (Math.abs(crate.userData.vel.y) > 0.8 || Math.hypot(crate.userData.vel.x, crate.userData.vel.z) > 1.2) continue;
    const half = 0.36;
    allBoxes.push({
      minX: crate.position.x - half,
      maxX: crate.position.x + half,
      minY: crate.position.y - half,
      maxY: crate.position.y + half,
      minZ: crate.position.z - half,
      maxZ: crate.position.z + half,
    });
  }

  // Prevent sliding through ramps from sides or back
  for (const ramp of rampColliders) {
    const zMin = Math.min(ramp.zStart, ramp.zEnd);
    const zMax = Math.max(ramp.zStart, ramp.zEnd);
    const clampedZ = THREE.MathUtils.clamp(pos.z, zMin, zMax);
    const t = THREE.MathUtils.clamp((clampedZ - ramp.zStart) / (ramp.zEnd - ramp.zStart), 0, 1);
    const ry = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, t);
    if (pos.y < ry - 0.18 && pos.y + playerH > 0.02) {
      allBoxes.push({
        minX: ramp.minX,
        maxX: ramp.maxX,
        minY: 0,
        maxY: Math.max(ry, 0.25),
        minZ: zMin,
        maxZ: zMax,
      });
    }
  }

  for (const box of allBoxes) {
    if (pos.y >= box.maxY - MAX_STEP_HEIGHT || pos.y + playerH <= box.minY + 0.05) {
      continue;
    }
    const closestX = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
    const closestZ = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = PLAYER_RADIUS - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        const penL = pos.x - box.minX;
        const penR = box.maxX - pos.x;
        const penF = pos.z - box.minZ;
        const penB = box.maxZ - pos.z;
        const minPen = Math.min(penL, penR, penF, penB);
        if (minPen === penL) pos.x = box.minX - PLAYER_RADIUS;
        else if (minPen === penR) pos.x = box.maxX + PLAYER_RADIUS;
        else if (minPen === penF) pos.z = box.minZ - PLAYER_RADIUS;
        else pos.z = box.maxZ + PLAYER_RADIUS;
      }
    }
  }
}

// --- Dynamic Object Collisions (Crates & Mini-Cubes vs World & Each Other) ---
export function resolveDynamicObjectCollisions(obj) {
  if (obj.userData.isHeld) return;
  const r = obj.userData.radius || 0.36;
  const halfH = obj.userData.halfHeight || 0.36;
  const pos = obj.position;
  const vel = obj.userData.vel;

  // vs Cylinder colliders (pillars + central beacon)
  for (const cyl of cylinderColliders) {
    if (pos.y - halfH >= cyl.maxY - 0.05 || pos.y + halfH <= cyl.minY + 0.02) continue;
    const dx = pos.x - cyl.x;
    const dz = pos.z - cyl.z;
    const dist = Math.hypot(dx, dz);
    const minDist = cyl.radius + r;
    if (dist < minDist && dist > 1e-5) {
      const nx = dx / dist;
      const nz = dz / dist;
      pos.x = cyl.x + nx * minDist;
      pos.z = cyl.z + nz * minDist;
      const vn = vel.x * nx + vel.z * nz;
      if (vn < 0) {
        vel.x -= 1.45 * vn * nx;
        vel.z -= 1.45 * vn * nz;
      }
    }
  }

  // vs Static AABB boxColliders (platforms, walls, crouch archway, static crates)
  for (const box of boxColliders) {
    if (pos.y - halfH >= box.maxY - 0.08 || pos.y + halfH <= box.minY + 0.02) continue;
    const cx = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
    const cz = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < r * r) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        pos.x += nx * (r - dist);
        pos.z += nz * (r - dist);
        const vn = vel.x * nx + vel.z * nz;
        if (vn < 0) {
          vel.x -= 1.4 * vn * nx;
          vel.z -= 1.4 * vn * nz;
        }
      } else {
        pos.z = box.maxZ + r;
      }
    }
  }

  // vs Other dynamic objects (crates & mini-cubes)
  for (const other of [...physicsCrates, ...throwableCubes]) {
    if (other === obj || other.userData.isHeld) continue;
    const oh = other.userData.halfHeight || 0.36;
    if (Math.abs(pos.y - other.position.y) >= halfH + oh) continue;
    const dx = pos.x - other.position.x;
    const dz = pos.z - other.position.z;
    const dist = Math.hypot(dx, dz);
    const minDist = r + (other.userData.radius || 0.36);
    if (dist < minDist && dist > 1e-5) {
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;
      pos.x += nx * overlap * 0.5;
      pos.z += nz * overlap * 0.5;
      other.position.x -= nx * overlap * 0.5;
      other.position.z -= nz * overlap * 0.5;

      const rvx = vel.x - other.userData.vel.x;
      const rvz = vel.z - other.userData.vel.z;
      const vn = rvx * nx + rvz * nz;
      if (vn < 0) {
        const j = -0.75 * vn;
        vel.x += j * nx;
        vel.z += j * nz;
        other.userData.vel.x -= j * nx;
        other.userData.vel.z -= j * nz;
      }
    }
  }
}

// --- Update upper-body blend (call every frame) ---
export function updateUpperBody(dt) {
  const wantUpper = isPunching || isGuarding;
  if (wantUpper) {
    upperBlend = Math.min(1, upperBlend + dt * 14);
  } else {
    upperBlend = Math.max(0, upperBlend - dt * 8);
    if (upperBlend === 0 && activeUpperAction) {
      activeUpperAction.stop();
      activeUpperAction = null;
    }
  }

  if (upperMixer && upperBlend > 0 && upperBoneNodes.length > 0) {
    for (let i = 0; i < upperBoneNodes.length; i++) {
      locoQuats[i].copy(upperBoneNodes[i].quaternion);
    }
    upperMixer.update(dt);
    for (let i = 0; i < upperBoneNodes.length; i++) {
      tmpUpperQuat.copy(upperBoneNodes[i].quaternion);
      upperBoneNodes[i].quaternion.copy(locoQuats[i]).slerp(tmpUpperQuat, upperBlend);
    }
  }
}

export function updateMixer(dt) {
  if (mixer) mixer.update(dt);
}

// --- Phase 3D: Object Manipulation & 3D Angry Birds Slingshot Throwing ---
export function startSlingshotAim() {
  if (!heldObject || !rave || isDashing || isDodging || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting) return false;
  isSlingshotAiming = true;
  throwPower = 0.55;
  aimYawOffset = 0;
  return true;
}

export function updateSlingshotDrag(dx, dy, camera) {
  if (!isSlingshotAiming || !rave || !heldObject) return;
  const pullMag = Math.hypot(dx, dy);
  throwPower = THREE.MathUtils.clamp(0.20 + (pullMag / 180) * 0.80, 0.20, 1.0);

  if (pullMag > 8) {
    // Screen-space slingshot pullback: pulling down-left shoots forward-right
    const camFwd = new THREE.Vector3();
    camera.getWorldDirection(camFwd);
    camFwd.y = 0;
    if (camFwd.lengthSq() < 1e-5) camFwd.set(0, 0, -1);
    camFwd.normalize();
    const camRight = new THREE.Vector3().crossVectors(camFwd, upVec).normalize();

    const shotHoriz = new THREE.Vector3()
      .addScaledVector(camRight, -dx)
      .addScaledVector(camFwd, dy);
    if (shotHoriz.lengthSq() > 1e-5) {
      shotHoriz.normalize();
      const raveFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rave.quaternion);
      raveFwd.y = 0;
      if (raveFwd.lengthSq() < 1e-5) raveFwd.set(0, 0, 1);
      raveFwd.normalize();
      const raveRight = new THREE.Vector3().crossVectors(raveFwd, upVec).normalize();

      // Signed angle relative to Rave's forward, strictly clamped to [-90 deg, +90 deg] (front 180 FOV)
      const fwdDot = THREE.MathUtils.clamp(shotHoriz.dot(raveFwd), -1, 1);
      const rightDot = shotHoriz.dot(raveRight);
      const rawAngle = Math.atan2(rightDot, fwdDot);
      aimYawOffset = THREE.MathUtils.clamp(rawAngle, -Math.PI * 0.5, Math.PI * 0.5);
    }
  }
}

export function adjustAimPitch(deltaRad) {
  aimPitchAngle = THREE.MathUtils.clamp(aimPitchAngle + deltaRad, MIN_AIM_PITCH, MAX_AIM_PITCH);
}

export function cancelSlingshotAim() {
  isSlingshotAiming = false;
  throwPower = 0.55;
  aimYawOffset = 0;
}

export function computeThrowVelocity(isHeavy, power = throwPower, yawOffset = aimYawOffset, pitch = aimPitchAngle) {
  if (!rave) return new THREE.Vector3(0, 4, 8);
  // Strictly forward 180-degree hemisphere relative to Rave's facing (+Z local)
  const clampedYaw = THREE.MathUtils.clamp(yawOffset, -Math.PI * 0.5, Math.PI * 0.5);
  const clampedPitch = THREE.MathUtils.clamp(pitch, MIN_AIM_PITCH, MAX_AIM_PITCH);

  const horizDir = new THREE.Vector3(0, 0, 1).applyQuaternion(rave.quaternion);
  horizDir.y = 0;
  if (horizDir.lengthSq() < 1e-5) horizDir.set(0, 0, 1);
  horizDir.normalize();
  horizDir.applyAxisAngle(upVec, -clampedYaw);

  const cosP = Math.cos(clampedPitch);
  const sinP = Math.sin(clampedPitch);
  const dir = new THREE.Vector3(horizDir.x * cosP, sinP, horizDir.z * cosP).normalize();

  const baseSpeed = isHeavy ? THROW_HEAVY_SPEED : THROW_LIGHT_SPEED;
  const maxSpeed  = isHeavy ? THROW_HEAVY_MAX_SPEED : THROW_LIGHT_MAX_SPEED;
  const speed     = THREE.MathUtils.lerp(baseSpeed, maxSpeed, THREE.MathUtils.clamp(power, 0.15, 1.0));
  const vel = dir.multiplyScalar(speed);
  vel.addScaledVector(moveVec, 0.8);
  return vel;
}

function throwHeldObject(power = throwPower, yawOffset = aimYawOffset, pitch = aimPitchAngle) {
  if (!heldObject) return;
  const thrown = heldObject;
  const worldPos = new THREE.Vector3();
  thrown.getWorldPosition(worldPos);
  if (thrown.parent) thrown.parent.remove(thrown);
  scene.add(thrown);
  thrown.position.copy(worldPos);
  thrown.rotation.set(0, rave.rotation.y, 0);
  thrown.userData.isHeld = false;
  thrown.userData.throwCooldown = 0.5; // Immunity from thrower body collision while clearing launch radius
  thrown.userData.vel.copy(computeThrowVelocity(thrown.userData.isHeavy, power, yawOffset, pitch));
  thrown.userData.angVel = (Math.random() - 0.5) * (5.0 + power * 6.0);
  playChime(thrown.userData.isHeavy ? 'throwHeavy' : 'throwLight');
  spawnBurst(worldPos, power > 0.65 ? 0xfbbf24 : (thrown.userData.isHeavy ? 0x22d3ee : 0xfbbf24), 12 + Math.round(power * 10), 3.0 + power * 2.0);
  heldObject = null;
  isSlingshotAiming = false;
  throwPower = 0.55;
  aimYawOffset = 0;
  if (trajectoryLine) trajectoryLine.visible = false;
  if (slingshotLine) slingshotLine.visible = false;
  if (aimReticle) aimReticle.visible = false;
  for (const b of trajectoryBeads) b.visible = false;
  if (throwObserver) {
    throwObserver(thrown, { power, yawOffset, pitch });
  }
}

export function releaseSlingshotThrow() {
  if (!isSlingshotAiming) return;
  const p = throwPower;
  const y = aimYawOffset;
  const pitch = aimPitchAngle;
  isSlingshotAiming = false;
  throwHeldObject(p, y, pitch);
}

export function triggerInteractOrThrow() {
  if (!rave || isDashing || isDodging || isMantling || isSpinKicking || isGroundSlamming || isSlamImpacting) return;
  ensureAudio();

  if (heldObject) {
    throwHeldObject(throwPower, aimYawOffset, aimPitchAngle);
    return;
  }

  // Find nearest pickable object (prefer light mini-cubes, then heavy physics crates)
  let best = null;
  let bestDist = Infinity;
  const raveCenter = rave.position;

  for (const cube of throwableCubes) {
    if (cube.userData.isHeld || cube.userData.locked) continue;
    const d = Math.hypot(cube.position.x - raveCenter.x, cube.position.z - raveCenter.z);
    if (d < 1.5 && Math.abs(cube.position.y - raveCenter.y) < 1.4 && d < bestDist) {
      best = cube;
      bestDist = d;
    }
  }
  if (!best) {
    for (const crate of physicsCrates) {
      if (crate.userData.isHeld || crate.userData.locked) continue;
      const d = Math.hypot(crate.position.x - raveCenter.x, crate.position.z - raveCenter.z);
      if (d < 1.65 && Math.abs(crate.position.y - raveCenter.y) < 1.5 && d < bestDist) {
        best = crate;
        bestDist = d;
      }
    }
  }

  if (!best) return;

  isWaving = false;
  isCelebrating = false;
  isPunching = false;
  comboStep = 0;
  comboBuffered = false;
  setGuard(false);

  best.userData.isHeld = true;
  best.userData.vel.set(0, 0, 0);
  best.userData.angVel = 0;
  if (best.parent) best.parent.remove(best);

  const socket = best.userData.isHeavy ? chestSocket : handRSocket;
  if (socket) {
    socket.add(best);
    best.position.set(0, 0, 0);
    best.rotation.set(0, 0, 0);
  } else {
    rave.add(best);
    best.position.set(0, 0.72, 0.48);
  }
  heldObject = best;
  playChime('pickupObj');
}

const ARC_POINTS = 64;
const ARC_DT = 0.035;
const tmpArcColor = new THREE.Color();
const tmpHitNormal = new THREE.Vector3(0, 1, 0);
const tmpReticleQuat = new THREE.Quaternion();

function testArcCollision(x, y, z, prevX, prevY, prevZ, r, normalOut) {
  // 1. Floor
  if (y <= r) {
    normalOut.set(0, 1, 0);
    return true;
  }

  // 2. Ramps
  for (const ramp of rampColliders) {
    const zMin = Math.min(ramp.zStart, ramp.zEnd) - r;
    const zMax = Math.max(ramp.zStart, ramp.zEnd) + r;
    if (x >= ramp.minX - r && x <= ramp.maxX + r && z >= zMin && z <= zMax) {
      const t = THREE.MathUtils.clamp((z - ramp.zStart) / (ramp.zEnd - ramp.zStart), 0, 1);
      const ry = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, t);
      if (y <= ry + r && prevY >= ry - 0.15) {
        normalOut.set(0, 1, 0);
        return true;
      }
    }
  }

  // 3. Static AABB boxColliders
  for (const box of boxColliders) {
    if (
      x >= box.minX - r && x <= box.maxX + r &&
      y >= box.minY - r && y <= box.maxY + r &&
      z >= box.minZ - r && z <= box.maxZ + r
    ) {
      if (prevY >= box.maxY + r - 0.08) {
        normalOut.set(0, 1, 0);
      } else if (prevX < box.minX - r + 0.05) {
        normalOut.set(-1, 0, 0);
      } else if (prevX > box.maxX + r - 0.05) {
        normalOut.set(1, 0, 0);
      } else if (prevZ < box.minZ - r + 0.05) {
        normalOut.set(0, 0, -1);
      } else if (prevZ > box.maxZ + r - 0.05) {
        normalOut.set(0, 0, 1);
      } else {
        normalOut.set(0, 1, 0);
      }
      return true;
    }
  }

  // 4. Cylinder colliders (pillars & beacon)
  for (const cyl of cylinderColliders) {
    if (y >= cyl.minY - r && y <= cyl.maxY + r) {
      const dx = x - cyl.x;
      const dz = z - cyl.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= cyl.radius + r) {
        if (prevY >= cyl.maxY + r - 0.08) {
          normalOut.set(0, 1, 0);
        } else if (dist > 1e-4) {
          normalOut.set(dx / dist, 0, dz / dist);
        } else {
          normalOut.set(0, 1, 0);
        }
        return true;
      }
    }
  }

  // 5. Dynamic crates & throwable cubes
  for (const other of [...physicsCrates, ...throwableCubes]) {
    if (other === heldObject || other.userData.isHeld) continue;
    const or = other.userData.radius || 0.36;
    const oh = other.userData.halfHeight || 0.36;
    const ox = other.position.x;
    const oy = other.position.y;
    const oz = other.position.z;
    if (
      Math.abs(x - ox) <= or + r &&
      Math.abs(y - oy) <= oh + r &&
      Math.abs(z - oz) <= or + r
    ) {
      if (prevY >= oy + oh + r - 0.08) {
        normalOut.set(0, 1, 0);
      } else {
        const dx = x - ox;
        const dz = z - oz;
        const d = Math.hypot(dx, dz) || 1;
        normalOut.set(dx / d, 0, dz / d);
      }
      return true;
    }
  }

  return false;
}

export function updateTrajectoryArc(elapsed = 0) {
  if (!trajectoryLine) return;
  if (!heldObject || !rave) {
    trajectoryLine.visible = false;
    if (slingshotLine) slingshotLine.visible = false;
    if (aimReticle) aimReticle.visible = false;
    for (const b of trajectoryBeads) b.visible = false;
    return;
  }
  const p0 = new THREE.Vector3();
  heldObject.getWorldPosition(p0);
  const v0 = computeThrowVelocity(heldObject.userData.isHeavy, throwPower, aimYawOffset, aimPitchAngle);
  const objRadius = heldObject.userData.radius || (heldObject.userData.isHeavy ? 0.36 : 0.22);

  const posAttr = trajectoryLine.geometry.getAttribute('position');
  const count = posAttr.count;
  let stopped = false;
  let hitStep = count - 1;
  let hitX = p0.x, hitY = p0.y, hitZ = p0.z;
  let prevX = p0.x, prevY = p0.y, prevZ = p0.z;
  tmpHitNormal.set(0, 1, 0);

  for (let i = 0; i < count; i++) {
    if (stopped) {
      posAttr.setXYZ(i, hitX, hitY, hitZ);
      continue;
    }
    const t = i * ARC_DT;
    const x = p0.x + v0.x * t;
    const y = p0.y + v0.y * t + 0.5 * GRAVITY * t * t;
    const z = p0.z + v0.z * t;

    if (i > 0 && testArcCollision(x, y, z, prevX, prevY, prevZ, objRadius, tmpHitNormal)) {
      let lo = 0, hi = 1;
      for (let step = 0; step < 4; step++) {
        const mid = (lo + hi) * 0.5;
        const mx = THREE.MathUtils.lerp(prevX, x, mid);
        const my = THREE.MathUtils.lerp(prevY, y, mid);
        const mz = THREE.MathUtils.lerp(prevZ, z, mid);
        if (testArcCollision(mx, my, mz, prevX, prevY, prevZ, objRadius, tmpHitNormal)) {
          hi = mid;
        } else {
          lo = mid;
        }
      }
      hitX = THREE.MathUtils.lerp(prevX, x, lo);
      hitY = THREE.MathUtils.lerp(prevY, y, lo);
      hitZ = THREE.MathUtils.lerp(prevZ, z, lo);
      posAttr.setXYZ(i, hitX, hitY, hitZ);
      hitStep = i;
      stopped = true;
    } else {
      posAttr.setXYZ(i, x, y, z);
      prevX = x;
      prevY = y;
      prevZ = z;
      hitX = x;
      hitY = y;
      hitZ = z;
    }
  }

  posAttr.needsUpdate = true;
  trajectoryLine.computeLineDistances();
  trajectoryLine.visible = true;

  // Color shift cyan -> amber -> orange-red with power
  tmpArcColor.setHex(0x38bdf8).lerp(new THREE.Color(0xfbbf24), throwPower);
  if (throwPower > 0.75) {
    tmpArcColor.lerp(new THREE.Color(0xf97316), (throwPower - 0.75) * 4.0);
  }
  trajectoryLine.material.color.copy(tmpArcColor);
  trajectoryLine.material.opacity = isSlingshotAiming ? 0.85 : 0.48;

  // Angry Birds style trajectory beads spaced evenly along the active arc
  for (let b = 0; b < trajectoryBeads.length; b++) {
    const bead = trajectoryBeads[b];
    const frac = (b + 1) / (trajectoryBeads.length + 1);
    const idxFloat = frac * hitStep;
    const idx0 = Math.min(hitStep, Math.floor(idxFloat));
    const idx1 = Math.min(hitStep, idx0 + 1);
    const alpha = idxFloat - idx0;
    bead.position.set(
      THREE.MathUtils.lerp(posAttr.getX(idx0), posAttr.getX(idx1), alpha),
      THREE.MathUtils.lerp(posAttr.getY(idx0), posAttr.getY(idx1), alpha),
      THREE.MathUtils.lerp(posAttr.getZ(idx0), posAttr.getZ(idx1), alpha)
    );
    const s = (1.15 - frac * 0.55) * (isSlingshotAiming ? 1.15 : 0.85);
    bead.scale.setScalar(s);
    bead.material.color.copy(tmpArcColor);
    bead.material.opacity = isSlingshotAiming ? 0.92 : 0.55;
    bead.visible = hitStep > 1;
  }

  // 3D Slingshot pullback band behind the held object when dragging
  if (slingshotLine) {
    if (isSlingshotAiming) {
      const bandAttr = slingshotLine.geometry.getAttribute('position');
      const vDir = v0.clone().normalize();
      const pullLen = 0.25 + throwPower * 0.95;
      bandAttr.setXYZ(0, p0.x, p0.y, p0.z);
      bandAttr.setXYZ(1, p0.x - vDir.x * pullLen, p0.y - vDir.y * pullLen * 0.5, p0.z - vDir.z * pullLen);
      bandAttr.needsUpdate = true;
      slingshotLine.material.color.copy(tmpArcColor);
      slingshotLine.visible = true;
    } else {
      slingshotLine.visible = false;
    }
  }

  // Update 3D landing reticle
  if (aimReticle) {
    aimReticle.visible = stopped;
    if (stopped) {
      aimReticle.position.set(
        hitX + tmpHitNormal.x * 0.03,
        hitY + tmpHitNormal.y * 0.03,
        hitZ + tmpHitNormal.z * 0.03
      );
      tmpReticleQuat.setFromUnitVectors(upVec, tmpHitNormal);
      aimReticle.quaternion.copy(tmpReticleQuat);
      const pulse = 1.0 + Math.sin(elapsed * 8.0) * 0.08 + throwPower * 0.22;
      aimReticle.scale.setScalar(pulse);
      if (aimReticleRing) aimReticleRing.material.color.copy(tmpArcColor);
      if (aimReticleDot) aimReticleDot.material.color.copy(tmpArcColor);
    }
  }
}

// --- Phase 3B & 3D Procedural Pose Layer ---
export function updateProceduralPose(dt) {
  if (!rave || !visualRoot) return;

  if (isDodging) {
    const p = THREE.MathUtils.clamp(1 - dodgeTimer / DODGE_DURATION, 0, 1);
    const angle = p * Math.PI * 2;
    visualRoot.position.set(0, 0.55 - 0.55 * Math.cos(angle), -0.55 * Math.sin(angle));
    visualRoot.rotation.set(angle, 0, 0);
  } else {
    visualRoot.position.set(0, 0, 0);
    visualRoot.rotation.set(0, 0, 0);
  }

  // Two-handed heavy carry arm pose
  if (heldObject && heldObject.userData.isHeavy && !isPunching && !isGuarding) {
    if (bones['UpperArmL']) {
      tmpEuler.set(-0.85, 0, -0.35);
      tmpProcQuat.setFromEuler(tmpEuler);
      bones['UpperArmL'].quaternion.slerp(tmpProcQuat, 0.85);
    }
    if (bones['UpperArmR']) {
      tmpEuler.set(-0.85, 0, 0.35);
      tmpProcQuat.setFromEuler(tmpEuler);
      bones['UpperArmR'].quaternion.slerp(tmpProcQuat, 0.85);
    }
    if (bones['ForearmL']) {
      tmpEuler.set(-0.65, 0, 0.25);
      tmpProcQuat.setFromEuler(tmpEuler);
      bones['ForearmL'].quaternion.slerp(tmpProcQuat, 0.85);
    }
    if (bones['ForearmR']) {
      tmpEuler.set(-0.65, 0, -0.25);
      tmpProcQuat.setFromEuler(tmpEuler);
      bones['ForearmR'].quaternion.slerp(tmpProcQuat, 0.85);
    }
  }
}

// --- Dynamic Physics Objects (Crates & Throwable Mini-Cubes) ---
export function updateDynamicObjects(dt, worldInstance) {
  for (const obj of [...physicsCrates, ...throwableCubes]) {
    if (obj.userData.throwCooldown > 0) {
      obj.userData.throwCooldown = Math.max(0, obj.userData.throwCooldown - dt);
    }
    if (obj.userData.isHeld) continue;
    const halfH = obj.userData.halfHeight || 0.36;
    const support = getSupportHeight(obj.position.x, obj.position.z, obj.position.y - halfH, worldInstance) + halfH;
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

      if (worldInstance && worldInstance.clampDynamicObject) {
        worldInstance.clampDynamicObject(obj);
      }
    }
  }
}

// --- Player Simulation Step ---
export function updatePlayer(dt, elapsed, input, camera, worldInstance) {
  updateMixer(dt);
  updateUpperBody(dt);
  updateProceduralPose(dt);
  updateTrajectoryArc(elapsed);

  // Combo window decay
  if (comboWindowTimer > 0) {
    comboWindowTimer = Math.max(0, comboWindowTimer - dt);
    if (comboWindowTimer === 0 && !isPunching) {
      comboStep = 0;
    }
  }

  // Energy shield pulse
  if (energyShield && energyShield.visible) {
    const pulse = 0.96 + Math.sin(elapsed * 10.0) * 0.04;
    energyShield.scale.setScalar(pulse);
  }

  // Camera shake timer decay
  if (cameraShakeTimer > 0) {
    cameraShakeTimer = Math.max(0, cameraShakeTimer - dt);
  }

  if (!rave) return;

  if (dashCooldown > 0) dashCooldown = Math.max(0, dashCooldown - dt);
  if (dodgeCooldown > 0) dodgeCooldown = Math.max(0, dodgeCooldown - dt);

  const forward   = input?.forward || 0;
  const strafe    = input?.strafe || 0;
  const moving    = forward !== 0 || strafe !== 0;
  const sprinting = Boolean(input?.sprinting);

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
    mantleTimer += dt;
    const t = Math.min(1, mantleTimer / MANTLE_DURATION);
    rave.position.lerpVectors(mantleStart, mantleEnd, t);
    rave.position.y += Math.sin(t * Math.PI) * 0.22;
    if (t >= 1) {
      rave.position.copy(mantleEnd);
      isMantling = false;
      isGrounded = true;
      jumpsUsed = 0;
      velocityY = 0;
    }
  } else if (isDodging) {
    dodgeTimer -= dt;
    rave.position.addScaledVector(dodgeDir, DODGE_SPEED * dt);
    if (dodgeTimer <= 0) {
      isDodging = false;
      spawnBurst(rave.position.clone().add(new THREE.Vector3(0, 0.15, 0)), 0x94a3b8, 10, 2.5);
    }
  } else if (isDashing) {
    dashTimer -= dt;
    rave.position.addScaledVector(dashDir, DASH_SPEED * dt);
    if (dashTimer <= 0) {
      isDashing = false;
    }
  } else if (moving && !isSpinKicking && !isGroundSlamming && !isSlamImpacting) {
    if (isWaving)      isWaving = false;
    if (isCelebrating) isCelebrating = false;
    if (isLanding)     isLanding = false;

    let baseSpeed = isGuarding ? 1.6 : sprinting ? 4.6 : 2.5;
    if (heldObject && heldObject.userData.isHeavy) baseSpeed *= 0.72;
    const speed = isGrounded ? baseSpeed : baseSpeed * 0.85;
    rave.position.addScaledVector(moveVec, speed * dt);

    const angle = Math.atan2(moveVec.x, moveVec.z);
    targetQuat.setFromAxisAngle(upVec, angle);
    rave.quaternion.slerp(targetQuat, Math.min(1, dt * 10));
  }

  if (!isMantling) {
    resolveHorizontalCollisions(rave.position);
  }

  const supportY = getSupportHeight(rave.position.x, rave.position.z, rave.position.y, worldInstance);

  if (isMantling) {
    // Position is driven by mantle interpolation
  } else if (isGrounded) {
    if (supportY >= rave.position.y - MAX_STEP_HEIGHT) {
      rave.position.y = supportY;
    } else {
      isGrounded = false;
      velocityY = 0;
    }
  } else {
    velocityY += GRAVITY * dt;
    rave.position.y += velocityY * dt;

    // Ceiling bonk
    if (velocityY > 0) {
      for (const box of boxColliders) {
        if (
          rave.position.x >= box.minX - 0.2 &&
          rave.position.x <= box.maxX + 0.2 &&
          rave.position.z >= box.minZ - 0.2 &&
          rave.position.z <= box.maxZ + 0.2 &&
          rave.position.y + PLAYER_HEIGHT > box.minY &&
          rave.position.y < box.minY
        ) {
          rave.position.y = box.minY - PLAYER_HEIGHT;
          velocityY = 0;
        }
      }
    }

    if (velocityY <= 0 && rave.position.y <= supportY) {
      rave.position.y = supportY;
      velocityY = 0;
      isGrounded = true;
      jumpsUsed = 0;
      if (isGroundSlamming) {
        isGroundSlamming = false;
        isSlamImpacting = true;
        cameraShakeTimer = 0.30;
        cameraShakeIntensity = 0.22;
        fadeTo('Ground_Slam_Impact', 0.05, 1.15);
        playChime('slam');
        spawnShockwave(rave.position, 0x22d3ee, 3.6);
        spawnBurst(rave.position.clone().add(new THREE.Vector3(0, 0.2, 0)), 0xffc400, 26, 5.5);
        applyCombatImpulse(3.2, 11.5, true);
      } else if (!isDashing && !moving) {
        isLanding = true;
        fadeTo('Jump_Land', 0.08, 1.0);
      }
    }
  }

  // World boundary
  if (worldInstance && worldInstance.clampPosition) {
    worldInstance.clampPosition(rave.position);
  }

  // Animation state selection
  if (isMantling) {
    animStateLabel = 'Mantle';
  } else if (isDodging) {
    animStateLabel = 'Dodge_Roll';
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
}

// --- GLTF Loader ---
export function loadRave(callbacks = {}) {
  const opts = typeof callbacks === 'function' ? { onLoaded: callbacks } : (callbacks || {});
  const { onLoaded, onProgress, onError } = opts;
  const loader = new GLTFLoader();
  loader.load(
    './assets/models/Rave_Rigged.glb?v=10',
    (gltf) => {
      visualRoot = gltf.scene;
      rave = new THREE.Group();
      rave.add(visualRoot);

      upperBoneNodes.length = 0;
      locoQuats.length = 0;
      for (const k of Object.keys(bones)) delete bones[k];

      visualRoot.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
        if (child.isBone) {
          const cleanName = child.name.replace(/\./g, '');
          bones[cleanName] = child;
          if (UPPER_BODY_BONES.has(cleanName)) {
            upperBoneNodes.push(child);
            locoQuats.push(new THREE.Quaternion());
          }
        }
      });

      // Phase 3D: Bone sockets for 1-handed (HandR) & 2-handed (Chest) carry
      handRSocket = new THREE.Group();
      handRSocket.position.set(0, 0.10, 0.05);
      if (bones['HandR']) {
        bones['HandR'].add(handRSocket);
      } else {
        visualRoot.add(handRSocket);
      }

      chestSocket = new THREE.Group();
      chestSocket.position.set(0, 0.72, 0.56);
      rave.add(chestSocket);

      // Phase 3D: Throw trajectory preview line (40-point obstacle-aware arc)
      const arcGeo = new THREE.BufferGeometry();
      arcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARC_POINTS * 3), 3));
      const arcMat = new THREE.LineDashedMaterial({
        color: 0x38bdf8,
        dashSize: 0.16,
        gapSize: 0.10,
        transparent: true,
        opacity: 0.85,
      });
      trajectoryLine = new THREE.Line(arcGeo, arcMat);
      trajectoryLine.visible = false;
      trajectoryLine.frustumCulled = false;
      scene.add(trajectoryLine);

      // Angry Birds style trajectory beads
      const beadGeo = new THREE.SphereGeometry(0.055, 10, 10);
      for (let i = 0; i < ARC_BEAD_COUNT; i++) {
        const beadMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        });
        const bead = new THREE.Mesh(beadGeo, beadMat);
        bead.visible = false;
        scene.add(bead);
        trajectoryBeads.push(bead);
      }

      // 3D Slingshot pullback tension band
      const slingGeo = new THREE.BufferGeometry();
      slingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(2 * 3), 3));
      const slingMat = new THREE.LineBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
      });
      slingshotLine = new THREE.Line(slingGeo, slingMat);
      slingshotLine.visible = false;
      slingshotLine.frustumCulled = false;
      scene.add(slingshotLine);

      // Phase 3D: 3D Landing marker / reticle at predicted impact point
      aimReticle = new THREE.Group();
      const ringGeo = new THREE.RingGeometry(0.24, 0.34, 24);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      aimReticleRing = new THREE.Mesh(ringGeo, ringMat);
      aimReticle.add(aimReticleRing);

      const dotGeo = new THREE.CircleGeometry(0.08, 16);
      dotGeo.rotateX(-Math.PI / 2);
      const dotMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      aimReticleDot = new THREE.Mesh(dotGeo, dotMat);
      aimReticle.add(aimReticleDot);
      aimReticle.visible = false;
      scene.add(aimReticle);

      rave.position.set(0, 0, 3.0);
      rave.quaternion.setFromAxisAngle(upVec, Math.PI);
      scene.add(rave);

      // Translucent cyan hexagonal Energy Shield
      const shieldGroup = new THREE.Group();
      shieldGroup.position.set(0, 0.72, 0.62);
      const shieldGeo = new THREE.CircleGeometry(0.56, 6);
      const shieldMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const shieldFace = new THREE.Mesh(shieldGeo, shieldMat);
      shieldGroup.add(shieldFace);
      const shieldWire = new THREE.LineLoop(
        new THREE.EdgesGeometry(shieldGeo),
        new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 })
      );
      shieldGroup.add(shieldWire);
      const innerHex = new THREE.LineLoop(
        new THREE.EdgesGeometry(new THREE.CircleGeometry(0.34, 6)),
        new THREE.LineBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.7 })
      );
      innerHex.position.z = 0.01;
      shieldGroup.add(innerHex);
      shieldGroup.visible = false;
      rave.add(shieldGroup);
      energyShield = shieldGroup;

      mixer = new THREE.AnimationMixer(rave);
      upperMixer = new THREE.AnimationMixer(rave);
      for (const clip of gltf.animations) {
        const act = mixer.clipAction(clip);
        actions[clip.name] = act;

        if (UPPER_MASK_CLIPS.includes(clip.name)) {
          const upperClip = filterUpperBodyClip(clip);
          const uAct = upperMixer.clipAction(upperClip);
          if (clip.name !== 'Guard') {
            uAct.setLoop(THREE.LoopOnce);
            uAct.clampWhenFinished = true;
          }
          upperActions[clip.name] = uAct;
        }
      }

      for (const name of ONE_SHOT_CLIPS) {
        if (actions[name]) {
          actions[name].setLoop(THREE.LoopOnce);
          actions[name].clampWhenFinished = true;
        }
      }

      mixer.addEventListener('finished', (e) => {
        if (e.action === actions['Wave']) {
          isWaving = false;
          if (isGrounded && !isDashing) fadeTo('Idle', 0.25);
        } else if (e.action === actions['Victory']) {
          isCelebrating = false;
          if (isGrounded && !isDashing) fadeTo('Idle', 0.25);
        } else if (e.action === actions['Jump_Start']) {
          if (!isGrounded && !isDashing && !isGroundSlamming) fadeTo('Jump_Air', 0.12, 1.0);
        } else if (e.action === actions['Frontflip']) {
          if (!isGrounded && !isDashing && !isGroundSlamming) fadeTo('Jump_Air', 0.14, 1.0);
        } else if (e.action === actions['Jump_Land']) {
          isLanding = false;
        } else if (e.action === actions['Dash']) {
          isDashing = false;
        } else if (e.action === actions['Spin_Kick']) {
          isSpinKicking = false;
          if (isGrounded && !isDashing) fadeTo('Idle', 0.18);
        } else if (e.action === actions['Ground_Slam_Impact']) {
          isSlamImpacting = false;
          if (isGrounded && !isDashing) fadeTo('Idle', 0.2);
        }
      });

      upperMixer.addEventListener('finished', (e) => {
        if (
          e.action === upperActions['Punch_1'] ||
          e.action === upperActions['Punch_2'] ||
          e.action === upperActions['Punch_3']
        ) {
          isPunching = false;
          if (comboBuffered && comboStep < 3) {
            comboBuffered = false;
            triggerPunch();
          } else if (isGuarding) {
            startUpperAction('Guard', 1.0);
          } else {
            stopUpperAction();
          }
        }
      });

      if (actions['Idle']) {
        activeAction = actions['Idle'];
        activeAction.play();
        animStateLabel = 'Idle';
      }

      if (onLoaded) onLoaded();
    },
    (xhr) => {
      if (onProgress) onProgress(xhr);
    },
    (err) => {
      if (onError) onError(err);
      console.error(err);
    }
  );
}
