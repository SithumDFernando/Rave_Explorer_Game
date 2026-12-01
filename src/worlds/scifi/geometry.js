import { addBoxCollider } from './resources.js';
import * as THREE from 'three';
import { physicsCrates, throwableCubes } from '../worldState.js';

export function buildStaticColliders(world) {
  // Main room perimeter (20x20m, interior ~ [-9.4, 9.4], North doorway at Z = -10, |X| < 1.85)
  addBoxCollider(-10.5, 10.5, 0, 5.2, 9.35, 10.5);   // South wall
  addBoxCollider(-10.5, -9.35, 0, 5.2, -10.5, 10.5); // West wall
  addBoxCollider(9.35, 10.5, 0, 5.2, -10.5, 10.5);   // East wall
  addBoxCollider(-10.5, -1.85, 0, 5.2, -10.5, -9.35);// North-West wall
  addBoxCollider(1.85, 10.5, 0, 5.2, -10.5, -9.35);  // North-East wall

  // Corridor walls (Z = -10 to -22, width X in [-1.85, 1.85])
  addBoxCollider(-2.6, -1.78, 0, 5.2, -23.0, -9.5);  // Corridor West
  addBoxCollider(1.78, 2.6, 0, 5.2, -23.0, -9.5);    // Corridor East
  addBoxCollider(-2.6, 2.6, 0, 5.2, -23.0, -21.9);   // Corridor North end

  // Mechanical Door collider (starts closed)
  world.doorCollider = addBoxCollider(-1.95, 1.95, 0, 4.2, -10.35, -9.65);
}

export function buildLighting(world) {
  const ambient = new THREE.AmbientLight(0x94a3b8, 0.55);
  world.group.add(ambient);

  const roomLight1 = new THREE.PointLight(0x38bdf8, 18, 24, 1.5);
  roomLight1.position.set(0, 3.8, 0);
  roomLight1.castShadow = true;
  roomLight1.shadow.bias = -0.001;
  world.group.add(roomLight1);

  const roomLight2 = new THREE.PointLight(0xfef3c7, 12, 20, 1.5);
  roomLight2.position.set(-5.0, 3.5, 4.5);
  world.group.add(roomLight2);

  const corrLight1 = new THREE.PointLight(0x22d3ee, 10, 14, 1.6);
  corrLight1.position.set(0, 3.4, -14.0);
  world.group.add(corrLight1);

  const corrLight2 = new THREE.PointLight(0xf59e0b, 10, 14, 1.6);
  corrLight2.position.set(0, 3.4, -20.5);
  world.group.add(corrLight2);

  // Keep light counts stable while the pieces of the room load.
  world.doorLight = new THREE.PointLight(0xf59e0b, 6, 7);
  world.doorLight.position.set(0, 3.2, -9.2);
  const terminalLight = new THREE.PointLight(0x22d3ee, 4, 5);
  terminalLight.position.set(-4.8, 1.5, -4.1);
  world.droneSpotLight = new THREE.SpotLight(0xef4444, 0, 8, Math.PI * 0.22, 0.5);
  world.droneSpotLight.position.y = 3;
  world.group.add(world.doorLight, terminalLight, world.droneSpotLight);
}

export function spawnRoomPhysicsProps(world) {
  // Keep 2 heavy crates and 2 throwable cubes in the room so Rave's combat & carry still work
  const crateGeo = new THREE.BoxGeometry(0.72, 0.72, 0.72);
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.0 });
  for (const [x, y, z] of [[4.2, 0.36, 4.5], [-4.5, 0.36, 4.8]]) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    const box = new THREE.Mesh(crateGeo, crateMat);
    box.castShadow = true;
    box.receiveShadow = true;
    grp.add(box);
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.75), trimMat));
    grp.userData = { vel: new THREE.Vector3(), angVel: 0, radius: 0.48, isHeavy: true, isHeld: false, halfHeight: 0.36 };
    world.group.add(grp);
    physicsCrates.push(grp);
  }

  const cubeGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  const cubeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.75 });
  for (const [x, y, z] of [[-2.0, 0.14, 2.2], [2.0, 0.14, 2.2]]) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    const mesh = new THREE.Mesh(cubeGeo, cubeMat);
    mesh.castShadow = true;
    grp.add(mesh);
    grp.userData = { vel: new THREE.Vector3(), angVel: 0, radius: 0.20, isHeavy: false, isHeld: false, halfHeight: 0.14 };
    world.group.add(grp);
    throwableCubes.push(grp);
  }
}
