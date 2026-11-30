// runner.js — Overdrive 3-lane runner controller, discrete lane switch, roll hitbox, and swept collisions

import * as THREE from 'three';
import {
  fadeTo,
  activeName,
  energyShield,
  DODGE_DURATION,
  upVec,
} from '../../player.js';
import { setMotionState } from '../../player/motionState.js';
import { setAnimationState } from '../../player/animationState.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import {
  LANES,
  COURSE_LENGTH,
  BASE_SPEED,
  MAX_BASE_SPEED,
  BOOST_BONUS_SPEED,
  BOOST_DURATION,
  HIT_PENALTY_SPEED,
  INVULN_DURATION,
  OVERDRIVE_PLAYER_HEIGHT,
  OVERDRIVE_ROLL_HEIGHT,
  OVERDRIVE_ROLL_DURATION,
  OVERDRIVE_JUMP_VELOCITY,
  OVERDRIVE_DOUBLE_JUMP_VELOCITY,
  OVERDRIVE_GRAVITY,
  ACCENT_GREEN,
  ACCENT_CYAN,
  ACCENT_RED,
} from './config.js';

export function switchLane(world, delta) {
  if (!world.isRunning || world.isFinished || world.countdownTimer > 0) return;
  const next = THREE.MathUtils.clamp(world.targetLane + delta, 0, 2);
  if (next !== world.targetLane) {
    world.targetLane = next;
    playChime('switch');
  }
}

export function triggerRunnerJump(world, raveObj) {
  if (!world.isRunning || world.isFinished || world.countdownTimer > 0 || !raveObj) return;
  if (world.isGrounded) {
    world.isGrounded = false;
    world.jumpsUsed = 1;
    world.velocityY = OVERDRIVE_JUMP_VELOCITY;
    world.isRolling = false;
    world.rollTimer = 0;
    setMotionState({ isDodging: false, dodgeTimer: 0 });
    fadeTo('Jump_Start', 0.06, 1.15);
    playChime('launch');
  } else if (world.jumpsUsed < 2) {
    world.jumpsUsed = 2;
    world.velocityY = OVERDRIVE_DOUBLE_JUMP_VELOCITY;
    world.isRolling = false;
    world.rollTimer = 0;
    setMotionState({ isDodging: false, dodgeTimer: 0 });
    fadeTo('Frontflip', 0.06, 1.35);
    playChime('launch');
    spawnBurst(raveObj.position.clone().add(new THREE.Vector3(0, 0.3, 0)), ACCENT_CYAN, 12, 3.0);
  }
}

export function triggerRunnerRoll(world) {
  if (!world.isRunning || world.isFinished || world.countdownTimer > 0) return;
  if (world.isRolling) return;
  world.isRolling = true;
  world.rollTimer = OVERDRIVE_ROLL_DURATION;
  if (!world.isGrounded) {
    // Fast-fall snap into roll
    world.velocityY = Math.min(world.velocityY, -11.0);
  }
  setMotionState({ isDodging: true, dodgeTimer: DODGE_DURATION });
  fadeTo('Jump_Air', 0.05, 1.2);
  playChime('dodge');
}

function isOverGap(world, x, z) {
  for (const gap of world.gaps) {
    if (z <= gap.zMax && z >= gap.zMin) {
      for (const laneIdx of gap.lanes) {
        if (Math.abs(x - LANES[laneIdx]) < 1.08) {
          return gap;
        }
      }
    }
  }
  return null;
}

function applyRunnerHit(world, raveObj, fromGap, gapRef = null) {
  world.shields = Math.max(0, world.shields - 1);
  world.invulnTimer = INVULN_DURATION;
  world.boostTimer = 0;
  world.currentSpeed = HIT_PENALTY_SPEED;
  world.shakeTimer = 0.32;

  playChime('denied');
  spawnBurst(raveObj.position.clone().add(new THREE.Vector3(0, 0.9, 0)), ACCENT_RED, 22, 4.5);

  if (fromGap && gapRef) {
    // Recover onto safe track just past the gap
    raveObj.position.set(LANES[world.targetLane], 0.15, gapRef.zMin - 0.85);
    world.velocityY = 0;
    world.isGrounded = true;
    world.jumpsUsed = 0;
  }

  if (world.shields <= 0) {
    world.triggerLoss(fromGap ? 'Fell into a transit pit — shields depleted!' : 'Shields depleted by corridor hazards!');
  } else {
    world.uiRef?.showToast?.(`Shield hit! ${world.shields} remaining`, 1.8);
  }
}

