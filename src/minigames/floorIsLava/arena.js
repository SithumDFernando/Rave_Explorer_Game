// arena.js — Procedural 5x5 tile grid, glowing lava floor, perimeter walls, and bonus orbs

import * as THREE from 'three';
import { boxColliders } from '../../worlds/worldState.js';
import { trackGeo, trackMat } from '../resources.js';
import {
  GRID_SIZE,
  TILE_SIZE,
  TILE_HALF,
  TILE_HEIGHT,
  TILE_SPACING,
  LAVA_SURFACE_Y,
  ARENA_WALL_BOUND,
  LAVA_ACCENT,
  LAVA_ORANGE,
  SAFE_TRIM_COLOR,
} from './config.js';

export function setTileColliderActive(tile, active) {
  const idx = boxColliders.indexOf(tile.collider);
  if (active) {
    if (idx === -1) boxColliders.push(tile.collider);
  } else if (idx !== -1) {
    boxColliders.splice(idx, 1);
  }
}

function registerStaticBox(world, x, y, z, w, h, d, mat, surface = 'metal') {
  const geo = trackGeo(world, new THREE.BoxGeometry(w, h, d));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  world.group.add(mesh);

  boxColliders.push({
    minX: x - w * 0.5,
    maxX: x + w * 0.5,
    minY: y - h * 0.5,
    maxY: y + h * 0.5,
    minZ: z - d * 0.5,
    maxZ: z + d * 0.5,
    surface,
  });
  return mesh;
}

export function buildLavaArena(world) {
  // Shared tile materials (4 materials total for all 25 tiles)
  world.safeTileMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.45,
  }));
  world.safeTrimMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: SAFE_TRIM_COLOR,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  }));
  world.warnTileMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: LAVA_ACCENT,
    emissiveIntensity: 0.75,
    roughness: 0.4,
    metalness: 0.25,
  }));
  world.warnTrimMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: LAVA_ORANGE,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  }));

  // Glowing lava floor below the grid
  const lavaGeo = trackGeo(world, new THREE.PlaneGeometry(32, 32, 16, 16));
  world.lavaMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: LAVA_ORANGE,
    emissiveIntensity: 1.35,
    roughness: 0.35,
    metalness: 0.1,
  }));
  world.lavaMesh = new THREE.Mesh(lavaGeo, world.lavaMat);
  world.lavaMesh.rotation.x = -Math.PI * 0.5;
  world.lavaMesh.position.y = LAVA_SURFACE_Y;
  world.group.add(world.lavaMesh);

  // Subtle underglow point light from the magma
  const lavaLight = new THREE.PointLight(LAVA_ORANGE, 8, 28);
  lavaLight.position.set(0, LAVA_SURFACE_Y + 2.2, 0);
  world.group.add(lavaLight);

  // Perimeter containment rim walls & corner pillars (with solid colliders)
  const wallMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
    metalness: 0.6,
  }));
  const beaconMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: LAVA_ORANGE,
    emissive: LAVA_ACCENT,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  }));

  const wallLen = ARENA_WALL_BOUND * 2 + 0.8;
  registerStaticBox(world, 0, -0.4, -ARENA_WALL_BOUND, wallLen, 3.2, 0.8, wallMat);
  registerStaticBox(world, 0, -0.4, ARENA_WALL_BOUND, wallLen, 3.2, 0.8, wallMat);
  registerStaticBox(world, -ARENA_WALL_BOUND, -0.4, 0, 0.8, 3.2, wallLen, wallMat);
  registerStaticBox(world, ARENA_WALL_BOUND, -0.4, 0, 0.8, 3.2, wallLen, wallMat);

  const corners = [
    [-ARENA_WALL_BOUND, -ARENA_WALL_BOUND],
    [ARENA_WALL_BOUND, -ARENA_WALL_BOUND],
    [-ARENA_WALL_BOUND, ARENA_WALL_BOUND],
    [ARENA_WALL_BOUND, ARENA_WALL_BOUND],
  ];
  const beaconGeo = trackGeo(world, new THREE.OctahedronGeometry(0.45, 0));
  for (const [cx, cz] of corners) {
    registerStaticBox(world, cx, 0.8, cz, 1.3, 5.4, 1.3, wallMat);
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(cx, 4.1, cz);
    world.group.add(beacon);
    world.cornerBeacons.push(beacon);
  }

  // 5x5 Tile Grid (shared geometries to minimize GPU memory & draw calls)
  const tileGeo = trackGeo(world, new THREE.BoxGeometry(TILE_SIZE, TILE_HEIGHT, TILE_SIZE));
  const trimGeo = trackGeo(world, new THREE.BoxGeometry(TILE_SIZE * 0.78, 0.04, TILE_SIZE * 0.78));
  const offset = (GRID_SIZE - 1) * 0.5;

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const x = (c - offset) * TILE_SPACING;
      const z = (r - offset) * TILE_SPACING;

      const tileGroup = new THREE.Group();
      tileGroup.position.set(x, 0, z);
      world.group.add(tileGroup);

      const baseMesh = new THREE.Mesh(tileGeo, world.safeTileMat);
      baseMesh.position.y = -TILE_HEIGHT * 0.5;
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;
      tileGroup.add(baseMesh);

      // Slightly raised top pad (offset by +0.02 to eliminate Z-fighting)
      const trimMesh = new THREE.Mesh(trimGeo, world.safeTrimMat);
      trimMesh.position.y = 0.02;
      trimMesh.receiveShadow = true;
      tileGroup.add(trimMesh);

      const collider = {
        minX: x - TILE_HALF,
        maxX: x + TILE_HALF,
        minY: -TILE_HEIGHT,
        maxY: 0.0,
        minZ: z - TILE_HALF,
        maxZ: z + TILE_HALF,
        surface: 'metal',
      };

      const tile = {
        row: r,
        col: c,
        x,
        z,
        group: tileGroup,
        baseMesh,
        trimMesh,
        collider,
        state: 'safe', // 'safe' | 'warning' | 'gone'
        timer: 0,
      };
      world.tiles.push(tile);
      setTileColliderActive(tile, true);
    }
  }

  // Center spawn ring indicator (slightly above center tile top)
  const ringGeo = trackGeo(world, new THREE.RingGeometry(0.75, 0.98, 28));
  const ringMat = trackMat(world, new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.75,
  }));
  const spawnRing = new THREE.Mesh(ringGeo, ringMat);
  spawnRing.rotation.x = -Math.PI * 0.5;
  spawnRing.position.set(0, 0.048, 0);
  world.group.add(spawnRing);

  // Bonus Heat-Shield Orb mesh (repositioned onto safe tiles during play)
  const orbGeo = trackGeo(world, new THREE.OctahedronGeometry(0.36, 1));
  const orbMat = trackMat(world, new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.3,
  }));
  world.bonusOrbMesh = new THREE.Mesh(orbGeo, orbMat);
  world.bonusOrbMesh.visible = false;
  world.group.add(world.bonusOrbMesh);
}
