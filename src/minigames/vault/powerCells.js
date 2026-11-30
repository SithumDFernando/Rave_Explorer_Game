import * as THREE from 'three';
import { interactables, physicsCrates } from '../../worlds/worldState.js';
import { heldObject, detachHeldObject } from '../../player.js';
import { playChime } from '../../audio.js';
import { spawnBurst } from '../../effects.js';
import { addTrackedBoxCollider } from './colliders.js';
import { CELL_ALPHA_SPAWN, CELL_BETA_SPAWN } from './config.js';
import { updateHud } from './hud.js';

export function buildPowerSockets(world, parent, doorZ) {
  const socketGeo = new THREE.CylinderGeometry(0.38, 0.42, 0.4, 24);
  socketGeo.rotateX(Math.PI / 2);

  // Socket Alpha (Cyan) at (-2.2, 1.1, doorZ + 0.25)
  const socketAlphaMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x0284c7,
    emissiveIntensity: 0.3,
    roughness: 0.4,
    metalness: 0.8,
  });
  world.socketAlphaMesh = new THREE.Mesh(socketGeo, socketAlphaMat);
  world.socketAlphaMesh.position.set(-2.2, 1.1, doorZ + 0.22);
  parent.add(world.socketAlphaMesh);

  const ringAlpha = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.04, 12, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  ringAlpha.position.set(-2.2, 1.1, doorZ + 0.42);
  parent.add(ringAlpha);

  // Socket Beta (Violet) at (2.2, 1.1, doorZ + 0.25)
  const socketBetaMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x7c3aed,
    emissiveIntensity: 0.3,
    roughness: 0.4,
    metalness: 0.8,
  });
  world.socketBetaMesh = new THREE.Mesh(socketGeo, socketBetaMat);
  world.socketBetaMesh.position.set(2.2, 1.1, doorZ + 0.22);
  parent.add(world.socketBetaMesh);

  const ringBeta = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.04, 12, 24),
    new THREE.MeshBasicMaterial({ color: 0xa855f7 })
  );
  ringBeta.position.set(2.2, 1.1, doorZ + 0.42);
  parent.add(ringBeta);

  // Solid box colliders for socket mounts
  addTrackedBoxCollider(world, {
    minX: -2.65,
    maxX: -1.75,
    minY: 0.6,
    maxY: 1.6,
    minZ: doorZ - 0.1,
    maxZ: doorZ + 0.45,
  });
  addTrackedBoxCollider(world, {
    minX: 1.75,
    maxX: 2.65,
    minY: 0.6,
    maxY: 1.6,
    minZ: doorZ - 0.1,
    maxZ: doorZ + 0.45,
  });

  // Interactable for Socket Alpha
  interactables.push({
    position: new THREE.Vector3(-2.2, 1.1, doorZ + 0.5),
    radius: 1.8,
    getLabel: () => {
      if (world.powerCellsPlaced.alpha) return 'Socket Alpha: [ONLINE]';
      const isHoldingAlpha = heldObject && heldObject.userData && heldObject.userData.cellId === 'alpha';
      return isHoldingAlpha ? '[T] Insert Cell Alpha (Cyan)' : 'Socket Alpha: [CELL REQUIRED]';
    },
    onInteract: () => {
      if (world.powerCellsPlaced.alpha) return;
      const isHoldingAlpha = heldObject && heldObject.userData && heldObject.userData.cellId === 'alpha';
      if (isHoldingAlpha) {
        dockEnergyCell(world, 'alpha');
      } else {
        world.ui?.showToast('Retrieve Energy Cell Alpha (Cyan) to power this socket.', 2.5);
        playChime('denied');
      }
    },
  });

  // Interactable for Socket Beta
  interactables.push({
    position: new THREE.Vector3(2.2, 1.1, doorZ + 0.5),
    radius: 1.8,
    getLabel: () => {
      if (world.powerCellsPlaced.beta) return 'Socket Beta: [ONLINE]';
      const isHoldingBeta = heldObject && heldObject.userData && heldObject.userData.cellId === 'beta';
      return isHoldingBeta ? '[T] Insert Cell Beta (Violet)' : 'Socket Beta: [CELL REQUIRED]';
    },
    onInteract: () => {
      if (world.powerCellsPlaced.beta) return;
      const isHoldingBeta = heldObject && heldObject.userData && heldObject.userData.cellId === 'beta';
      if (isHoldingBeta) {
        dockEnergyCell(world, 'beta');
      } else {
        world.ui?.showToast('Retrieve Energy Cell Beta (Violet) from the side armory.', 2.5);
        playChime('denied');
      }
    },
  });
}

function createCellMesh(colorHex, name) {
  const group = new THREE.Group();
  // Core canister
  const canGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.55, 16);
  const canMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.8,
  });
  const can = new THREE.Mesh(canGeo, canMat);
  can.castShadow = true;
  group.add(can);

  // Metal caps
  const capGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16);
  const capMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.2 });
  const capTop = new THREE.Mesh(capGeo, capMat);
  capTop.position.y = 0.28;
  group.add(capTop);
  const capBot = new THREE.Mesh(capGeo, capMat);
  capBot.position.y = -0.28;
  group.add(capBot);

  // Glowing core ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.03, 12, 24),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  group.name = name;
  return group;
}