function checkSubstepCollisions(world, raveObj) {
  const x = raveObj.position.x;
  const y = raveObj.position.y;
  const z = raveObj.position.z;

  const pHeight = world.isRolling ? OVERDRIVE_ROLL_HEIGHT : OVERDRIVE_PLAYER_HEIGHT;
  const pMinX = x - 0.34;
  const pMaxX = x + 0.34;
  const pMinY = y;
  const pMaxY = y + pHeight;
  const pMinZ = z - 0.30;
  const pMaxZ = z + 0.30;

  // Collectible energy tokens
  for (const tok of world.tokens) {
    if (tok.collected) continue;
    if (
      Math.abs(x - tok.x) < 0.85 &&
      Math.abs(z - tok.z) < 0.75 &&
      pMaxY >= tok.y - 0.45 &&
      pMinY <= tok.y + 0.45
    ) {
      tok.collected = true;
      tok.mesh.visible = false;
      world.tokensCollected += 1;
      playChime('pickup');
      spawnBurst(tok.mesh.position.clone(), ACCENT_GREEN, 10, 2.8);
    }
  }

  // Speed boost pads
  for (const pad of world.boostPads) {
    if (pad.triggered) continue;
    if (y <= 0.35 && pMaxX >= pad.minX && pMinX <= pad.maxX && pMaxZ >= pad.minZ && pMinZ <= pad.maxZ) {
      pad.triggered = true;
      world.boostTimer = BOOST_DURATION;
      playChime('launch');
      spawnShockwave(raveObj.position.clone(), ACCENT_CYAN, 2.4);
    }
  }

  // Obstacles
  if (world.invulnTimer <= 0) {
    for (const obs of world.obstacles) {
      if (obs.hit) continue;
      if (
        pMaxX > obs.minX &&
        pMinX < obs.maxX &&
        pMaxY > obs.minY &&
        pMinY < obs.maxY &&
        pMaxZ > obs.minZ &&
        pMinZ < obs.maxZ
      ) {
        obs.hit = true;
        applyRunnerHit(world, raveObj, false);
        break;
      }
    }
  }
}

