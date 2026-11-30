import * as THREE from 'three';
import { addTrackedBoxCollider, removeTrackedBoxCollider } from './colliders.js';
import { playChime } from '../../audio.js';
import { spawnShockwave, spawnBurst } from '../../effects.js';
import { physicsCrates, interactables } from '../../worlds/worldState.js';
import { ACCESS_CODE, CRATE_SPAWN } from './config.js';
import { updateHud } from './hud.js';

export function buildLaserGate(world, parent) {
  world.laserGateGroup = new THREE.Group();
  world.laserGateGroup.position.set(5.0, 0, 0.5);
  parent.add(world.laserGateGroup);

  // Vertical gate emitters
  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
  const postGeo = new THREE.BoxGeometry(0.3, 3.2, 0.3);

  const postSouth = new THREE.Mesh(postGeo, postMat);
  postSouth.position.set(0, 1.6, -1.05);
  world.laserGateGroup.add(postSouth);

  const postNorth = new THREE.Mesh(postGeo, postMat);
  postNorth.position.set(0, 1.6, 1.05);
  world.laserGateGroup.add(postNorth);

  // 3 Horizontal glowing red laser beams
  const laserMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.85,
  });
  const laserGeo = new THREE.CylinderGeometry(0.025, 0.025, 2.0, 12);
  laserGeo.rotateX(Math.PI / 2);

  const beams = [];
  for (let i = 0; i < 3; i++) {
    const beam = new THREE.Mesh(laserGeo, laserMat);
    beam.position.set(0, 0.6 + i * 0.9, 0);
    world.laserGateGroup.add(beam);
    beams.push(beam);
  }
  world.laserGateGroup.userData.beams = beams;

  // Laser box collider
  world.laserCollider = addTrackedBoxCollider(world, {
    minX: 4.8,
    maxX: 5.2,
    minY: 0,
    maxY: 3.2,
    minZ: -0.6,
    maxZ: 1.6,
  });
}

export function setLaserGateState(world, disabled) {
  if (world.isLaserGateDisabled === disabled) return;
  world.isLaserGateDisabled = disabled;

  if (disabled) {
    removeTrackedBoxCollider(world, world.laserCollider);
    if (world.laserGateGroup && world.laserGateGroup.userData.beams) {
      world.laserGateGroup.userData.beams.forEach((b) => (b.visible = false));
    }
    playChime('switch');
    spawnShockwave(new THREE.Vector3(5.0, 0.2, 0.5), 0x22c55e);
    world.ui?.showToast('Security Laser Grid: DEACTIVATED', 2.0);
  } else {
    addTrackedBoxCollider(world, world.laserCollider);
    if (world.laserGateGroup && world.laserGateGroup.userData.beams) {
      world.laserGateGroup.userData.beams.forEach((b) => (b.visible = true));
    }
    playChime('switch');
  }
}

export function buildPressurePlate(world, parent) {
  const platePos = new THREE.Vector3(2.5, 0, 1.0);
  const plateGroup = new THREE.Group();
  plateGroup.position.copy(platePos);
  parent.add(plateGroup);

  // Plate base rim
  const rimGeo = new THREE.BoxGeometry(1.6, 0.08, 1.6);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.4 });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.position.y = 0.04;
  rim.receiveShadow = true;
  plateGroup.add(rim);

  // Depressible button core
  const btnGeo = new THREE.BoxGeometry(1.3, 0.08, 1.3);
  const btnMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x22c55e,
    emissiveIntensity: 0.35,
    metalness: 0.7,
    roughness: 0.3,
  });
  world.plateButtonMesh = new THREE.Mesh(btnGeo, btnMat);
  world.plateButtonMesh.position.y = 0.08;
  world.plateButtonMesh.receiveShadow = true;
  plateGroup.add(world.plateButtonMesh);

  // Neon conduit line leading from plate to laser gate
  const lineGeo = new THREE.PlaneGeometry(2.5, 0.08);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.6 });
  const conduit = new THREE.Mesh(lineGeo, lineMat);
  conduit.rotation.x = -Math.PI / 2;
  conduit.position.set(3.75, 0.005, 0.8);
  parent.add(conduit);
}

