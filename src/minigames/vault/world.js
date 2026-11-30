import { SPAWN_POS, SPAWN_YAW, CRATE_SPAWN, CELL_ALPHA_SPAWN, CELL_BETA_SPAWN } from './config.js';
import { setAtmosphere, scene, resetAtmosphere, controls } from '../../scene.js';
import { buildEnvironment } from './environment.js';
import { getRave, clearHeldObject } from '../../player.js';
import * as THREE from 'three';
import { setLaserGateState } from './security.js';
import { dockEnergyCell } from './powerCells.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { boxColliders, physicsCrates, cylinderColliders } from '../../worlds/worldState.js';
import { addTrackedBoxCollider } from './colliders.js';
import { disposeObjectTree } from '../resources.js';
import { updateHud } from './hud.js';

function resetDynamicProp(world, prop, spawnPos) {
  if (!prop) return;
  if (world.group && prop.parent !== world.group) {
    world.group.add(prop);
  }
  prop.position.copy(spawnPos);
  prop.rotation.set(0, 0, 0);
  prop.userData.vel.set(0, 0, 0);
  prop.userData.angVel = 0;
  prop.userData.isHeld = false;
  prop.userData.throwCooldown = 0;
  if (!physicsCrates.includes(prop)) physicsCrates.push(prop);
}

