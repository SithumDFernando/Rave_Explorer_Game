import * as THREE from 'three';
import { cylinderColliders, cameraColliders } from '../worldState.js';

export function buildAtriumGeometry(world) {
  // Main octagonal/circular floor
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.72,
    metalness: 0.22,
  });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 19.0, 0.5, 32), floorMat);
  floor.position.y = -0.25;
  floor.receiveShadow = true;
  world.group.add(floor);

  // Subtle concentric cyan grid rings on floor
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    roughness: 0.4,
  });
  for (const r of [3.2, 8.0, 15.2]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.06, r + 0.06, 64), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.012;
    world.group.add(ring);
  }

  // Central raised spawn/kiosk dais
  const daisMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.3,
  });
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.14, 24), daisMat);
  dais.position.set(0, 0.07, 0);
  dais.receiveShadow = true;
  world.group.add(dais);
  cylinderColliders.push({ x: 0, z: 0, radius: 2.75, minY: -0.1, maxY: 0.14 });

  // Holographic floating token ring above central kiosk
  const holoMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0.75,
  });
  const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.035, 12, 36), holoMat);
  holoRing.position.set(0, 2.15, 0);
  holoRing.rotation.x = Math.PI * 0.35;
  world.group.add(holoRing);
  world.animatedNodes.push({ mesh: holoRing, type: 'spin', speed: 0.9, baseY: 2.15 });

  // Perimeter containment curb (8 segments around radius 17.8)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.6,
    metalness: 0.4,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.8,
  });

  const segments = 12;
  const wallRadius = 17.6;
  const curbs = new THREE.InstancedMesh(new THREE.BoxGeometry(9.6, 1.4, 0.6), wallMat, segments);
  const pillars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 5.2, 0.9), wallMat, segments / 2);
  const strips = new THREE.InstancedMesh(new THREE.BoxGeometry(0.94, 0.16, 0.94), trimMat, segments / 2);
  const transform = new THREE.Object3D();
  curbs.castShadow = curbs.receiveShadow = true;
  pillars.castShadow = true;
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const wx = Math.cos(a) * wallRadius;
    const wz = Math.sin(a) * wallRadius;
    transform.position.set(wx, 0.7, wz);
    transform.rotation.y = -a + Math.PI / 2;
    transform.updateMatrix();
    curbs.setMatrixAt(i, transform.matrix);

    // Decorative tall pillar at every other vertex
    if (i % 2 === 0) {
      const px = Math.cos(a + Math.PI / segments) * (wallRadius - 0.3);
      const pz = Math.sin(a + Math.PI / segments) * (wallRadius - 0.3);
      transform.position.set(px, 2.6, pz);
      transform.rotation.y = 0;
      transform.updateMatrix();
      pillars.setMatrixAt(i / 2, transform.matrix);
      cylinderColliders.push({ x: px, z: pz, radius: 0.6, minY: 0, maxY: 5.2 });

      transform.position.y = 4.6;
      transform.updateMatrix();
      strips.setMatrixAt(i / 2, transform.matrix);
    }
  }
  for (const mesh of [curbs, pillars, strips]) mesh.computeBoundingSphere();
  world.group.add(curbs, pillars, strips);
  cameraColliders.push(curbs);

  // Perimeter collision ring using evenly spaced cylinder colliders along the curb
  const curbColliders = 48;
  for (let i = 0; i < curbColliders; i++) {
    const a = (i / curbColliders) * Math.PI * 2;
    cylinderColliders.push({
      x: Math.cos(a) * (wallRadius - 0.15),
      z: Math.sin(a) * (wallRadius - 0.15),
      radius: 0.95,
      minY: 0,
      maxY: 1.5,
    });
  }
}