export function buildHeavyCrate(world, parent) {
  const crateGeo = new THREE.BoxGeometry(0.72, 0.72, 0.72);
  const crateMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    emissive: 0x334155,
    emissiveIntensity: 0.2,
    roughness: 0.5,
    metalness: 0.7,
  });
  world.crateProp = new THREE.Mesh(crateGeo, crateMat);
  world.crateProp.position.copy(CRATE_SPAWN);
  world.crateProp.castShadow = true;
  world.crateProp.receiveShadow = true;
  parent.add(world.crateProp);

  world.crateProp.userData = {
    isHeavy: true,
    isHeld: false,
    vel: new THREE.Vector3(0, 0, 0),
    angVel: 0,
    radius: 0.48,
    halfHeight: 0.36,
    throwCooldown: 0,
    spawnPos: CRATE_SPAWN,
    label: 'Reinforced Security Crate',
  };
  physicsCrates.push(world.crateProp);
}

export function buildSideRoom(world, parent) {
  const sideDeskGeo = new THREE.BoxGeometry(2.4, 0.8, 1.2);
  const sideDeskMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 });
  const sideDesk = new THREE.Mesh(sideDeskGeo, sideDeskMat);
  sideDesk.position.set(8.5, 0.4, 0.2);
  sideDesk.castShadow = true;
  sideDesk.receiveShadow = true;
  parent.add(sideDesk);
  addTrackedBoxCollider(world, { minX: 7.3, maxX: 9.7, minY: 0, maxY: 0.8, minZ: -0.4, maxZ: 0.8 });

  // Terminal console on desk
  const termGeo = new THREE.BoxGeometry(0.8, 0.6, 0.5);
  const termMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.3 });
  const term = new THREE.Mesh(termGeo, termMat);
  term.position.set(8.5, 1.1, 0.5);
  parent.add(term);

  // Glowing screen showing clue
  const screenGeo = new THREE.PlaneGeometry(0.65, 0.4);
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 256;
  screenCanvas.height = 160;
  const sCtx = screenCanvas.getContext('2d');
  sCtx.fillStyle = '#060212';
  sCtx.fillRect(0, 0, 256, 160);
  sCtx.strokeStyle = '#a855f7';
  sCtx.lineWidth = 4;
  sCtx.strokeRect(2, 2, 252, 156);
  sCtx.fillStyle = '#a855f7';
  sCtx.font = 'bold 20px sans-serif';
  sCtx.textAlign = 'center';
  sCtx.fillText('SECURITY DIRECTIVE', 128, 36);
  sCtx.fillStyle = '#38bdf8';
  sCtx.font = 'bold 36px monospace';
  sCtx.fillText('CODE: 7492', 128, 88);
  sCtx.fillStyle = '#94a3b8';
  sCtx.font = '14px sans-serif';
  sCtx.fillText('AUX CELLS REQUIRED', 128, 128);

  const screenTex = new THREE.CanvasTexture(screenCanvas);
  const screenMesh = new THREE.Mesh(screenGeo, new THREE.MeshBasicMaterial({ map: screenTex }));
  screenMesh.position.set(8.5, 1.15, 0.24);
  screenMesh.rotation.y = Math.PI;
  parent.add(screenMesh);

  // Wall locker storage
  const lockerGeo = new THREE.BoxGeometry(1.6, 2.4, 0.6);
  const lockerMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.4 });
  const locker = new THREE.Mesh(lockerGeo, lockerMat);
  locker.position.set(8.5, 1.2, -2.1);
  parent.add(locker);
  addTrackedBoxCollider(world, { minX: 7.7, maxX: 9.3, minY: 0, maxY: 2.4, minZ: -2.4, maxZ: -1.8 });

  // Interactable for Clue Terminal
  interactables.push({
    position: new THREE.Vector3(8.5, 0.8, 0.2),
    radius: 1.8,
    getLabel: () => '[T] Read Security Terminal Log',
    onInteract: () => {
      world.ui?.openVaultClueModal();
    },
  });
}

