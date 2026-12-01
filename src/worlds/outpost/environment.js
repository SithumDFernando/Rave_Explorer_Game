import * as THREE from 'three';
import { addBoxCollider } from './resources.js';
import { rampColliders } from '../worldState.js';

export function buildTerrainAndRiver(world) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshStandardMaterial({ color: 0x2b3a32, roughness: 0.92, metalness: 0.05 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  world.group.add(ground);

  const yardPad = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: 0x2a313d, roughness: 0.85, metalness: 0.15 })
  );
  yardPad.position.set(0, 0.01, -9.0);
  yardPad.receiveShadow = true;
  world.group.add(yardPad);

  const gasPad = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 0.04, 7.5),
    new THREE.MeshStandardMaterial({ color: 0x333b48, roughness: 0.85, metalness: 0.12 })
  );
  gasPad.position.set(-6.5, 0.01, 6.8);
  gasPad.receiveShadow = true;
  world.group.add(gasPad);

  // Stylized River Strip across Z in [-1.6, 1.6]
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 3.2),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.35,
      transparent: true,
      opacity: 0.85,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.02, 0);
  world.group.add(water);

  const bankMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
  for (const zBank of [-1.75, 1.75]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(34, 0.12, 0.3), bankMat);
    bank.position.set(0, 0.04, zBank);
    bank.receiveShadow = true;
    world.group.add(bank);
  }

  // Walkable Bridge Colliders (Main Wood Bridge at X=0, Stone Bridge at X=-7.5)
  for (const bx of [0, -7.5]) {
    const surface = bx === 0 ? 'wood' : 'stone';
    addBoxCollider(bx - 1.35, bx + 1.35, 0, 0.42, -1.5, 1.5).surface = surface;
    for (const side of [-1, 1]) {
      rampColliders.push({ minX: bx - 1.35, maxX: bx + 1.35, zStart: side * 2.3, zEnd: side * 1.5, yStart: 0, yEnd: 0.42, surface });
    }
  }
}

export function buildLighting(world) {
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.65);
  sun.position.set(10, 16, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 42;
  const d = 16;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  world.group.add(sun);

  const yardLight = new THREE.PointLight(0x38bdf8, 12, 18, 1.5);
  yardLight.position.set(0, 4.2, -8.5);
  world.group.add(yardLight);

  world.campfireLight = new THREE.PointLight(0xf97316, 10, 11, 1.6);
  world.campfireLight.position.set(5.2, 0.9, 6.2);
  world.group.add(world.campfireLight);

  world.campfireFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.55, 7),
    new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.9 })
  );
  world.campfireFlame.position.set(5.2, 0.35, 6.2);
  world.group.add(world.campfireFlame);
}
