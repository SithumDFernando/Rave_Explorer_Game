import * as THREE from 'three';
import { boxColliders, cameraColliders } from '../worldState.js';
import { collider } from './layout.js';

export function createSectorGeometry(name) {
  const group = new THREE.Group();
  group.name = name;
  const cube = new THREE.BoxGeometry();
  const materials = new Set();
  const colliders = new Map();
  function own(material) {
    materials.add(material);
    return material;
  }
  function register(registry, entry) {
    if (!colliders.has(registry)) colliders.set(registry, []);
    colliders.get(registry).push(entry);
    registry.push(entry);
  }
  const steel = (color, options = {}) => own(new THREE.MeshStandardMaterial({ color, roughness: .78, ...options }));
  const glow = color => own(new THREE.MeshBasicMaterial({ color }));
  const batches = new Map();

  function mesh([x, X, z, Z, y, Y], material) {
    const part = new THREE.Mesh(cube, material);
    part.scale.set(X - x, Y - y, Z - z);
    part.position.set((X+x)/2, (Y+y)/2, (Z+z)/2);
    part.updateMatrixWorld();
    return part;
  }
  function batch(part) {
    if (!batches.has(part.material)) batches.set(part.material, []);
    batches.get(part.material).push(part.matrix);
  }
  function opaque(bounds, material, moving = false) {
    const part = mesh(bounds, material);
    register(cameraColliders, part);
    if (moving) group.add(part);
    else batch(part);
    return part;
  }
  function solid(bounds, material) {
    register(boxColliders, collider(bounds));
    opaque(bounds, material);
  }
  // Flush paint and luminous inlays use their host's collision.
  const mark = (bounds, material) => batch(mesh(bounds, material));

  function light(x, y, z, power, range, color = 0xb5edff) {
    const point = new THREE.PointLight(color, power, range);
    point.position.set(x, y, z);
    group.add(point);
  }
  function finish() {
    for (const [material, matrices] of batches) {
      const parts = new THREE.InstancedMesh(cube, material, matrices.length);
      matrices.forEach((matrix, i) => parts.setMatrixAt(i, matrix));
      parts.receiveShadow = !material.isMeshBasicMaterial;
      parts.computeBoundingSphere();
      group.add(parts);
    }
    batches.clear();
  }
  function dispose() {
    group.removeFromParent();
    for (const [registry, entries] of colliders) {
      const owned = new Set(entries);
      for (let i = registry.length - 1; i >= 0; i--) {
        if (owned.has(registry[i])) registry.splice(i, 1);
      }
    }
    group.traverse(part => {
      if (part.isInstancedMesh) part.dispose();
    });
    cube.dispose();
    for (const material of materials) material.dispose();
    batches.clear();
    colliders.clear();
  }
  return { group, cube, steel, glow, own, mesh, opaque, solid, mark, register, finish, light, dispose };
}
