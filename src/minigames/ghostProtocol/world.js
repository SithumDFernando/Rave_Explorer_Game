// world.js — Ghost Protocol mini-game lifecycle, stealth detection, raycast occlusion & extraction

import * as THREE from 'three';
import {
  boxColliders,
  cameraColliders,
  interactables,
  physicsCrates,
} from '../../worlds/worldState.js';
import { clearHeldObject, detachHeldObject, heldObject, resetPlayer } from '../../player.js';
import { controls, scene, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { disposeObjectTree } from '../resources.js';
import { buildGhostWarehouse } from './warehouse.js';
import {
  SPAWN_POS,
  EXTRACTION_POS,
  OVERRIDE_DURATION,
  OVERRIDE_COOLDOWN,
  DETECT_FILL_RATE,
  DETECT_DECAY_RATE,
  DETECT_HOLD_TIME,
  SCAN_CYAN,
  WARN_AMBER,
  ALARM_RED,
} from './config.js';

const _origin = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _toPlayer = new THREE.Vector3();
const _playerTarget = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _lookQuat = new THREE.Quaternion();
const _lookMat = new THREE.Matrix4();
const _up = new THREE.Vector3(0, 1, 0);
const _zero = new THREE.Vector3(0, 0, 0);
const _negMoveDir = new THREE.Vector3();

function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const extracted = world.cells.filter((c) => c.extracted).length;
  const detPct = Math.round(world.detection);
  const sig = `${world.elapsedRun.toFixed(1)}|${extracted}|${detPct}|${world.alerts}|${world.overrideTimer.toFixed(1)}|${world.finished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = `Stealthily retrieve 2 Energy Cells [G] & extract (${extracted}/2) • Alert: ${detPct}%`;
  if (world.overrideTimer > 0) {
    objective = `Cameras Overridden (${world.overrideTimer.toFixed(1)}s) • Cells: ${extracted}/2 • Alert: ${detPct}%`;
  }
  if (detPct >= 35 && !world.finished) {
    objective = `WARNING: Scanner Lock ${detPct}%! Break line of sight behind cover!`;
  }
  if (world.finished) {
    objective = `Ghost Protocol Complete in ${world.elapsedRun.toFixed(2)}s! (Alerts: ${world.alerts})`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Alert:',
    carried: `${detPct}%`,
    coresLabel: 'Cells:',
    cores: `${extracted} / 2`,
    objective,
  });
}

function restoreCellToPedestal(world, cell) {
  if (!cell || !cell.mesh) return;
  cell.mesh.visible = true;
  cell.mesh.position.copy(cell.spawnPos);
  cell.mesh.rotation.set(0, 0, 0);
  if (cell.mesh.userData) {
    cell.mesh.userData.isHeld = false;
    cell.mesh.userData.vel.set(0, 0, 0);
    cell.mesh.userData.angVel = 0;
    cell.mesh.userData.throwCooldown = 0;
  }
  if (world.group && cell.mesh.parent !== world.group) {
    world.group.add(cell.mesh);
  }
  if (!physicsCrates.includes(cell.mesh)) {
    physicsCrates.push(cell.mesh);
  }
}

function depositCarriedCell(world, onVictory) {
  if (!world.mounted || world.disposed || world.finished) return;
  if (!heldObject || !heldObject.userData?.isGhostCell) {
    world.uiRef?.showToast?.('Grab an Energy Cell [G] from the North wing first!', 2.0);
    return;
  }

  const cellId = heldObject.userData.cellId;
  const cell = world.cells.find((c) => c.id === cellId);
  if (!cell || cell.extracted) return;

  detachHeldObject();
  const pIdx = physicsCrates.indexOf(cell.mesh);
  if (pIdx !== -1) physicsCrates.splice(pIdx, 1);

  cell.extracted = true;
  cell.mesh.visible = false;
  if (world.group && cell.mesh.parent !== world.group) {
    world.group.add(cell.mesh);
  }

  const extCount = world.cells.filter((c) => c.extracted).length;
  playChime('powerup');
  spawnBurst(new THREE.Vector3(EXTRACTION_POS.x, 1.0, EXTRACTION_POS.z), cell.color, 24, 4.0);
  world.uiRef?.showToast?.(`${cell.label} Extracted! (${extCount}/2)`, 2.2);

  if (extCount >= world.cells.length) {
    world.finished = true;
    const finalTime = Number(world.elapsedRun.toFixed(2));
    if (world.extractionPadMat) world.extractionPadMat.emissiveIntensity = 0.95;
    spawnShockwave(new THREE.Vector3(EXTRACTION_POS.x, 0.1, EXTRACTION_POS.z), 0x22c55e, 3.6);
    onVictory?.();
    updateHud(world, true);
    world.context?.finish({
      outcome: 'win',
      elapsedSeconds: finalTime,
      summary: `Extracted 2/2 cells in ${finalTime.toFixed(2)}s • Alerts: ${world.alerts}`,
    });
    return;
  }

  updateHud(world, true);
}

function triggerOverride(world) {
  if (!world.mounted || world.disposed || world.finished) return;
  if (world.overrideTimer > 0 || world.overrideCooldown > 0) return;

  world.overrideTimer = OVERRIDE_DURATION;
  world.overrideCooldown = OVERRIDE_COOLDOWN;
  for (const cam of world.cameras) {
    cam.active = false;
    cam.coneMesh.visible = false;
  }
  playChime('checkpoint');
  spawnBurst(new THREE.Vector3(0, 1.1, 2.3), 0x38bdf8, 18, 3.0);
  world.uiRef?.showToast?.(`Security Cameras Disabled for ${OVERRIDE_DURATION}s!`, 2.4);
  updateHud(world, true);
}

function triggerAlarm(world, raveObj) {
  world.alerts += 1;
  world.detection = 0;
  world.detectHoldTimer = 0;

  playChime('denied');
  if (raveObj) {
    spawnShockwave(new THREE.Vector3(raveObj.position.x, 0.12, raveObj.position.z), ALARM_RED, 3.2);
    spawnBurst(new THREE.Vector3(raveObj.position.x, 1.0, raveObj.position.z), ALARM_RED, 22, 4.2);
  }

  // Clear held cell and restore any unextracted cells to their pedestals
  if (heldObject && heldObject.userData?.isGhostCell) {
    clearHeldObject();
  }
  for (const cell of world.cells) {
    if (!cell.extracted) {
      restoreCellToPedestal(world, cell);
    }
  }

  // Return Rave to safe spawn bay
  resetPlayer(new THREE.Vector3(SPAWN_POS.x, SPAWN_POS.y, SPAWN_POS.z), Math.PI);
  world.uiRef?.showToast?.('ALARM TRIGGERED! Returned to Extraction Bay — unextracted cells reset.', 2.8);
  updateHud(world, true);
}

function isPlayerSeenByScanner(world, scannerObj, range, halfAngle, raveObj) {
  scannerObj.getWorldPosition(_origin);
  scannerObj.getWorldQuaternion(_quat);
  _forward.set(0, 0, 1).applyQuaternion(_quat).normalize();

  _playerTarget.set(raveObj.position.x, raveObj.position.y + 0.85, raveObj.position.z);
  _toPlayer.subVectors(_playerTarget, _origin);
  const dist = _toPlayer.length();
  if (dist > range || dist < 0.05) return false;

  const dirToPlayer = _toPlayer.divideScalar(dist);
  const cosAngle = THREE.MathUtils.clamp(_forward.dot(dirToPlayer), -1, 1);
  if (Math.acos(cosAngle) > halfAngle) return false;

  // Occlusion raycast against walls & tall cover blocks
  world.raycaster.set(_origin, dirToPlayer);
  world.raycaster.far = dist;
  const hits = world.raycaster.intersectObjects(world.occluderMeshes, false);
  if (hits.length > 0 && hits[0].distance < dist - 0.15) {
    return false;
  }

  return true;
}

export function createGhostProtocolWorld(context) {
  const world = {
    context,
    group: null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    uiRef: null,
    activeColliders: [],
    activeCameraColliders: [],
    activeInteractables: [],
    activeDynamicCrates: [],
    occluderMeshes: [],
    cells: [],
    drones: [],
    cameras: [],
    extractionPadMat: null,
    raycaster: new THREE.Raycaster(),
    elapsedRun: 0,
    detection: 0,
    detectHoldTimer: 0,
    alerts: 0,
    overrideTimer: 0,
    overrideCooldown: 0,
    warnBeepCooldown: 0,
    finished: false,
    lastHudSignature: '',
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
  };

  return {
    id: 'ghost-protocol',
    name: 'Ghost Protocol',
    subtitle: 'Stealth Retrieval',
    baseFloorY: 0,
    spawnPosition: new THREE.Vector3(SPAWN_POS.x, SPAWN_POS.y, SPAWN_POS.z),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Reset Stealth Run',

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      world.disposed = false;
      world.mountEpoch += 1;

      setAtmosphere({
        background: 0x060d1f,
        fogColor: 0x060d1f,
        fogNear: 20,
        fogFar: 62,
        lightPos: [10, 22, 12],
        lightTarget: [0, 0, 0],
        shadowExtent: 17,
        shadowFar: 60,
        hemiSky: 0x93c5fd,
        hemiGround: 0x091326,
        hemiIntensity: 1.05,
      });
      controls.maxPolarAngle = Math.PI * 0.48;

      world.group = new THREE.Group();
      scene.add(world.group);

      buildGhostWarehouse(world, {
        onDepositCell: () => depositCarriedCell(world, world.onVictoryCb),
        onTriggerOverride: () => triggerOverride(world),
      });

      updateHud(world, true);
    },

    start() {
      world.elapsedRun = 0;
      world.detection = 0;
      world.detectHoldTimer = 0;
      world.alerts = 0;
      world.overrideTimer = 0;
      world.overrideCooldown = 0;
      world.warnBeepCooldown = 0;
      world.finished = false;
      world.lastHudSignature = '';

      clearHeldObject();
      for (const cell of world.cells) {
        cell.extracted = false;
        restoreCellToPedestal(world, cell);
      }

      if (world.extractionPadMat) world.extractionPadMat.emissiveIntensity = 0.35;

      for (const drone of world.drones) {
        drone.wpIndex = 1;
        drone.root.position.copy(drone.waypoints[0]);
        drone.coneMat.color.setHex(SCAN_CYAN);
        drone.coneMat.opacity = 0.2;
      }

      for (const cam of world.cameras) {
        cam.active = true;
        cam.coneMesh.visible = true;
        cam.coneMat.color.setHex(SCAN_CYAN);
        cam.coneMat.opacity = 0.2;
      }

      updateHud(world, true);
      world.uiRef?.showToast?.('Retrieve 2 Energy Cells [G] & return to Extraction! Use cover to hide.', 3.2);
    },

    reset(ui) {
      world.uiRef = ui || world.uiRef;
      this.start();
    },

    update(dt, elapsed, raveObj, ui, onVictory) {
      if (!world.mounted || world.disposed) return;
      world.uiRef = ui || world.uiRef;
      world.onVictoryCb = onVictory;

      // Override timers
      if (world.overrideTimer > 0) {
        world.overrideTimer = Math.max(0, world.overrideTimer - dt);
        if (world.overrideTimer === 0) {
          for (const cam of world.cameras) {
            cam.active = true;
            cam.coneMesh.visible = true;
          }
          world.uiRef?.showToast?.('Security Cameras back ONLINE!', 2.0);
        }
      }
      if (world.overrideCooldown > 0) {
        world.overrideCooldown = Math.max(0, world.overrideCooldown - dt);
      }
      if (world.warnBeepCooldown > 0) {
        world.warnBeepCooldown = Math.max(0, world.warnBeepCooldown - dt);
      }

      // Animate patrolling drones
      for (let i = 0; i < world.drones.length; i++) {
        const d = world.drones[i];
        if (d.mixer) d.mixer.update(dt);

        const target = d.waypoints[d.wpIndex];
        _moveDir.subVectors(target, d.root.position);
        _moveDir.y = 0;
        const dist = _moveDir.length();
        if (dist < 0.15) {
          d.wpIndex = (d.wpIndex + 1) % d.waypoints.length;
        } else {
          _moveDir.divideScalar(dist);
          d.root.position.addScaledVector(_moveDir, Math.min(dist, d.speed * dt));
          _negMoveDir.set(-_moveDir.x, 0, -_moveDir.z);
          _lookMat.lookAt(_zero, _negMoveDir, _up);
          _lookQuat.setFromRotationMatrix(_lookMat);
          d.root.quaternion.slerp(_lookQuat, Math.min(1, dt * 6.0));
        }
        d.root.position.y = d.hoverY + Math.sin(elapsed * 2.8 + i * 1.7) * 0.1;
      }

      // Sweep fixed security cameras
      for (let i = 0; i < world.cameras.length; i++) {
        const cam = world.cameras[i];
        if (!cam.active) continue;
        cam.yawPivot.rotation.y =
          cam.baseYaw + Math.sin(elapsed * cam.sweepSpeed + i * 1.4) * cam.sweepAmp;
      }

      // Spin uncollected cells gently on pedestals
      for (let i = 0; i < world.cells.length; i++) {
        const cell = world.cells[i];
        if (!cell.extracted && !cell.mesh.userData?.isHeld) {
          cell.mesh.rotation.y += dt * 1.8;
        }
      }

      if (world.finished) {
        updateHud(world);
        return;
      }

      world.elapsedRun += dt;

      // Auto-deposit if Rave walks onto Extraction Pad while carrying a cell
      if (raveObj && heldObject && heldObject.userData?.isGhostCell) {
        const dx = raveObj.position.x - EXTRACTION_POS.x;
        const dz = raveObj.position.z - EXTRACTION_POS.z;
        if (dx * dx + dz * dz <= 1.45 * 1.45 && Math.abs(raveObj.position.y) < 1.5) {
          depositCarriedCell(world, onVictory);
          if (world.finished) return;
        }
      }

      // Evaluate scanner line-of-sight detection
      let spotted = false;
      if (raveObj) {
        for (const d of world.drones) {
          const seen = isPlayerSeenByScanner(world, d.scanPivot, d.range, d.halfAngle, raveObj);
          if (seen) {
            spotted = true;
            d.coneMat.color.setHex(world.detection >= 50 ? ALARM_RED : WARN_AMBER);
            d.coneMat.opacity = 0.36;
          } else {
            d.coneMat.color.setHex(SCAN_CYAN);
            d.coneMat.opacity = 0.2;
          }
        }
        for (const cam of world.cameras) {
          if (!cam.active) continue;
          const seen = isPlayerSeenByScanner(world, cam.scanPivot, cam.range, cam.halfAngle, raveObj);
          if (seen) {
            spotted = true;
            cam.coneMat.color.setHex(world.detection >= 50 ? ALARM_RED : WARN_AMBER);
            cam.coneMat.opacity = 0.36;
          } else {
            cam.coneMat.color.setHex(SCAN_CYAN);
            cam.coneMat.opacity = 0.2;
          }
        }
      }

      if (spotted) {
        world.detection = Math.min(100, world.detection + DETECT_FILL_RATE * dt);
        world.detectHoldTimer = DETECT_HOLD_TIME;
        if (world.warnBeepCooldown <= 0 && world.detection < 100) {
          playChime('dodge');
          world.warnBeepCooldown = 0.45;
        }
        if (world.detection >= 100 && raveObj) {
          triggerAlarm(world, raveObj);
        }
      } else if (world.detection > 0) {
        if (world.detectHoldTimer > 0) {
          world.detectHoldTimer = Math.max(0, world.detectHoldTimer - dt);
        } else {
          world.detection = Math.max(0, world.detection - DETECT_DECAY_RATE * dt);
        }
      }

      updateHud(world);
    },

    unmount() {
      this.dispose();
    },

    dispose() {
      if (world.disposed) return;
      world.disposed = true;
      world.mounted = false;
      world.mountEpoch += 1;

      clearHeldObject();

      for (const c of world.activeColliders) {
        const idx = boxColliders.indexOf(c);
        if (idx !== -1) boxColliders.splice(idx, 1);
      }
      world.activeColliders.length = 0;

      for (const m of world.activeCameraColliders) {
        const idx = cameraColliders.indexOf(m);
        if (idx !== -1) cameraColliders.splice(idx, 1);
      }
      world.activeCameraColliders.length = 0;

      for (const item of world.activeInteractables) {
        const idx = interactables.indexOf(item);
        if (idx !== -1) interactables.splice(idx, 1);
      }
      world.activeInteractables.length = 0;

      for (const crate of world.activeDynamicCrates) {
        if (crate.parent) crate.parent.remove(crate);
        disposeObjectTree(crate);
        const idx = physicsCrates.indexOf(crate);
        if (idx !== -1) physicsCrates.splice(idx, 1);
      }
      world.activeDynamicCrates.length = 0;

      world.occluderMeshes.length = 0;
      world.cells.length = 0;
      world.drones.length = 0;
      world.cameras.length = 0;
      world.extractionPadMat = null;

      for (const geo of world.disposableGeos) geo.dispose();
      world.disposableGeos.length = 0;
      for (const mat of world.disposableMats) mat.dispose();
      world.disposableMats.length = 0;
      for (const tex of world.disposableTexs) tex.dispose();
      world.disposableTexs.length = 0;

      if (world.group) {
        disposeObjectTree(world.group);
        scene.remove(world.group);
        world.group = null;
      }

      controls.maxPolarAngle = Math.PI * 0.48;
      resetAtmosphere();
      world.uiRef?.setStats({ carriedLabel: 'Carried:', coresLabel: 'Deposited:' });
    },
  };
}
