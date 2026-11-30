// vaultWorld.js — Wave 1 Mini-game 03: The Vault (Escape Room)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { scene, camera, controls, setAtmosphere, resetAtmosphere } from '../scene.js';
import { playChime } from '../audio.js';
import { spawnBurst, spawnShockwave } from '../effects.js';
import {
  clearHeldObject,
  detachHeldObject,
  heldObject,
  getRave,
  fadeTo,
} from '../player.js';
import {
  boxColliders,
  cylinderColliders,
  interactables,
  physicsCrates,
  throwableCubes,
} from '../worlds/worldState.js';
import { ASSET_KITS } from '../worlds/assetPaths.js';

const ACCESS_CODE = '7492';
const SPAWN_POS = new THREE.Vector3(0, 0, 4.5);
const SPAWN_YAW = Math.PI; // Face north toward the vault door

export function createVaultWorld(context) {
  const { onComplete, ui, manager, getMountEpoch } = context || {};

  let mountEpoch = 0;
  let worldGroup = null;
  let elapsedSeconds = 0;
  let isRunning = false;
  let isCompleted = false;

  // Puzzle State
  let powerCellsPlaced = { alpha: false, beta: false };
  let isLaserGateDisabled = false;
  let isPlateWeighted = false;
  let isVaultUnlocked = false;
  let doorOpenT = 0.0; // 0.0 closed -> 1.0 open

  // Interactive 3D Objects & Dynamic Meshes
  let leftDoorMesh = null;
  let rightDoorMesh = null;
  let doorCollider = null;
  let laserGateGroup = null;
  let laserCollider = null;
  let plateButtonMesh = null;
  let crateProp = null;
  let cellAlphaProp = null;
  let cellBetaProp = null;
  let socketAlphaMesh = null;
  let socketBetaMesh = null;
  let statusDisplayMesh = null;
  let coreTokenMesh = null;
  let extractionRingMesh = null;

  const gltfLoader = new GLTFLoader();

  // Helper to safely register box colliders that we might dynamically toggle
  const activeBoxColliders = [];
  function addTrackedBoxCollider(box) {
    boxColliders.push(box);
    activeBoxColliders.push(box);
    return box;
  }
  function removeTrackedBoxCollider(box) {
    const idx = boxColliders.indexOf(box);
    if (idx !== -1) boxColliders.splice(idx, 1);
    const aIdx = activeBoxColliders.indexOf(box);
    if (aIdx !== -1) activeBoxColliders.splice(aIdx, 1);
  }

  // --- Environment Construction ---
  function buildEnvironment() {
    worldGroup = new THREE.Group();
    worldGroup.name = 'VaultWorld';
    scene.add(worldGroup);

    // Dark cyberpunk materials
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x120e24,
      roughness: 0.72,
      metalness: 0.65,
    });
    const sanctumFloorMat = new THREE.MeshStandardMaterial({
      color: 0x1f1635,
      roughness: 0.55,
      metalness: 0.85,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x1e1832,
      roughness: 0.78,
      metalness: 0.5,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x3b2d59,
      roughness: 0.45,
      metalness: 0.8,
    });
    const accentCyan = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const accentViolet = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
    const accentGold = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.4,
      roughness: 0.3,
      metalness: 0.9,
    });

    // 1. Floors
    // Main Chamber: x: [-7.5, 5.0], z: [-5.8, 7.5], y: 0
    const mainFloor = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 13.3), floorMat);
    mainFloor.rotation.x = -Math.PI / 2;
    mainFloor.position.set(-1.25, 0, 0.85);
    mainFloor.receiveShadow = true;
    worldGroup.add(mainFloor);

    // Side Chamber: x: [5.0, 11.5], z: [-2.5, 3.5], y: 0
    const sideFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.0), floorMat);
    sideFloor.rotation.x = -Math.PI / 2;
    sideFloor.position.set(8.25, 0, 0.5);
    sideFloor.receiveShadow = true;
    worldGroup.add(sideFloor);

    // Inner Sanctum Vault: x: [-4.2, 4.2], z: [-12.0, -5.5], y: 0
    const sanctumFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 6.5), sanctumFloorMat);
    sanctumFloor.rotation.x = -Math.PI / 2;
    sanctumFloor.position.set(0, 0, -8.75);
    sanctumFloor.receiveShadow = true;
    worldGroup.add(sanctumFloor);

    // Glowing circuit line trims on floor
    const circuitMat = new THREE.MeshBasicMaterial({
      color: 0x7c3aed,
      transparent: true,
      opacity: 0.6,
    });
    const circuitGeo1 = new THREE.PlaneGeometry(0.12, 10.0);
    const circuit1 = new THREE.Mesh(circuitGeo1, circuitMat);
    circuit1.rotation.x = -Math.PI / 2;
    circuit1.position.set(-1.25, 0.005, 0.85);
    worldGroup.add(circuit1);

    const circuitGeo2 = new THREE.PlaneGeometry(8.0, 0.12);
    const circuit2 = new THREE.Mesh(circuitGeo2, circuitMat);
    circuit2.rotation.x = -Math.PI / 2;
    circuit2.position.set(-1.25, 0.005, 1.0);
    worldGroup.add(circuit2);

    // 2. Bunker Walls (Solid box colliders around perimeter)
    const wallH = 4.2;
    const wallThick = 0.5;

    function createWall(x, z, w, d, col = wallMat) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), col);
      mesh.position.set(x, wallH / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      worldGroup.add(mesh);
      addTrackedBoxCollider({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: 0,
        maxY: wallH,
        minZ: z - d / 2,
        maxZ: z + d / 2,
      });
      return mesh;
    }

    // Outer Main Perimeter
    createWall(-7.5 - wallThick / 2, 0.85, wallThick, 13.3 + wallThick * 2); // West wall
    createWall(-1.25, 7.5 + wallThick / 2, 12.5 + wallThick * 2, wallThick); // South wall
    createWall(5.0 + wallThick / 2, 5.5, wallThick, 4.0); // East wall south section
    createWall(5.0 + wallThick / 2, -4.15, wallThick, 3.3); // East wall north section

    // Side Chamber Perimeter
    createWall(11.5 + wallThick / 2, 0.5, wallThick, 6.0 + wallThick * 2); // Far East wall
    createWall(8.25, 3.5 + wallThick / 2, 6.5, wallThick); // Side south wall
    createWall(8.25, -2.5 - wallThick / 2, 6.5, wallThick); // Side north wall

    // Divider between Main & Side room (leaving a 2.4m doorway at z = 0.5)
    createWall(5.0, 2.6, wallThick, 1.8);
    createWall(5.0, -1.6, wallThick, 1.8);

    // North Wall with Vault Door opening at x = [-2.2, 2.2], z = -5.8
    createWall(-4.85, -5.8 - wallThick / 2, 5.3, wallThick); // North wall left
    createWall(3.6, -5.8 - wallThick / 2, 2.8, wallThick);  // North wall right

    // Inner Sanctum Perimeter
    createWall(-4.2 - wallThick / 2, -8.75, wallThick, 6.5); // Sanctum West wall
    createWall(4.2 + wallThick / 2, -8.75, wallThick, 6.5);  // Sanctum East wall
    createWall(0, -12.0 - wallThick / 2, 8.4 + wallThick * 2, wallThick); // Sanctum Back wall

    // Decorative wall trims & lights
    const ceilingBeamGeo = new THREE.BoxGeometry(12.5, 0.35, 0.5);
    const ceilingBeam = new THREE.Mesh(ceilingBeamGeo, trimMat);
    ceilingBeam.position.set(-1.25, wallH - 0.2, 0.85);
    worldGroup.add(ceilingBeam);

    // 3. Vault Door Aperture & Blast Door Leaves
    const doorFrameW = 4.4;
    const doorH = 3.4;
    const doorThickness = 0.35;
    const doorZ = -5.75;

    // Door Frame header
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(doorFrameW, 0.6, 0.6), trimMat);
    frameTop.position.set(0, doorH + 0.3, doorZ);
    worldGroup.add(frameTop);

    // Left Door Leaf
    const leafGeo = new THREE.BoxGeometry(2.1, doorH, doorThickness);
    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x272042,
      roughness: 0.4,
      metalness: 0.85,
    });
    leftDoorMesh = new THREE.Mesh(leafGeo, doorMat);
    leftDoorMesh.position.set(-1.05, doorH / 2, doorZ);
    leftDoorMesh.castShadow = true;
    worldGroup.add(leftDoorMesh);

    // Right Door Leaf
    rightDoorMesh = new THREE.Mesh(leafGeo, doorMat);
    rightDoorMesh.position.set(1.05, doorH / 2, doorZ);
    rightDoorMesh.castShadow = true;
    worldGroup.add(rightDoorMesh);

    // Door collision: blocks z = -5.75 while closed
    doorCollider = addTrackedBoxCollider({
      minX: -2.1,
      maxX: 2.1,
      minY: 0,
      maxY: doorH,
      minZ: doorZ - doorThickness / 2,
      maxZ: doorZ + doorThickness / 2,
    });

    // Decorative vault lock ring on door face
    const lockRingGeo = new THREE.TorusGeometry(0.55, 0.08, 16, 32);
    const lockRingMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7c3aed, emissiveIntensity: 0.4 });
    const lockRing = new THREE.Mesh(lockRingGeo, lockRingMat);
    lockRing.position.set(0, 1.7, doorZ + 0.19);
    worldGroup.add(lockRing);

    // Overhead Vault Status Display
    buildStatusDisplay(worldGroup, doorZ);

    // 4. Power Sockets flanking the Vault Door
    buildPowerSockets(worldGroup, doorZ);

    // 5. Laser Gate between Main and Side Room
    buildLaserGate(worldGroup);

    // 6. Floor Pressure Plate
    buildPressurePlate(worldGroup);

    // 7. Dynamic Heavy Crate
    buildHeavyCrate(worldGroup);

    // 8. Energy Cells
    buildEnergyCells(worldGroup);

    // 9. Side Room Clue Terminal & Locker
    buildSideRoom(worldGroup);

    // 10. Keypad Console
    buildKeypadConsole(worldGroup);

    // 11. Inner Sanctum Podium & Token Core
    buildSanctum(worldGroup);
  }

  // --- Overhead Holographic Status Display ---
  function buildStatusDisplay(parent, doorZ) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    function redrawDisplay() {
      ctx.fillStyle = '#0a0614';
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 504, 120);

      // Status text
      ctx.fillStyle = '#e9d5ff';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SECURITY STATUS: VAULT MK-VI', 256, 38);

      const pCount = (powerCellsPlaced.alpha ? 1 : 0) + (powerCellsPlaced.beta ? 1 : 0);
      ctx.fillStyle = pCount === 2 ? '#34d399' : '#f87171';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(`AUX POWER: [${pCount}/2 CELLS]`, 150, 84);

      ctx.fillStyle = isVaultUnlocked ? '#34d399' : '#f87171';
      ctx.fillText(`LOCK: [${isVaultUnlocked ? 'UNLOCKED' : 'ENGAGED'}]`, 370, 84);

      if (statusDisplayMesh && statusDisplayMesh.material.map) {
        statusDisplayMesh.material.map.needsUpdate = true;
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    const displayMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
    const displayGeo = new THREE.PlaneGeometry(3.6, 0.9);
    statusDisplayMesh = new THREE.Mesh(displayGeo, displayMat);
    statusDisplayMesh.position.set(0, 3.25, doorZ + 0.32);
    parent.add(statusDisplayMesh);

    statusDisplayMesh.userData.redraw = redrawDisplay;
    redrawDisplay();
  }

  // --- Power Sockets ---
  function buildPowerSockets(parent, doorZ) {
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
    socketAlphaMesh = new THREE.Mesh(socketGeo, socketAlphaMat);
    socketAlphaMesh.position.set(-2.2, 1.1, doorZ + 0.22);
    parent.add(socketAlphaMesh);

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
    socketBetaMesh = new THREE.Mesh(socketGeo, socketBetaMat);
    socketBetaMesh.position.set(2.2, 1.1, doorZ + 0.22);
    parent.add(socketBetaMesh);

    const ringBeta = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.04, 12, 24),
      new THREE.MeshBasicMaterial({ color: 0xa855f7 })
    );
    ringBeta.position.set(2.2, 1.1, doorZ + 0.42);
    parent.add(ringBeta);

    // Interactable for Socket Alpha
    interactables.push({
      position: new THREE.Vector3(-2.2, 1.1, doorZ + 0.5),
      radius: 1.8,
      getLabel: () => {
        if (powerCellsPlaced.alpha) return 'Socket Alpha: [ONLINE]';
        const isHoldingAlpha = heldObject && heldObject.userData && heldObject.userData.cellId === 'alpha';
        return isHoldingAlpha ? '[T] Insert Cell Alpha (Cyan)' : 'Socket Alpha: [CELL REQUIRED]';
      },
      onInteract: () => {
        if (powerCellsPlaced.alpha) return;
        const isHoldingAlpha = heldObject && heldObject.userData && heldObject.userData.cellId === 'alpha';
        if (isHoldingAlpha) {
          dockEnergyCell('alpha');
        } else {
          ui?.showToast('Retrieve Energy Cell Alpha (Cyan) to power this socket.', 2.5);
          playChime('denied');
        }
      },
    });

    // Interactable for Socket Beta
    interactables.push({
      position: new THREE.Vector3(2.2, 1.1, doorZ + 0.5),
      radius: 1.8,
      getLabel: () => {
        if (powerCellsPlaced.beta) return 'Socket Beta: [ONLINE]';
        const isHoldingBeta = heldObject && heldObject.userData && heldObject.userData.cellId === 'beta';
        return isHoldingBeta ? '[T] Insert Cell Beta (Violet)' : 'Socket Beta: [CELL REQUIRED]';
      },
      onInteract: () => {
        if (powerCellsPlaced.beta) return;
        const isHoldingBeta = heldObject && heldObject.userData && heldObject.userData.cellId === 'beta';
        if (isHoldingBeta) {
          dockEnergyCell('beta');
        } else {
          ui?.showToast('Retrieve Energy Cell Beta (Violet) from the side armory.', 2.5);
          playChime('denied');
        }
      },
    });
  }

  // --- Laser Gate ---
  function buildLaserGate(parent) {
    laserGateGroup = new THREE.Group();
    laserGateGroup.position.set(5.0, 0, 0.5);
    parent.add(laserGateGroup);

    // Vertical gate emitters
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
    const postGeo = new THREE.BoxGeometry(0.3, 3.2, 0.3);

    const postSouth = new THREE.Mesh(postGeo, postMat);
    postSouth.position.set(0, 1.6, -1.05);
    laserGateGroup.add(postSouth);

    const postNorth = new THREE.Mesh(postGeo, postMat);
    postNorth.position.set(0, 1.6, 1.05);
    laserGateGroup.add(postNorth);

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
      laserGateGroup.add(beam);
      beams.push(beam);
    }
    laserGateGroup.userData.beams = beams;

    // Laser box collider
    laserCollider = addTrackedBoxCollider({
      minX: 4.8,
      maxX: 5.2,
      minY: 0,
      maxY: 3.2,
      minZ: -0.6,
      maxZ: 1.6,
    });
  }

  function setLaserGateState(disabled) {
    if (isLaserGateDisabled === disabled) return;
    isLaserGateDisabled = disabled;

    if (disabled) {
      removeTrackedBoxCollider(laserCollider);
      if (laserGateGroup && laserGateGroup.userData.beams) {
        laserGateGroup.userData.beams.forEach((b) => (b.visible = false));
      }
      playChime('switch');
      spawnShockwave(new THREE.Vector3(5.0, 0.2, 0.5), 0x22c55e);
      ui?.showToast('Security Laser Grid: DEACTIVATED', 2.0);
    } else {
      addTrackedBoxCollider(laserCollider);
      if (laserGateGroup && laserGateGroup.userData.beams) {
        laserGateGroup.userData.beams.forEach((b) => (b.visible = true));
      }
      playChime('switch');
    }
  }

  // --- Floor Pressure Plate ---
  function buildPressurePlate(parent) {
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
    plateButtonMesh = new THREE.Mesh(btnGeo, btnMat);
    plateButtonMesh.position.y = 0.08;
    plateButtonMesh.receiveShadow = true;
    plateGroup.add(plateButtonMesh);

    // Neon conduit line leading from plate to laser gate
    const lineGeo = new THREE.PlaneGeometry(2.5, 0.08);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.6 });
    const conduit = new THREE.Mesh(lineGeo, lineMat);
    conduit.rotation.x = -Math.PI / 2;
    conduit.position.set(3.75, 0.005, 0.8);
    parent.add(conduit);
  }

  // --- Dynamic Heavy Crate ---
  function buildHeavyCrate(parent) {
    const crateGeo = new THREE.BoxGeometry(0.72, 0.72, 0.72);
    const crateMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      emissive: 0x334155,
      emissiveIntensity: 0.2,
      roughness: 0.5,
      metalness: 0.7,
    });
    crateProp = new THREE.Mesh(crateGeo, crateMat);
    crateProp.position.set(-3.5, 0.36, 2.8);
    crateProp.castShadow = true;
    crateProp.receiveShadow = true;
    parent.add(crateProp);

    crateProp.userData = {
      isHeavy: true,
      isHeld: false,
      vel: new THREE.Vector3(0, 0, 0),
      throwCooldown: 0,
      label: 'Reinforced Security Crate',
    };
    physicsCrates.push(crateProp);
  }

  // --- Energy Cells ---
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

  function buildEnergyCells(parent) {
    // 1. Cell Alpha (Cyan) on high platform at (-4.8, 1.4, -1.5)
    // Build platform stairs/ramp to reach it
    const platMat = new THREE.MeshStandardMaterial({ color: 0x272042, metalness: 0.7, roughness: 0.4 });
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.6), platMat);
    step1.position.set(-4.8, 0.25, 0.5);
    step1.receiveShadow = true;
    parent.add(step1);
    addTrackedBoxCollider({ minX: -5.6, maxX: -4.0, minY: 0, maxY: 0.5, minZ: -0.3, maxZ: 1.3 });

    const step2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.6), platMat);
    step2.position.set(-4.8, 0.5, -0.7);
    step2.receiveShadow = true;
    parent.add(step2);
    addTrackedBoxCollider({ minX: -5.6, maxX: -4.0, minY: 0, maxY: 1.0, minZ: -1.5, maxZ: 0.1 });

    const highPlat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 1.8), platMat);
    highPlat.position.set(-4.8, 0.7, -2.1);
    highPlat.receiveShadow = true;
    parent.add(highPlat);
    addTrackedBoxCollider({ minX: -5.7, maxX: -3.9, minY: 0, maxY: 1.4, minZ: -3.0, maxZ: -1.2 });

    cellAlphaProp = createCellMesh(0x38bdf8, 'EnergyCellAlpha');
    cellAlphaProp.position.set(-4.8, 1.72, -2.1);
    parent.add(cellAlphaProp);

    cellAlphaProp.userData = {
      isEnergyCell: true,
      cellId: 'alpha',
      isHeavy: false,
      isHeld: false,
      vel: new THREE.Vector3(0, 0, 0),
      throwCooldown: 0,
      label: 'Energy Cell Alpha (Cyan)',
    };
    physicsCrates.push(cellAlphaProp);

    // 2. Cell Beta (Violet) located inside the side room on a tech desk at (8.5, 0.95, 0.2)
    cellBetaProp = createCellMesh(0xa855f7, 'EnergyCellBeta');
    cellBetaProp.position.set(8.5, 0.95, 0.2);
    parent.add(cellBetaProp);

    cellBetaProp.userData = {
      isEnergyCell: true,
      cellId: 'beta',
      isHeavy: false,
      isHeld: false,
      vel: new THREE.Vector3(0, 0, 0),
      throwCooldown: 0,
      label: 'Energy Cell Beta (Violet)',
    };
    physicsCrates.push(cellBetaProp);
  }

  // --- Dock Energy Cell into Socket ---
  function dockEnergyCell(cellId) {
    if (powerCellsPlaced[cellId]) return;

    // Detach from Rave's hand if holding
    if (heldObject && heldObject.userData && heldObject.userData.cellId === cellId) {
      detachHeldObject();
    }

    const cellObj = cellId === 'alpha' ? cellAlphaProp : cellBetaProp;
    const socketObj = cellId === 'alpha' ? socketAlphaMesh : socketBetaMesh;
    if (!cellObj || !socketObj) return;

    // Remove from dynamic physics updates
    const pIdx = physicsCrates.indexOf(cellObj);
    if (pIdx !== -1) physicsCrates.splice(pIdx, 1);

    // Snap to socket position
    cellObj.position.copy(socketObj.position);
    cellObj.position.z += 0.22;
    cellObj.rotation.set(Math.PI / 2, 0, 0);

    powerCellsPlaced[cellId] = true;
    socketObj.material.emissiveIntensity = 0.9;

    playChime('powerup');
    spawnBurst(cellObj.position, cellId === 'alpha' ? 0x38bdf8 : 0xa855f7, 24, 2.5);

    const count = (powerCellsPlaced.alpha ? 1 : 0) + (powerCellsPlaced.beta ? 1 : 0);
    ui?.showToast(`Aux Power Cell ${cellId.toUpperCase()} seated! [${count}/2 Power Restored]`, 2.5);

    if (statusDisplayMesh && statusDisplayMesh.userData.redraw) {
      statusDisplayMesh.userData.redraw();
    }

    if (count === 2) {
      ui?.showToast('AUX POWER NOMINAL! Enter security passcode at the Keypad Console.', 3.5);
    }
  }

  // --- Side Room (Armory & Clue Terminal) ---
  function buildSideRoom(parent) {
    const sideDeskGeo = new THREE.BoxGeometry(2.4, 0.8, 1.2);
    const sideDeskMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 });
    const sideDesk = new THREE.Mesh(sideDeskGeo, sideDeskMat);
    sideDesk.position.set(8.5, 0.4, 0.2);
    sideDesk.castShadow = true;
    sideDesk.receiveShadow = true;
    parent.add(sideDesk);
    addTrackedBoxCollider({ minX: 7.3, maxX: 9.7, minY: 0, maxY: 0.8, minZ: -0.4, maxZ: 0.8 });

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
    addTrackedBoxCollider({ minX: 7.7, maxX: 9.3, minY: 0, maxY: 2.4, minZ: -2.4, maxZ: -1.8 });

    // Interactable for Clue Terminal
    interactables.push({
      position: new THREE.Vector3(8.5, 0.8, 0.2),
      radius: 1.8,
      getLabel: () => '[T] Read Security Terminal Log',
      onInteract: () => {
        ui?.openVaultClueModal();
      },
    });
  }

  // --- Keypad Console (Main Room) ---
  function buildKeypadConsole(parent) {
    const consoleGeo = new THREE.BoxGeometry(0.8, 1.0, 0.6);
    const consoleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
    const consoleMesh = new THREE.Mesh(consoleGeo, consoleMat);
    consoleMesh.position.set(-3.8, 0.5, -5.2);
    consoleMesh.castShadow = true;
    parent.add(consoleMesh);
    addTrackedBoxCollider({ minX: -4.2, maxX: -3.4, minY: 0, maxY: 1.0, minZ: -5.5, maxZ: -4.9 });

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
        const count = (powerCellsPlaced.alpha ? 1 : 0) + (powerCellsPlaced.beta ? 1 : 0);
        ui?.openVaultKeypadModal({
          powerCount: count,
          maxPower: 2,
          isUnlocked: isVaultUnlocked,
          onSubmitCode: (code) => handleCodeEntry(code),
          onHint: () => {
            ui?.showToast('Clue: Check the computer log inside the armory side room.', 3.0);
          },
        });
      },
    });
  }

  function handleCodeEntry(code) {
    const count = (powerCellsPlaced.alpha ? 1 : 0) + (powerCellsPlaced.beta ? 1 : 0);
    if (count < 2) {
      ui?.setVaultKeypadFeedback('ERROR: AUX POWER OFFLINE (X/2 CELLS)', true);
      playChime('denied');
      return;
    }

    if (code === ACCESS_CODE) {
      ui?.setVaultKeypadFeedback('ACCESS GRANTED // UNLOCKING VAULT...', false);
      playChime('unlock');
      unlockVault();
      setTimeout(() => {
        ui?.closeVaultKeypadModal();
      }, 700);
    } else {
      ui?.setVaultKeypadFeedback('ACCESS DENIED // INVALID CODE', true);
      playChime('denied');
    }
  }

  function unlockVault() {
    if (isVaultUnlocked) return;
    isVaultUnlocked = true;

    // Remove door collider
    removeTrackedBoxCollider(doorCollider);

    if (statusDisplayMesh && statusDisplayMesh.userData.redraw) {
      statusDisplayMesh.userData.redraw();
    }

    spawnBurst(new THREE.Vector3(0, 1.8, -5.75), 0xa855f7, 36, 3.5);
    spawnShockwave(new THREE.Vector3(0, 0.2, -5.75), 0x38bdf8);
    ui?.showToast('VAULT BLAST DOORS OPENING! Retrieve the Core Token.', 3.5);
  }

  // --- Inner Sanctum Vault ---
  function buildSanctum(parent) {
    // Pedestal at (0, 0.35, -9.0)
    const pedGeo = new THREE.CylinderGeometry(0.8, 1.0, 0.7, 24);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x3b2d59,
      metalness: 0.85,
      roughness: 0.3,
    });
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.set(0, 0.35, -9.0);
    ped.receiveShadow = true;
    parent.add(ped);
    cylinderColliders.push({ x: 0, z: -9.0, radius: 0.9, minY: 0, maxY: 0.7 });

    // Rotating Golden Vault Core Token
    const coreGeo = new THREE.OctahedronGeometry(0.45, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.9,
    });
    coreTokenMesh = new THREE.Mesh(coreGeo, coreMat);
    coreTokenMesh.position.set(0, 1.25, -9.0);
    parent.add(coreTokenMesh);

    // Extraction Ring on floor around podium
    const ringGeo = new THREE.RingGeometry(1.2, 1.35, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
    });
    extractionRingMesh = new THREE.Mesh(ringGeo, ringMat);
    extractionRingMesh.rotation.x = -Math.PI / 2;
    extractionRingMesh.position.set(0, 0.015, -9.0);
    parent.add(extractionRingMesh);
  }

  // --- Mini-game Lifecycle ---
  return {
    id: 'vault',
    name: 'The Vault',
    subtitle: 'Escape Room',
    spawnPosition: SPAWN_POS,
    spawnYaw: SPAWN_YAW,
    baseFloorY: 0.0,
    resetButtonLabel: 'Restart Vault',

    mount(uiRef) {
      mountEpoch = getMountEpoch ? getMountEpoch() : Date.now();
      setAtmosphere({
        skyColor: 0x080410,
        groundColor: 0x140e24,
        ambientColor: 0x3b2d59,
        ambientIntensity: 0.7,
        sunColor: 0xa855f7,
        sunIntensity: 0.9,
        sunPos: [6, 12, 8],
        fogColor: 0x080410,
        fogNear: 12,
        fogFar: 36,
        shadowCamSize: 18,
      });

      buildEnvironment();

      uiRef?.setObjective('Restore power with 2 cells, weigh the pressure plate, and unlock the vault!');
      uiRef?.setStat1('Escape Time:', '0.0s');
      uiRef?.setStat2('Vault Power:', '0 / 2 Cells');
    },

    start() {
      isRunning = true;
      isCompleted = false;
      elapsedSeconds = 0;
    },

    update(dt) {
      if (!worldGroup) return;

      const rave = getRave();
      if (isRunning && !isCompleted) {
        elapsedSeconds += dt;
        ui?.setStat1('Escape Time:', `${elapsedSeconds.toFixed(1)}s`);

        const pCount = (powerCellsPlaced.alpha ? 1 : 0) + (powerCellsPlaced.beta ? 1 : 0);
        ui?.setStat2('Vault Power:', `${pCount} / 2 Cells`);
      }

      // 1. Evaluate Pressure Plate Weight
      if (rave && plateButtonMesh) {
        const platePos = new THREE.Vector3(2.5, 0, 1.0);
        const raveDist = Math.hypot(rave.position.x - platePos.x, rave.position.z - platePos.z);
        const isRaveOnPlate = raveDist < 0.85 && rave.position.y <= 0.35;

        let isCrateOnPlate = false;
        if (crateProp && !crateProp.userData.isHeld) {
          const crateDist = Math.hypot(crateProp.position.x - platePos.x, crateProp.position.z - platePos.z);
          if (crateDist < 0.85 && crateProp.position.y <= 0.55) {
            isCrateOnPlate = true;
          }
        }

        const weighted = isRaveOnPlate || isCrateOnPlate;
        if (weighted !== isPlateWeighted) {
          isPlateWeighted = weighted;
          setLaserGateState(weighted);
        }

        // Animate button depression (y: 0.08 unweighted -> 0.02 weighted)
        const targetBtnY = isPlateWeighted ? 0.02 : 0.08;
        plateButtonMesh.position.y = THREE.MathUtils.lerp(plateButtonMesh.position.y, targetBtnY, dt * 12);
      }

      // 2. Animate Vault Blast Doors opening
      if (isVaultUnlocked && doorOpenT < 1.0) {
        doorOpenT = Math.min(1.0, doorOpenT + dt * 0.7);
        if (leftDoorMesh && rightDoorMesh) {
          leftDoorMesh.position.x = THREE.MathUtils.lerp(-1.05, -2.85, doorOpenT);
          rightDoorMesh.position.x = THREE.MathUtils.lerp(1.05, 2.85, doorOpenT);
        }
      }

      // 3. Auto-dock energy cells if thrown or placed near sockets
      if (!powerCellsPlaced.alpha && cellAlphaProp && socketAlphaMesh && !cellAlphaProp.userData.isHeld) {
        const d = cellAlphaProp.position.distanceTo(socketAlphaMesh.position);
        if (d < 0.95) {
          dockEnergyCell('alpha');
        }
      }
      if (!powerCellsPlaced.beta && cellBetaProp && socketBetaMesh && !cellBetaProp.userData.isHeld) {
        const d = cellBetaProp.position.distanceTo(socketBetaMesh.position);
        if (d < 0.95) {
          dockEnergyCell('beta');
        }
      }

      // 4. Repel from laser gate with spark if touched while active
      if (!isLaserGateDisabled && rave) {
        if (Math.abs(rave.position.x - 5.0) < 0.4 && rave.position.z >= -0.6 && rave.position.z <= 1.6 && rave.position.y < 3.0) {
          rave.position.x = 4.35;
          playChime('denied');
          spawnBurst(new THREE.Vector3(4.9, rave.position.y + 0.6, rave.position.z), 0xef4444, 8, 1.5);
        }
      }

      // 5. Rotate and bob Core Token
      if (coreTokenMesh) {
        coreTokenMesh.rotation.y += dt * 1.5;
        coreTokenMesh.rotation.x = Math.sin(elapsedSeconds * 2.0) * 0.15;
        coreTokenMesh.position.y = 1.25 + Math.sin(elapsedSeconds * 3.0) * 0.08;
      }
      if (extractionRingMesh) {
        extractionRingMesh.rotation.z += dt * 0.5;
      }

      // 6. Extraction / Victory check
      if (isVaultUnlocked && !isCompleted && rave) {
        const distToPodium = Math.hypot(rave.position.x - 0, rave.position.z - (-9.0));
        if (distToPodium < 1.4 && rave.position.y < 0.6) {
          this.finish({ outcome: 'win' });
        }
      }
    },

    finish(result) {
      if (isCompleted) return;
      isCompleted = true;
      isRunning = false;

      playChime('victory');
      spawnShockwave(new THREE.Vector3(0, 0.2, -9.0), 0xfbbf24);
      spawnBurst(new THREE.Vector3(0, 1.2, -9.0), 0xfbbf24, 45, 4.0);
      fadeTo('Celebrate', 0.2);

      ui?.showToast('VAULT SECURITY BREACHED // ESCAPE SUCCESSFUL!', 4.0);

      if (typeof onComplete === 'function') {
        onComplete({
          outcome: 'win',
          elapsedSeconds: Math.round(elapsedSeconds * 10) / 10,
          summary: `Escaped the Vault in ${elapsedSeconds.toFixed(1)}s!`,
        });
      }
    },

    reset(uiRef) {
      this.start();
      powerCellsPlaced = { alpha: false, beta: false };
      isLaserGateDisabled = false;
      isPlateWeighted = false;
      isVaultUnlocked = false;
      doorOpenT = 0.0;

      if (leftDoorMesh && rightDoorMesh) {
        leftDoorMesh.position.x = -1.05;
        rightDoorMesh.position.x = 1.05;
      }

      // Re-add door collider if missing
      if (!boxColliders.includes(doorCollider)) {
        addTrackedBoxCollider(doorCollider);
      }

      // Reset laser gate
      setLaserGateState(false);

      // Reset crate
      if (crateProp) {
        crateProp.position.set(-3.5, 0.36, 2.8);
        crateProp.userData.vel.set(0, 0, 0);
        crateProp.userData.isHeld = false;
        if (!physicsCrates.includes(crateProp)) physicsCrates.push(crateProp);
      }

      // Reset cells
      if (cellAlphaProp) {
        cellAlphaProp.position.set(-4.8, 1.72, -2.1);
        cellAlphaProp.rotation.set(0, 0, 0);
        cellAlphaProp.userData.vel.set(0, 0, 0);
        cellAlphaProp.userData.isHeld = false;
        if (!physicsCrates.includes(cellAlphaProp)) physicsCrates.push(cellAlphaProp);
      }
      if (cellBetaProp) {
        cellBetaProp.position.set(8.5, 0.95, 0.2);
        cellBetaProp.rotation.set(0, 0, 0);
        cellBetaProp.userData.vel.set(0, 0, 0);
        cellBetaProp.userData.isHeld = false;
        if (!physicsCrates.includes(cellBetaProp)) physicsCrates.push(cellBetaProp);
      }

      // Reset sockets
      if (socketAlphaMesh) socketAlphaMesh.material.emissiveIntensity = 0.3;
      if (socketBetaMesh) socketBetaMesh.material.emissiveIntensity = 0.3;

      if (statusDisplayMesh && statusDisplayMesh.userData.redraw) {
        statusDisplayMesh.userData.redraw();
      }

      uiRef?.setObjective('Restore power with 2 cells, weigh the pressure plate, and unlock the vault!');
    },

    dispose() {
      isRunning = false;
      isCompleted = false;

      // Close any open vault modals
      ui?.closeVaultKeypadModal?.();
      ui?.closeVaultClueModal?.();

      // Clear colliders
      activeBoxColliders.forEach((box) => {
        const idx = boxColliders.indexOf(box);
        if (idx !== -1) boxColliders.splice(idx, 1);
      });
      activeBoxColliders.length = 0;

      // Clear cylinder colliders registered in sanctum
      const cIdx = cylinderColliders.findIndex((c) => c.x === 0 && c.z === -9.0);
      if (cIdx !== -1) cylinderColliders.splice(cIdx, 1);

      // Remove world group from scene
      if (worldGroup) {
        worldGroup.traverse((child) => {
          if (child.isMesh) {
            child.geometry?.dispose();
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => m?.dispose());
            } else {
              child.material?.dispose();
            }
          }
        });
        scene.remove(worldGroup);
        worldGroup = null;
      }

      resetAtmosphere();
    },

    unmount() {
      this.dispose();
    },
  };
}