export function buildKeypadConsole(world, parent) {
  const consoleGeo = new THREE.BoxGeometry(0.8, 1.0, 0.6);
  const consoleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
  const consoleMesh = new THREE.Mesh(consoleGeo, consoleMat);
  consoleMesh.position.set(-3.8, 0.5, -5.2);
  consoleMesh.castShadow = true;
  parent.add(consoleMesh);
  addTrackedBoxCollider(world, { minX: -4.2, maxX: -3.4, minY: 0, maxY: 1.0, minZ: -5.5, maxZ: -4.9 });

  // Keypad screen on console face
  const padGeo = new THREE.PlaneGeometry(0.5, 0.35);
  const padMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
  const padMesh = new THREE.Mesh(padGeo, padMat);
  padMesh.position.set(-3.8, 0.85, -4.89);
  parent.add(padMesh);

  // Interactable for Keypad
  interactables.push({
    position: new THREE.Vector3(-3.8, 0.85, -4.8),
    radius: 2.0,
    getLabel: () => '[T] Access Security Keypad',
    onInteract: () => {
      const count = (world.powerCellsPlaced.alpha ? 1 : 0) + (world.powerCellsPlaced.beta ? 1 : 0);
      world.ui?.openVaultKeypadModal({
        powerCount: count,
        maxPower: 2,
        isUnlocked: world.isVaultUnlocked,
        onSubmitCode: (code) => handleCodeEntry(world, code),
        onHint: () => {
          world.ui?.showToast('Clue: Check the computer log inside the armory side room.', 3.0);
        },
      });
    },
  });
}

function handleCodeEntry(world, code) {
  const ui = world.uiRef || world.ui;
  const count = (world.powerCellsPlaced.alpha ? 1 : 0) + (world.powerCellsPlaced.beta ? 1 : 0);
  if (count < 2) {
    ui?.setVaultKeypadFeedback(`ERROR: AUX POWER OFFLINE (${count}/2 CELLS)`, true);
    playChime('denied');
    return;
  }

  if (code === ACCESS_CODE) {
    ui?.setVaultKeypadFeedback('ACCESS GRANTED // UNLOCKING VAULT...', false);
    playChime('unlock');
    unlockVault(world);
    if (world.unlockCloseTimer) clearTimeout(world.unlockCloseTimer);
    world.unlockCloseTimer = setTimeout(() => {
      world.unlockCloseTimer = null;
      if (!world.disposed) ui?.closeVaultKeypadModal();
    }, 700);
  } else {
    ui?.setVaultKeypadFeedback('ACCESS DENIED // INVALID CODE', true);
    playChime('denied');
  }
}

function unlockVault(world) {
  if (world.isVaultUnlocked) return;
  world.isVaultUnlocked = true;

  // Remove door collider & hide floating door lock ring
  removeTrackedBoxCollider(world, world.doorCollider);
  if (world.lockRingMesh) world.lockRingMesh.visible = false;

  if (world.statusDisplayMesh && world.statusDisplayMesh.userData.redraw) {
    world.statusDisplayMesh.userData.redraw();
  }

  updateHud(world, true);

  spawnBurst(new THREE.Vector3(0, 1.8, -5.75), 0xa855f7, 36, 3.5);
  spawnShockwave(new THREE.Vector3(0, 0.2, -5.75), 0x38bdf8);
  (world.uiRef || world.ui)?.showToast('VAULT BLAST DOORS OPENING! Retrieve the Core Token.', 3.5);
}