export function buildEnergyCells(world, parent) {
  // 1. Cell Alpha (Cyan) on high platform at (-4.8, 1.4, -1.5)
  // Build platform stairs/ramp to reach it
  const platMat = new THREE.MeshStandardMaterial({ color: 0x272042, metalness: 0.7, roughness: 0.4 });
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.6), platMat);
  step1.position.set(-4.8, 0.25, 0.5);
  step1.receiveShadow = true;
  parent.add(step1);
  addTrackedBoxCollider(world, { minX: -5.6, maxX: -4.0, minY: 0, maxY: 0.5, minZ: -0.3, maxZ: 1.3 });

  const step2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.6), platMat);
  step2.position.set(-4.8, 0.5, -0.7);
  step2.receiveShadow = true;
  parent.add(step2);
  addTrackedBoxCollider(world, { minX: -5.6, maxX: -4.0, minY: 0, maxY: 1.0, minZ: -1.5, maxZ: 0.1 });

  const highPlat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 1.8), platMat);
  highPlat.position.set(-4.8, 0.7, -2.1);
  highPlat.receiveShadow = true;
  parent.add(highPlat);
  addTrackedBoxCollider(world, { minX: -5.7, maxX: -3.9, minY: 0, maxY: 1.4, minZ: -3.0, maxZ: -1.2 });

  world.cellAlphaProp = createCellMesh(0x38bdf8, 'EnergyCellAlpha');
  world.cellAlphaProp.position.copy(CELL_ALPHA_SPAWN);
  parent.add(world.cellAlphaProp);

  world.cellAlphaProp.userData = {
    isEnergyCell: true,
    cellId: 'alpha',
    isHeavy: false,
    isHeld: false,
    vel: new THREE.Vector3(0, 0, 0),
    angVel: 0,
    radius: 0.22,
    halfHeight: 0.28,
    throwCooldown: 0,
    spawnPos: CELL_ALPHA_SPAWN,
    label: 'Energy Cell Alpha (Cyan)',
  };
  physicsCrates.push(world.cellAlphaProp);

  // 2. Cell Beta (Violet) located inside the side room on the tech desk
  world.cellBetaProp = createCellMesh(0xa855f7, 'EnergyCellBeta');
  world.cellBetaProp.position.copy(CELL_BETA_SPAWN);
  parent.add(world.cellBetaProp);

  world.cellBetaProp.userData = {
    isEnergyCell: true,
    cellId: 'beta',
    isHeavy: false,
    isHeld: false,
    vel: new THREE.Vector3(0, 0, 0),
    angVel: 0,
    radius: 0.22,
    halfHeight: 0.28,
    throwCooldown: 0,
    spawnPos: CELL_BETA_SPAWN,
    label: 'Energy Cell Beta (Violet)',
  };
  physicsCrates.push(world.cellBetaProp);
}

export function dockEnergyCell(world, cellId) {
  if (world.powerCellsPlaced[cellId]) return;

  // Detach from Rave's hand if holding
  if (heldObject && heldObject.userData && heldObject.userData.cellId === cellId) {
    detachHeldObject();
  }

  const cellObj = cellId === 'alpha' ? world.cellAlphaProp : world.cellBetaProp;
  const socketObj = cellId === 'alpha' ? world.socketAlphaMesh : world.socketBetaMesh;
  if (!cellObj || !socketObj) return;

  // Remove from dynamic physics updates and reparent from hand/scene back to world.group
  const pIdx = physicsCrates.indexOf(cellObj);
  if (pIdx !== -1) physicsCrates.splice(pIdx, 1);
  if (world.group && cellObj.parent !== world.group) {
    world.group.add(cellObj);
  }

  // Snap to socket position
  cellObj.position.copy(socketObj.position);
  cellObj.position.z += 0.22;
  cellObj.rotation.set(Math.PI / 2, 0, 0);

  world.powerCellsPlaced[cellId] = true;
  socketObj.material.emissiveIntensity = 0.9;

  playChime('powerup');
  spawnBurst(cellObj.position, cellId === 'alpha' ? 0x38bdf8 : 0xa855f7, 24, 2.5);

  const count = (world.powerCellsPlaced.alpha ? 1 : 0) + (world.powerCellsPlaced.beta ? 1 : 0);
  world.ui?.showToast(`Aux Power Cell ${cellId.toUpperCase()} seated! [${count}/2 Power Restored]`, 2.5);

  if (world.statusDisplayMesh && world.statusDisplayMesh.userData.redraw) {
    world.statusDisplayMesh.userData.redraw();
  }

  updateHud(world, true);

  if (count === 2) {
    world.ui?.showToast('AUX POWER NOMINAL! Enter security passcode at the Keypad Console.', 3.5);
  }
}
