import * as THREE from 'three';
import { boxColliders, rampColliders } from '../worldState.js';
import { AURORA_SCALE } from './config.js';

function addBox(x1, x2, y1, y2, z1, z2, surface = 'metal') {
  const s = AURORA_SCALE;
  const box = {
    minX: Math.min(x1, x2) * s,
    maxX: Math.max(x1, x2) * s,
    minY: Math.min(z1, z2) * s,
    maxY: Math.max(z1, z2) * s,
    minZ: -Math.max(y1, y2) * s,
    maxZ: -Math.min(y1, y2) * s,
    surface,
  };
  boxColliders.push(box);
  return box;
}

function addRamp(x1, x2, yStartB, yEndB, zStart, zEnd, surface = 'stone') {
  const s = AURORA_SCALE;
  rampColliders.push({
    minX: Math.min(x1, x2) * s,
    maxX: Math.max(x1, x2) * s,
    zStart: -yStartB * s,
    zEnd: -yEndB * s,
    yStart: zStart * s,
    yEnd: zEnd * s,
    surface,
    undersideClearance: true,
  });
}

// Walkable floor slabs + stair ramps (always registered before/during GLB load)
export function registerAuroraBaseColliders() {
  // 1. Exterior Ground Plaza
  addBox(-14, 74, -18, 0, -0.35, 0.0, 'stone');
  addBox(-14, 74, 40, 54, -0.35, 0.0, 'stone');
  addBox(-14, 0, 0, 40, -0.35, 0.0, 'stone');
  addBox(60, 74, 0, 40, -0.35, 0.0, 'stone');

  // 2. B01 Basement Floor & Stair B Lower
  addBox(12, 48, 0, 18, -5.4, -5.0, 'stone');
  addRamp(14.1, 15.9, 9.4, 2.4, -5.0, 0.0, 'stone');

  // 3. L01 Floor Slabs (cut cleanly around Stair B Lower X=14..16, Y=2.4..6.2)
  addBox(0, 14.0, 0, 40, -0.35, 0.0, 'stone');
  addBox(14.0, 16.0, 0, 2.4, -0.35, 0.0, 'stone');
  addBox(14.0, 16.0, 6.2, 40, -0.35, 0.0, 'stone');
  addBox(16.0, 60, 0, 40, -0.35, 0.0, 'stone');

  // Stair B Upper & Stair A Main Ramps (open underside so Rave can walk underneath!)
  addRamp(14.1, 15.9, 2.6, 9.6, 0.0, 6.0, 'stone');
  addRamp(52.3, 55.6, 5.8, 1.8, 0.0, 6.0, 'stone');

  // 4. L02 Floor Slabs (cut cleanly around Stair B, Stair A, Atrium Void, Manufacturing Void)
  addBox(0, 14.0, 0, 40, 5.65, 6.0, 'stone');
  addBox(14.0, 16.0, 0, 2.4, 5.65, 6.0, 'stone');
  addBox(14.0, 16.0, 9.6, 40, 5.65, 6.0, 'stone');
  addBox(16.0, 18.0, 0, 40, 5.65, 6.0, 'stone');
  addBox(18, 36, 0, 15, 5.65, 6.0, 'stone');
  addBox(18, 36, 25, 40, 5.65, 6.0, 'stone');
  addBox(18, 21, 15, 25, 5.65, 6.0, 'stone');
  addBox(33, 36, 15, 25, 5.65, 6.0, 'stone');
  addBox(36, 52.2, 0, 12, 5.65, 6.0, 'stone');
  addBox(52.2, 60, 0, 1.8, 5.65, 6.0, 'stone');
  addBox(55.8, 60, 1.8, 8.0, 5.65, 6.0, 'stone');
  addBox(52.2, 60, 8.0, 12, 5.65, 6.0, 'stone');
  addBox(36, 39, 12, 40, 5.65, 6.0, 'metal');
  addBox(57, 60, 12, 40, 5.65, 6.0, 'metal');
  addBox(39, 57, 37, 40, 5.65, 6.0, 'metal');
}

const SKIP_MESH_PREFIXES = [
  'StairA_',
  'StairB_',
  'L01_Slab_',
  'L02_Slab_',
  'B01_FloorSlab',
  'Plaza_South',
  'Plaza_North',
  'Plaza_West',
  'Plaza_East',
  'Plaza_EntryApron',
  'Plaza_HazardLine',
  'Atrium_FloorRing',
  'Atrium_FloorAccent',
  'Atrium_FloorGrate',
  'Mfg_ZoneStrip',
  'L01_SecTestPad',
  'Garden_WaterChannel',
  'Act_WallCable',
  'Garden_Canopy',
  'Ext_Vine',
];

const WALL_OCCLUSION_TOKENS = ['_Wall_', '_Outer_', '_Int_', '_Div_', '_StairA_', 'GardenGlass', 'GardenCurb', 'GardenHeader', 'GardenMullion'];

// Extract exact world-space AABB colliders for every solid & glass mesh in the GLB
export function registerMeshCollidersFromGLB(gltfScene) {
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const wallMeshes = [];

  gltfScene.traverse((obj) => {
    if (!obj.isMesh || !obj.name) return;
    if (obj.name.includes('_LeafL') || obj.name.includes('_LeafR')) return;
    if (SKIP_MESH_PREFIXES.some((p) => obj.name.startsWith(p))) return;

    box.setFromObject(obj);
    if (box.isEmpty()) return;

    const sizeY = box.max.y - box.min.y;
    const sizeX = box.max.x - box.min.x;
    const sizeZ = box.max.z - box.min.z;
    if (sizeX < 0.02 || sizeY < 0.02 || sizeZ < 0.02) return;

    boxColliders.push({
      minX: box.min.x,
      maxX: box.max.x,
      minY: box.min.y,
      maxY: box.max.y,
      minZ: box.min.z,
      maxZ: box.max.z,
      surface: obj.name.includes('Garden') ? 'wood' : 'metal',
    });

    if (WALL_OCCLUSION_TOKENS.some((tok) => obj.name.includes(tok))) {
      wallMeshes.push(obj);
    }
  });

  return wallMeshes;
}

// Accepts Three.js world-scaled coordinates directly
export function createDoorBlocker(wx, wy, wz, orient, worldWidth) {
  const halfW = worldWidth * 0.5;
  const halfT = 0.25 * AURORA_SCALE;
  const height = 3.4 * AURORA_SCALE;
  if (orient === 'h') {
    return {
      minX: wx - halfW,
      maxX: wx + halfW,
      minY: wy,
      maxY: wy + height,
      minZ: wz - halfT,
      maxZ: wz + halfT,
      surface: 'metal',
    };
  }
  return {
    minX: wx - halfT,
    maxX: wx + halfT,
    minY: wy,
    maxY: wy + height,
    minZ: wz - halfW,
    maxZ: wz + halfW,
    surface: 'metal',
  };
}
