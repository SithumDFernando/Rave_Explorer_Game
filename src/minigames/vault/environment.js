import * as THREE from 'three';
import { scene } from '../../scene.js';
import { addTrackedBoxCollider } from './colliders.js';
import { buildPowerSockets, buildEnergyCells } from './powerCells.js';
import {
  buildLaserGate,
  buildPressurePlate,
  buildHeavyCrate,
  buildSideRoom,
  buildKeypadConsole,
} from './security.js';
import { cylinderColliders } from '../../worlds/worldState.js';

export function buildEnvironment(world) {
  world.group = new THREE.Group();
  world.group.name = 'VaultWorld';
  scene.add(world.group);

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

  // 1. Floors
  // Main Chamber: x: [-7.5, 5.0], z: [-5.8, 7.5], y: 0
  const mainFloor = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 13.3), floorMat);
  mainFloor.rotation.x = -Math.PI / 2;
  mainFloor.position.set(-1.25, 0, 0.85);
  mainFloor.receiveShadow = true;
  world.group.add(mainFloor);

  // Side Chamber: x: [5.0, 11.5], z: [-2.5, 3.5], y: 0
  const sideFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.0), floorMat);
  sideFloor.rotation.x = -Math.PI / 2;
  sideFloor.position.set(8.25, 0, 0.5);
  sideFloor.receiveShadow = true;
  world.group.add(sideFloor);

  // Inner Sanctum Vault: x: [-4.2, 4.2], z: [-12.0, -5.5], y: 0
  const sanctumFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 6.5), sanctumFloorMat);
  sanctumFloor.rotation.x = -Math.PI / 2;
  sanctumFloor.position.set(0, 0, -8.75);
  sanctumFloor.receiveShadow = true;
  world.group.add(sanctumFloor);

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
  world.group.add(circuit1);

  const circuitGeo2 = new THREE.PlaneGeometry(8.0, 0.12);
  const circuit2 = new THREE.Mesh(circuitGeo2, circuitMat);
  circuit2.rotation.x = -Math.PI / 2;
  circuit2.position.set(-1.25, 0.005, 1.0);
  world.group.add(circuit2);

  // 2. Bunker Walls (Solid box colliders around perimeter)
  const wallH = 4.2;
  const wallThick = 0.5;

  function createWall(x, z, w, d, col = wallMat) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), col);
    mesh.position.set(x, wallH / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    world.group.add(mesh);
    addTrackedBoxCollider(world, {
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
  world.group.add(ceilingBeam);

  // 3. Vault Door Aperture & Blast Door Leaves
  const doorFrameW = 4.4;
  const doorH = 3.4;
  const doorThickness = 0.35;
  const doorZ = -5.75;

  // Door Frame header
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(doorFrameW, 0.6, 0.6), trimMat);
  frameTop.position.set(0, doorH + 0.3, doorZ);
  world.group.add(frameTop);

  // Left Door Leaf
  const leafGeo = new THREE.BoxGeometry(2.1, doorH, doorThickness);
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x272042,
    roughness: 0.4,
    metalness: 0.85,
  });
  world.leftDoorMesh = new THREE.Mesh(leafGeo, doorMat);
  world.leftDoorMesh.position.set(-1.05, doorH / 2, doorZ);
  world.leftDoorMesh.castShadow = true;
  world.group.add(world.leftDoorMesh);

  // Right Door Leaf
  world.rightDoorMesh = new THREE.Mesh(leafGeo, doorMat);
  world.rightDoorMesh.position.set(1.05, doorH / 2, doorZ);
  world.rightDoorMesh.castShadow = true;
  world.group.add(world.rightDoorMesh);

  // Door collision: blocks z = -5.75 while closed
  world.doorCollider = addTrackedBoxCollider(world, {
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
  world.lockRingMesh = new THREE.Mesh(lockRingGeo, lockRingMat);
  world.lockRingMesh.position.set(0, 1.7, doorZ + 0.19);
  world.group.add(world.lockRingMesh);

  // Overhead Vault Status Display
  buildStatusDisplay(world, world.group, doorZ);

  // 4. Power Sockets flanking the Vault Door
  buildPowerSockets(world, world.group, doorZ);

  // 5. Laser Gate between Main and Side Room
  buildLaserGate(world, world.group);

  // 6. Floor Pressure Plate
  buildPressurePlate(world, world.group);

  // 7. Dynamic Heavy Crate
  buildHeavyCrate(world, world.group);

  // 8. Energy Cells
  buildEnergyCells(world, world.group);

  // 9. Side Room Clue Terminal & Locker
  buildSideRoom(world, world.group);

  // 10. Keypad Console
  buildKeypadConsole(world, world.group);

  // 11. Inner Sanctum Podium & Token Core
  buildSanctum(world, world.group);
}

function buildStatusDisplay(world, parent, doorZ) {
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

    const pCount = (world.powerCellsPlaced.alpha ? 1 : 0) + (world.powerCellsPlaced.beta ? 1 : 0);
    ctx.fillStyle = pCount === 2 ? '#34d399' : '#f87171';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`AUX POWER: [${pCount}/2 CELLS]`, 150, 84);

    ctx.fillStyle = world.isVaultUnlocked ? '#34d399' : '#f87171';
    ctx.fillText(`LOCK: [${world.isVaultUnlocked ? 'UNLOCKED' : 'ENGAGED'}]`, 370, 84);

    if (world.statusDisplayMesh && world.statusDisplayMesh.material.map) {
      world.statusDisplayMesh.material.map.needsUpdate = true;
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  const displayMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
  const displayGeo = new THREE.PlaneGeometry(3.6, 0.9);
  world.statusDisplayMesh = new THREE.Mesh(displayGeo, displayMat);
  world.statusDisplayMesh.position.set(0, 3.25, doorZ + 0.32);
  parent.add(world.statusDisplayMesh);

  world.statusDisplayMesh.userData.redraw = redrawDisplay;
  redrawDisplay();
}

function buildSanctum(world, parent) {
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
  world.coreTokenMesh = new THREE.Mesh(coreGeo, coreMat);
  world.coreTokenMesh.position.set(0, 1.25, -9.0);
  parent.add(world.coreTokenMesh);

  // Extraction Ring on floor around podium
  const ringGeo = new THREE.RingGeometry(1.2, 1.35, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.8,
  });
  world.extractionRingMesh = new THREE.Mesh(ringGeo, ringMat);
  world.extractionRingMesh.rotation.x = -Math.PI / 2;
  world.extractionRingMesh.position.set(0, 0.015, -9.0);
  parent.add(world.extractionRingMesh);
}