export function updateRunner(world, dt, elapsed, raveObj) {
  if (!raveObj || !world.isRunning || world.isFinished) return;

  // Countdown phase before auto-run begins
  if (world.countdownTimer > 0) {
    const prevSec = Math.ceil(world.countdownTimer / 0.8);
    world.countdownTimer = Math.max(0, world.countdownTimer - dt);
    const currSec = Math.ceil(world.countdownTimer / 0.8);
    if (currSec !== prevSec && currSec > 0) {
      playChime('switch');
      const subtexts = {
        3: 'GET READY',
        2: 'SET LANES (A / D)',
        1: 'PREPARE SPRINT',
      };
      world.uiRef?.showCountdown?.(`${currSec}`, subtexts[currSec] || '', false);
    }
    if (world.countdownTimer === 0) {
      playChime('powerup');
      world.goFlashTimer = 0.7;
      world.uiRef?.showCountdown?.('GO!', 'OVERDRIVE ENGAGED!', true);
      spawnShockwave(raveObj.position.clone(), ACCENT_GREEN, 3.2);
    }
    raveObj.position.set(LANES[world.targetLane], 0, 0);
    raveObj.quaternion.setFromAxisAngle(upVec, Math.PI);
    fadeTo('Idle', 0.15, 1.0);
    return;
  }

  // Fade out GO! overlay
  if (world.goFlashTimer > 0) {
    world.goFlashTimer = Math.max(0, world.goFlashTimer - dt);
    if (world.goFlashTimer === 0) {
      world.uiRef?.hideCountdown?.();
    }
  }

  world.runElapsed += dt;

  // Update timers
  if (world.invulnTimer > 0) {
    world.invulnTimer = Math.max(0, world.invulnTimer - dt);
  }
  if (world.boostTimer > 0) {
    world.boostTimer = Math.max(0, world.boostTimer - dt);
  }
  if (world.shakeTimer > 0) {
    world.shakeTimer = Math.max(0, world.shakeTimer - dt);
  }

  // Roll timer sync with procedural 360-spin
  if (world.isRolling) {
    world.rollTimer = Math.max(0, world.rollTimer - dt);
    const dodgeProg = (world.rollTimer / OVERDRIVE_ROLL_DURATION) * DODGE_DURATION;
    setMotionState({ isDodging: world.rollTimer > 0, dodgeTimer: dodgeProg });
    if (world.rollTimer <= 0) {
      world.isRolling = false;
      setMotionState({ isDodging: false, dodgeTimer: 0 });
    }
  }

  // Energy shield visual during invulnerability
  if (energyShield) {
    energyShield.visible = world.invulnTimer > 0;
  }

  // Compute target forward speed
  const progress = THREE.MathUtils.clamp(-raveObj.position.z / COURSE_LENGTH, 0, 1);
  let targetSpeed = THREE.MathUtils.lerp(BASE_SPEED, MAX_BASE_SPEED, progress);
  if (world.boostTimer > 0) targetSpeed += BOOST_BONUS_SPEED;
  if (world.invulnTimer > 0) {
    const recoverT = 1 - world.invulnTimer / INVULN_DURATION;
    targetSpeed = THREE.MathUtils.lerp(HIT_PENALTY_SPEED, targetSpeed, recoverT);
  }
  world.currentSpeed = THREE.MathUtils.lerp(world.currentSpeed, targetSpeed, Math.min(1, dt * 6));

  // Smooth lateral lane interpolation
  const targetX = LANES[world.targetLane];
  const prevX = raveObj.position.x;
  const nextX = THREE.MathUtils.lerp(prevX, targetX, 1 - Math.exp(-16 * dt));
  raveObj.position.x = nextX;

  // Subtle yaw bank into lane change while facing -Z (Math.PI)
  const lateralDelta = targetX - nextX;
  const bankYaw = Math.PI - THREE.MathUtils.clamp(lateralDelta * 0.24, -0.35, 0.35);
  raveObj.quaternion.setFromAxisAngle(upVec, bankYaw);

  // Substepped forward motion along -Z so high speeds never skip thin beams/barriers
  const totalDz = world.currentSpeed * dt;
  const steps = Math.max(1, Math.ceil(totalDz / 0.32));
  const stepDz = totalDz / steps;
  for (let i = 0; i < steps; i++) {
    raveObj.position.z -= stepDz;
    checkSubstepCollisions(world, raveObj);
    if (world.isFinished) return;
  }

  // Vertical gravity & gap check
  const overGap = isOverGap(world, raveObj.position.x, raveObj.position.z);
  if (overGap) {
    world.lastGap = overGap;
  }
  const supportY = overGap ? -12 : 0;

  if (world.isGrounded) {
    if (supportY < 0) {
      world.isGrounded = false;
      world.velocityY = -2.5;
    } else {
      raveObj.position.y = 0;
    }
  } else {
    world.velocityY += OVERDRIVE_GRAVITY * dt;
    raveObj.position.y += world.velocityY * dt;
    if (world.velocityY <= 0 && raveObj.position.y <= supportY && supportY >= 0 && raveObj.position.y >= -0.28) {
      raveObj.position.y = 0;
      world.velocityY = 0;
      world.isGrounded = true;
      world.jumpsUsed = 0;
    } else if (raveObj.position.y < -0.85) {
      applyRunnerHit(world, raveObj, true, overGap || world.lastGap || { zMin: raveObj.position.z - 2.0 });
      if (world.isFinished) return;
    }
  }

  // Animate collectibles & pursuer wall
  for (const tok of world.tokens) {
    if (!tok.collected) {
      tok.mesh.rotation.y += dt * 2.8;
    }
  }
  if (world.pursuerGroup) {
    const chaseDist = world.invulnTimer > 0 ? 5.2 : 8.2;
    world.pursuerGroup.position.z = raveObj.position.z + chaseDist + Math.sin(elapsed * 3.5) * 0.3;
  }

  // Animation state
  if (world.isRolling) {
    setAnimationState({ animStateLabel: 'Dodge_Roll' });
  } else if (!world.isGrounded) {
    if (activeName !== 'Jump_Start' && activeName !== 'Frontflip') {
      fadeTo('Jump_Air', 0.10, 1.0);
    }
  } else {
    fadeTo('Run', 0.12, THREE.MathUtils.clamp(world.currentSpeed / 11.5, 1.0, 1.45));
  }

  // Finish line check
  if (raveObj.position.z <= -COURSE_LENGTH) {
    world.triggerWin();
  }
}
