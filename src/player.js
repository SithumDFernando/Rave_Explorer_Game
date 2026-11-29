// player.js — Rave model loading, animation mixers, upper-body mask, locomotion state machine,
//             collision detection, physics, and all combat/emote triggers
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene } from './scene.js';
import { ensureAudio, playChime } from './audio.js';
import { boxColliders, rampColliders, physicsCrates } from './arena.js';
import { spawnBurst, spawnShockwave } from './effects.js';

// --- DOM refs ---
const animStateEl  = document.getElementById('anim-state');
const loadingEl    = document.getElementById('loading');

// --- Constants ---
export const GRAVITY             = -18.0;
export const JUMP_VELOCITY       = 6.8;
export const DOUBLE_JUMP_VELOCITY = 6.2;
export const MAX_JUMPS           = 2;
export const DASH_SPEED          = 8.5;
export const DASH_DURATION       = 0.36;
export const DASH_COOLDOWN       = 0.75;
export const SLAM_DIVE_SPEED     = -20.0;
export const PLAYER_RADIUS       = 0.36;
export const PLAYER_HEIGHT       = 1.33;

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

const upperBoneNodes = [];
const locoQuats = [];
const tmpUpperQuat = new THREE.Quaternion();
export let upperBlend = 0;

export let isWaving        = false;
export let isCelebrating   = false;
export let isGrounded      = true;
export let isLanding       = false;
export let isDashing       = false;
export let isPunching      = false;
export let isSpinKicking   = false;
export let isGroundSlamming = false;
export let isSlamImpacting  = false;
export let isGuarding      = false;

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

// --- Setters (needed by game.js resets) ---
export function setIsWaving(v)         { isWaving = v; }
export function setIsCelebrating(v)    { isCelebrating = v; }
export function setIsGrounded(v)       { isGrounded = v; }
export function setIsLanding(v)        { isLanding = v; }
export function setIsDashing(v)        { isDashing = v; }
export function setIsPunching(v)       { isPunching = v; }
export function setIsSpinKicking(v)    { isSpinKicking = v; }
export function setIsGroundSlamming(v) { isGroundSlamming = v; }
export function setIsSlamImpacting(v)  { isSlamImpacting = v; }
export function setIsGuarding(v)       { isGuarding = v; }
export function setComboStep(v)        { comboStep = v; }
export function setComboWindowTimer(v) { comboWindowTimer = v; }
export function setComboBuffered(v)    { comboBuffered = v; }
export function setCameraShakeTimer(v) { cameraShakeTimer = v; }
export function setCameraShakeIntensity(v) { cameraShakeIntensity = v; }
export function setJumpsUsed(v)        { jumpsUsed = v; }
export function setVelocityY(v)        { velocityY = v; }
export function setDashTimer(v)        { dashTimer = v; }
export function setDashCooldown(v)     { dashCooldown = v; }
export function setUpperBlend(v)       { upperBlend = v; }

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
  animStateEl.textContent = name;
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
  animStateEl.textContent = name;
}

export function stopUpperAction() {
  if (activeUpperAction) {
    activeUpperAction.stop();
    activeUpperAction = null;
  }
  if (activeName) animStateEl.textContent = activeName;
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

export function triggerJump() {
  if (!rave || isDashing || isSpinKicking || isGroundSlamming || isSlamImpacting) return;
  ensureAudio();
  isWaving = false;
  isCelebrating = false;
  isLanding = false;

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
  if (!rave || isDashing || dashCooldown > 0 || !actions['Dash']) return;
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
  if (!rave || isDashing || isSpinKicking || isGroundSlamming || isSlamImpacting) return;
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
  if (!rave || !isGrounded || isDashing || isSpinKicking || isGroundSlamming || isSlamImpacting || !actions['Spin_Kick']) return;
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
  if (!rave || isGrounded || isDashing || isGroundSlamming || isSlamImpacting || !actions['Ground_Slam_Dive']) return;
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
  const nextGuard = Boolean(active) && !isDashing && !isSpinKicking && !isGroundSlamming && !isSlamImpacting;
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

// --- Collision helpers ---
export function getSupportHeight(x, z, currentY) {
  let highest = 0.0;
  const footMargin = 0.22;

  // Central Deposit Beacon dais (radius ~1.62, top y = 0.18)
  if (Math.hypot(x, z) <= 1.62 && 0.18 <= currentY + 0.36 && 0.18 > highest) {
    highest = 0.18;
  }

  for (const box of boxColliders) {
    if (
      x >= box.minX - footMargin &&
      x <= box.maxX + footMargin &&
      z >= box.minZ - footMargin &&
      z <= box.maxZ + footMargin
    ) {
      if (box.maxY <= currentY + 0.36 && box.maxY > highest) {
        highest = box.maxY;
      }
    }
  }

  // Dynamic Physics Crates (0.72 x 0.72 x 0.72)
  for (const crate of physicsCrates) {
    const half = 0.36;
    const topY = crate.position.y + half;
    if (
      x >= crate.position.x - half - footMargin &&
      x <= crate.position.x + half + footMargin &&
      z >= crate.position.z - half - footMargin &&
      z <= crate.position.z + half + footMargin
    ) {
      if (topY <= currentY + 0.36 && topY > highest) {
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
  // Central Beacon core column
  if (pos.y < 1.35) {
    const distCenter = Math.hypot(pos.x, pos.z);
    const minBeaconRadius = 0.45 + PLAYER_RADIUS;
    if (distCenter < minBeaconRadius) {
      if (distCenter > 1e-5) {
        pos.x *= minBeaconRadius / distCenter;
        pos.z *= minBeaconRadius / distCenter;
      } else {
        pos.z = minBeaconRadius;
      }
    }
  }

  const allBoxes = [...boxColliders];
  for (const crate of physicsCrates) {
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
    if (pos.y < ry - 0.18 && pos.y + PLAYER_HEIGHT > 0.02) {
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
    if (pos.y >= box.maxY - 0.16 || pos.y + PLAYER_HEIGHT <= box.minY + 0.05) {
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

// --- GLTF Loader ---
export function loadRave(onLoaded) {
  const loader = new GLTFLoader();
  loader.load(
    './assets/models/Rave_Rigged.glb?v=9',
    (gltf) => {
      rave = gltf.scene;
      upperBoneNodes.length = 0;
      locoQuats.length = 0;
      rave.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
        if (child.isBone && UPPER_BODY_BONES.has(child.name.replace(/\./g, ''))) {
          upperBoneNodes.push(child);
          locoQuats.push(new THREE.Quaternion());
        }
      });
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
        animStateEl.textContent = 'Idle';
      }

      loadingEl.style.display = 'none';
      if (onLoaded) onLoaded();
    },
    undefined,
    (err) => {
      loadingEl.textContent = 'Error loading Rave_Rigged.glb: ' + err.message;
      console.error(err);
    }
  );
}