export function createVaultWorld(context) {
  const { finish, onComplete, ui } = context || {};
  const completeCb = finish || onComplete;
  const world = {
    ui,
    uiRef: ui || null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    group: null,
    elapsedSeconds: 0,
    isRunning: false,
    isCompleted: false,
    lastHudSignature: '',
    laserKnockbackCooldown: 0,
    unlockCloseTimer: null,
    onVictoryFn: null,
    powerCellsPlaced: { alpha: false, beta: false },
    isLaserGateDisabled: false,
    isPlateWeighted: false,
    isVaultUnlocked: false,
    doorOpenT: 0.0,
    leftDoorMesh: null,
    rightDoorMesh: null,
    lockRingMesh: null,
    doorCollider: null,
    laserGateGroup: null,
    laserCollider: null,
    plateButtonMesh: null,
    crateProp: null,
    cellAlphaProp: null,
    cellBetaProp: null,
    socketAlphaMesh: null,
    socketBetaMesh: null,
    statusDisplayMesh: null,
    coreTokenMesh: null,
    extractionRingMesh: null,
    triggerFinish: null,
    activeBoxColliders: [],
  };

  return {
    id: 'vault',
    name: 'The Vault',
    subtitle: 'Escape Room',
    spawnPosition: SPAWN_POS.clone(),
    spawnYaw: SPAWN_YAW,
    baseFloorY: 0.0,
    resetButtonLabel: 'Restart Vault',

    mount(uiRef) {
      world.ui = uiRef || world.ui;
      world.uiRef = world.ui;
      world.mounted = true;
      world.disposed = false;
      world.mountEpoch += 1;
      world.triggerFinish = () => this.finish({ outcome: 'win' });

      world.prevMaxDistance = controls.maxDistance;
      controls.maxDistance = 7.5;

      setAtmosphere({
        background: 0x0d081a,
        fogColor: 0x0d081a,
        fogNear: 18,
        fogFar: 48,
        lightPos: [4, 14, 6],
        lightTarget: [1, 0, -2],
        shadowExtent: 18,
        shadowFar: 42,
        hemiSky: 0xc4b5fd,
        hemiGround: 0x2e2347,
        hemiIntensity: 1.55,
      });

      buildEnvironment(world);
      updateHud(world, true);
    },

    start() {
      world.isRunning = true;
      world.isCompleted = false;
      world.elapsedSeconds = 0;
      world.lastHudSignature = '';
      updateHud(world, true);
      world.ui?.showToast?.('Weigh the plate, seat both Power Cells, and unlock the Vault!', 3.2);
    },

    clampPosition(pos) {
      // Keep player strictly inside the valid 3-room interior footprint
      if (pos.x > 4.7) {
        // Side Chamber or its doorway (x: [4.7, 5.3], z: [-0.45, 1.45])
        if (pos.x < 5.3) {
          pos.z = THREE.MathUtils.clamp(pos.z, -0.45, 1.45);
        } else {
          pos.x = THREE.MathUtils.clamp(pos.x, 5.3, 11.15);
          pos.z = THREE.MathUtils.clamp(pos.z, -2.15, 3.15);
        }
      } else if (pos.z < -5.5) {
        // Inner Sanctum or Vault doorway (x: [-1.85, 1.85], z: [-6.05, -5.5])
        if (pos.z > -6.05) {
          pos.x = THREE.MathUtils.clamp(pos.x, -1.85, 1.85);
        } else {
          pos.x = THREE.MathUtils.clamp(pos.x, -3.85, 3.85);
          pos.z = THREE.MathUtils.clamp(pos.z, -11.65, -6.05);
        }
      } else {
        // Main Chamber
        pos.x = THREE.MathUtils.clamp(pos.x, -8.15, 4.7);
        pos.z = THREE.MathUtils.clamp(pos.z, -5.5, 9.65);
      }
    },

    clampDynamicObject(obj) {
      const p = obj.position;
      const inMain = p.x >= -8.3 && p.x <= 4.85 && p.z >= -5.65 && p.z <= 9.85;
      const inSide = p.x >= 4.75 && p.x <= 11.3 && p.z >= -2.35 && p.z <= 3.35;
      const inSanctum = p.x >= -4.05 && p.x <= 4.05 && p.z >= -11.85 && p.z <= -5.5;
      const outOfBounds = p.y < -0.5 || (!inMain && !inSide && !inSanctum);
      if (outOfBounds && obj.userData.spawnPos) {
        obj.position.copy(obj.userData.spawnPos);
        obj.userData.vel.set(0, 0, 0);
        obj.userData.angVel = 0;
        world.ui?.showToast?.(`${obj.userData.label || 'Object'} returned to its bay.`, 2.0);
        return;
      }
      obj.position.x = THREE.MathUtils.clamp(obj.position.x, -8.1, 11.1);
      obj.position.z = THREE.MathUtils.clamp(obj.position.z, -11.6, 9.6);
    },

    update(dt, elapsed, raveObj, uiArg, onVictory) {
      if (!world.mounted || world.disposed || !world.group) return;
      if (uiArg) {
        world.ui = uiArg;
        world.uiRef = uiArg;
      }
      if (onVictory) world.onVictoryFn = onVictory;

      const rave = raveObj || getRave();
      if (world.laserKnockbackCooldown > 0) {
        world.laserKnockbackCooldown = Math.max(0, world.laserKnockbackCooldown - dt);
      }

      if (world.isRunning && !world.isCompleted) {
        world.elapsedSeconds += dt;
      }

      // 1. Evaluate Pressure Plate Weight
      if (rave && world.plateButtonMesh) {
        const platePos = new THREE.Vector3(2.5, 0, 1.0);
        const raveDist = Math.hypot(rave.position.x - platePos.x, rave.position.z - platePos.z);
        const isRaveOnPlate = raveDist < 0.85 && rave.position.y <= 0.35;

        let isCrateOnPlate = false;
        if (world.crateProp && !world.crateProp.userData.isHeld) {
          const crateDist = Math.hypot(world.crateProp.position.x - platePos.x, world.crateProp.position.z - platePos.z);
          if (crateDist < 0.85 && world.crateProp.position.y <= 0.55) {
            isCrateOnPlate = true;
          }
        }

        const weighted = isRaveOnPlate || isCrateOnPlate;
        if (weighted !== world.isPlateWeighted) {
          world.isPlateWeighted = weighted;
          setLaserGateState(world, weighted);
        }

        // Animate button depression (y: 0.08 unweighted -> 0.02 weighted)
        const targetBtnY = world.isPlateWeighted ? 0.02 : 0.08;
        world.plateButtonMesh.position.y = THREE.MathUtils.lerp(world.plateButtonMesh.position.y, targetBtnY, Math.min(1, dt * 12));
      }

      // 2. Animate Vault Blast Doors opening
      if (world.isVaultUnlocked && world.doorOpenT < 1.0) {
        world.doorOpenT = Math.min(1.0, world.doorOpenT + dt * 0.7);
        if (world.leftDoorMesh && world.rightDoorMesh) {
          world.leftDoorMesh.position.x = THREE.MathUtils.lerp(-1.05, -2.85, world.doorOpenT);
          world.rightDoorMesh.position.x = THREE.MathUtils.lerp(1.05, 2.85, world.doorOpenT);
        }
      }

      // 3. Auto-dock energy cells if thrown or placed near sockets
      if (!world.powerCellsPlaced.alpha && world.cellAlphaProp && world.socketAlphaMesh && !world.cellAlphaProp.userData.isHeld) {
        const d = world.cellAlphaProp.position.distanceTo(world.socketAlphaMesh.position);
        if (d < 1.05) {
          dockEnergyCell(world, 'alpha');
        }
      }
      if (!world.powerCellsPlaced.beta && world.cellBetaProp && world.socketBetaMesh && !world.cellBetaProp.userData.isHeld) {
        const d = world.cellBetaProp.position.distanceTo(world.socketBetaMesh.position);
        if (d < 1.05) {
          dockEnergyCell(world, 'beta');
        }
      }

      // 4. Repel from laser gate with spark if touched while active
      if (!world.isLaserGateDisabled && rave && world.laserKnockbackCooldown <= 0) {
        if (Math.abs(rave.position.x - 5.0) < 0.62 && rave.position.z >= -0.65 && rave.position.z <= 1.65 && rave.position.y < 3.2) {
          rave.position.x = rave.position.x < 5.0 ? 4.35 : 5.65;
          world.laserKnockbackCooldown = 0.45;
          playChime('denied');
          spawnBurst(new THREE.Vector3(5.0, rave.position.y + 0.6, rave.position.z), 0xef4444, 14, 2.4);
        }
      }

      // 5. Rotate and bob Core Token
      if (world.coreTokenMesh) {
        world.coreTokenMesh.rotation.y += dt * 1.5;
        world.coreTokenMesh.rotation.x = Math.sin(world.elapsedSeconds * 2.0) * 0.15;
        world.coreTokenMesh.position.y = 1.25 + Math.sin(world.elapsedSeconds * 3.0) * 0.08;
      }
      if (world.extractionRingMesh) {
        world.extractionRingMesh.rotation.z += dt * 0.5;
      }

      // 6. Extraction / Victory check
      if (world.isVaultUnlocked && !world.isCompleted && rave) {
        const distToPodium = Math.hypot(rave.position.x - 0, rave.position.z - (-9.0));
        const inSanctumZone = distToPodium < 2.5 || (rave.position.z <= -7.4 && Math.abs(rave.position.x) <= 3.2);
        if (inSanctumZone && rave.position.y < 3.5) {
          this.finish({ outcome: 'win' });
          return;
        }
      }

      updateHud(world);
    },

    finish(result) {
      if (world.isCompleted) return;
      world.isCompleted = true;
      world.isRunning = false;

      playChime('victory');
      if (world.coreTokenMesh) {
        world.coreTokenMesh.visible = false;
      }
      spawnShockwave(new THREE.Vector3(0, 0.2, -9.0), 0xfbbf24, 3.2);
      spawnBurst(new THREE.Vector3(0, 1.2, -9.0), 0xfbbf24, 45, 4.0);
      world.onVictoryFn?.();

      world.ui?.showToast('VAULT SECURITY BREACHED // ESCAPE SUCCESSFUL!', 4.0);
      updateHud(world, true);

      if (typeof completeCb === 'function') {
        completeCb({
          outcome: result?.outcome || 'win',
          elapsedSeconds: Number(world.elapsedSeconds.toFixed(2)),
          summary: `Escaped the Vault in ${world.elapsedSeconds.toFixed(1)}s!`,
        });
      }
    },

    reset(uiRef) {
      if (uiRef) {
        world.ui = uiRef;
        world.uiRef = uiRef;
      }
      if (world.unlockCloseTimer) {
        clearTimeout(world.unlockCloseTimer);
        world.unlockCloseTimer = null;
      }
      clearHeldObject();
      world.ui?.closeVaultKeypadModal?.();
      world.ui?.closeVaultClueModal?.();

      world.powerCellsPlaced = { alpha: false, beta: false };
      world.isPlateWeighted = false;
      world.isVaultUnlocked = false;
      world.doorOpenT = 0.0;
      world.laserKnockbackCooldown = 0;

      if (world.leftDoorMesh && world.rightDoorMesh) {
        world.leftDoorMesh.position.x = -1.05;
        world.rightDoorMesh.position.x = 1.05;
      }
      if (world.lockRingMesh) world.lockRingMesh.visible = true;
      if (world.coreTokenMesh) world.coreTokenMesh.visible = true;

      // Re-add door collider if missing
      if (world.doorCollider && !boxColliders.includes(world.doorCollider)) {
        addTrackedBoxCollider(world, world.doorCollider);
      }

      // Reset laser gate (must run before isLaserGateDisabled is false so collider & beams restore)
      setLaserGateState(world, false);

      // Reset crate & energy cells
      resetDynamicProp(world, world.crateProp, CRATE_SPAWN);
      resetDynamicProp(world, world.cellAlphaProp, CELL_ALPHA_SPAWN);
      resetDynamicProp(world, world.cellBetaProp, CELL_BETA_SPAWN);

      // Reset sockets
      if (world.socketAlphaMesh) world.socketAlphaMesh.material.emissiveIntensity = 0.3;
      if (world.socketBetaMesh) world.socketBetaMesh.material.emissiveIntensity = 0.3;

      if (world.statusDisplayMesh && world.statusDisplayMesh.userData.redraw) {
        world.statusDisplayMesh.userData.redraw();
      }

      this.start();
    },

    dispose() {
      if (world.disposed) return;
      world.disposed = true;
      world.mounted = false;
      world.mountEpoch += 1;
      world.isRunning = false;
      world.isCompleted = false;

      if (world.unlockCloseTimer) {
        clearTimeout(world.unlockCloseTimer);
        world.unlockCloseTimer = null;
      }

      clearHeldObject();
      world.ui?.closeVaultKeypadModal?.();
      world.ui?.closeVaultClueModal?.();

      // Clear tracked box colliders
      world.activeBoxColliders.forEach((box) => {
        const idx = boxColliders.indexOf(box);
        if (idx !== -1) boxColliders.splice(idx, 1);
      });
      world.activeBoxColliders.length = 0;

      // Clear cylinder collider registered in sanctum
      const cIdx = cylinderColliders.findIndex((c) => c.x === 0 && c.z === -9.0);
      if (cIdx !== -1) cylinderColliders.splice(cIdx, 1);

      // Ensure thrown props reparented to scene are cleaned up and disposed
      for (const prop of [world.crateProp, world.cellAlphaProp, world.cellBetaProp]) {
        if (prop && prop.parent && prop.parent !== world.group) {
          prop.parent.remove(prop);
          disposeObjectTree(prop);
        }
      }

      if (world.group) {
        disposeObjectTree(world.group);
        scene.remove(world.group);
        world.group = null;
      }

      resetAtmosphere();
      if (typeof world.prevMaxDistance === 'number') {
        controls.maxDistance = world.prevMaxDistance;
      } else {
        controls.maxDistance = 15.0;
      }
      world.ui?.setStats({ carriedLabel: 'Carried:', coresLabel: 'Deposited:' });
    },

    unmount() {
      this.dispose();
    },
  };
}
