import * as THREE from 'three';
import { boxColliders, rampColliders, cylinderColliders, physicsCrates, throwableCubes } from '../worlds/worldState.js';
import { PLAYER_RADIUS, PLAYER_HEIGHT, MAX_STEP_HEIGHT } from './constants.js';

// --- Collision helpers ---
export function getSupportHeight(x, z, currentY, worldInstance = null, contact = null) {
  let highest = worldInstance?.baseFloorY !== undefined ? worldInstance.baseFloorY : 0.0;
  let surface = worldInstance?.floorSurface ?? 'metal';
  const footMargin = 0.22;

  // Central Deposit Beacon dais (Arena Prototype only, radius ~1.62, top y = 0.18)
  if (
    (!worldInstance || worldInstance.id === 'arena') &&
    Math.hypot(x, z) <= 1.62 &&
    0.18 <= currentY + MAX_STEP_HEIGHT &&
    0.18 > highest
  ) {
    highest = 0.18;
    surface = 'metal';
  }

  for (const box of boxColliders) {
    if (
      x >= box.minX - footMargin &&
      x <= box.maxX + footMargin &&
      z >= box.minZ - footMargin &&
      z <= box.maxZ + footMargin
    ) {
      if (box.maxY <= currentY + MAX_STEP_HEIGHT && box.maxY > highest) {
        highest = box.maxY;
        surface = box.surface ?? 'metal';
      }
    }
  }

  // Cylinder colliders & circular dais/platforms
  for (const cyl of cylinderColliders) {
    const dx = x - cyl.x;
    const dz = z - cyl.z;
    const maxR = cyl.radius + footMargin;
    if (dx * dx + dz * dz <= maxR * maxR) {
      if (cyl.maxY <= currentY + MAX_STEP_HEIGHT && cyl.maxY > highest) {
        highest = cyl.maxY;
        surface = cyl.surface ?? 'metal';
      }
    }
  }

  // Dynamic Physics Crates (0.72 x 0.72 x 0.72)
  for (const crate of physicsCrates) {
    if (crate.userData.isHeld) continue;
    const half = 0.36;
    const topY = crate.position.y + half;
    if (
      x >= crate.position.x - half - footMargin &&
      x <= crate.position.x + half + footMargin &&
      z >= crate.position.z - half - footMargin &&
      z <= crate.position.z + half + footMargin
    ) {
      if (topY <= currentY + MAX_STEP_HEIGHT && topY > highest) {
        highest = topY;
        surface = crate.userData.surface ?? 'metal';
      }
    }
  }

  for (const ramp of rampColliders) {
    if (x >= ramp.minX - footMargin && x <= ramp.maxX + footMargin) {
      const zMin = Math.min(ramp.zStart, ramp.zEnd) - 0.15;
      const zMax = Math.max(ramp.zStart, ramp.zEnd) + 0.15;
      if (z >= zMin && z <= zMax) {
        const t = THREE.MathUtils.clamp((z - ramp.zStart) / (ramp.zEnd - ramp.zStart), 0, 1);
        const ry = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, t);
        if (ry <= currentY + 0.42 && ry > highest) {
          highest = ry;
          surface = ramp.surface ?? 'metal';
        }
      }
    }
  }

  if (contact) contact.surface = surface;
  return highest;
}

export function resolveHorizontalCollisions(pos) {
  const playerH = PLAYER_HEIGHT;

  // Cylinder colliders (10 perimeter pillars + Central Beacon core column)
  for (const cyl of cylinderColliders) {
    if (pos.y >= cyl.maxY - MAX_STEP_HEIGHT || pos.y + playerH <= cyl.minY + 0.05) continue;
    const dx = pos.x - cyl.x;
    const dz = pos.z - cyl.z;
    const dist = Math.hypot(dx, dz);
    const minDist = cyl.radius + PLAYER_RADIUS;
    if (dist < minDist) {
      if (dist > 1e-5) {
        pos.x = cyl.x + (dx / dist) * minDist;
        pos.z = cyl.z + (dz / dist) * minDist;
      } else {
        pos.z = cyl.z + minDist;
      }
    }
  }

  // Light throwable mini-cubes (physical nudge + separation)
  for (const cube of throwableCubes) {
    if (cube.userData.isHeld || (cube.userData.throwCooldown && cube.userData.throwCooldown > 0)) continue;
    // Don't nudge airborne / fast-flying projectiles with ground walking separation
    if (Math.abs(cube.userData.vel.y) > 0.8 || Math.hypot(cube.userData.vel.x, cube.userData.vel.z) > 1.2) continue;
    const halfH = cube.userData.halfHeight || 0.14;
    if (pos.y >= cube.position.y + halfH || pos.y + playerH <= cube.position.y - halfH) continue;
    const dx = pos.x - cube.position.x;
    const dz = pos.z - cube.position.z;
    const dist = Math.hypot(dx, dz);
    const minDist = PLAYER_RADIUS + (cube.userData.radius || 0.20);
    if (dist < minDist && dist > 1e-5) {
      const nx = dx / dist;
      const nz = dz / dist;
      const push = minDist - dist;
      cube.position.x -= nx * push * 0.7;
      cube.position.z -= nz * push * 0.7;
      pos.x += nx * push * 0.3;
      pos.z += nz * push * 0.3;
      cube.userData.vel.x -= nx * 2.2;
      cube.userData.vel.z -= nz * 2.2;
    }
  }
  const allBoxes = [...boxColliders];
  for (const crate of physicsCrates) {
    if (crate.userData.isHeld || (crate.userData.throwCooldown && crate.userData.throwCooldown > 0)) continue;
    if (Math.abs(crate.userData.vel.y) > 0.8 || Math.hypot(crate.userData.vel.x, crate.userData.vel.z) > 1.2) continue;
    const half = 0.36;
    allBoxes.push({
      minX: crate.position.x - half,
      maxX: crate.position.x + half,
      minY: crate.position.y - half,
      maxY: crate.position.y + half,
      minZ: crate.position.z - half,
      maxZ: crate.position.z + half,
    });
  }

  // Prevent sliding through ramps from sides or back (while permitting headroom underneath open stairs)
  for (const ramp of rampColliders) {
    const zMin = Math.min(ramp.zStart, ramp.zEnd);
    const zMax = Math.max(ramp.zStart, ramp.zEnd);
    const clampedZ = THREE.MathUtils.clamp(pos.z, zMin, zMax);
    const t = THREE.MathUtils.clamp((clampedZ - ramp.zStart) / (ramp.zEnd - ramp.zStart), 0, 1);
    const ry = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, t);
    const minY = ramp.undersideClearance
      ? Math.max(Math.min(ramp.yStart, ramp.yEnd), ry - 0.55)
      : 0;
    if (pos.y < ry - 0.18 && pos.y + playerH > minY + 0.02) {
      allBoxes.push({
        minX: ramp.minX,
        maxX: ramp.maxX,
        minY,
        maxY: Math.max(ry, minY + 0.25),
        minZ: zMin,
        maxZ: zMax,
      });
    }
  }

  for (const box of allBoxes) {
    if (pos.y >= box.maxY - MAX_STEP_HEIGHT || pos.y + playerH <= box.minY + 0.05) {
      continue;
    }
    const closestX = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
    const closestZ = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = PLAYER_RADIUS - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        const penL = pos.x - box.minX;
        const penR = box.maxX - pos.x;
        const penF = pos.z - box.minZ;
        const penB = box.maxZ - pos.z;
        const minPen = Math.min(penL, penR, penF, penB);
        if (minPen === penL) pos.x = box.minX - PLAYER_RADIUS;
        else if (minPen === penR) pos.x = box.maxX + PLAYER_RADIUS;
        else if (minPen === penF) pos.z = box.minZ - PLAYER_RADIUS;
        else pos.z = box.maxZ + PLAYER_RADIUS;
      }
    }
  }
}

// --- Dynamic Object Collisions (Crates & Mini-Cubes vs World & Each Other) ---
export function resolveDynamicObjectCollisions(obj) {
  if (obj.userData.isHeld) return;
  const r = obj.userData.radius || 0.36;
  const halfH = obj.userData.halfHeight || 0.36;
  const pos = obj.position;
  const vel = obj.userData.vel;

  // vs Cylinder colliders (pillars + central beacon)
  for (const cyl of cylinderColliders) {
    if (pos.y - halfH >= cyl.maxY - 0.05 || pos.y + halfH <= cyl.minY + 0.02) continue;
    const dx = pos.x - cyl.x;
    const dz = pos.z - cyl.z;
    const dist = Math.hypot(dx, dz);
    const minDist = cyl.radius + r;
    if (dist < minDist && dist > 1e-5) {
      const nx = dx / dist;
      const nz = dz / dist;
      pos.x = cyl.x + nx * minDist;
      pos.z = cyl.z + nz * minDist;
      const vn = vel.x * nx + vel.z * nz;
      if (vn < 0) {
        vel.x -= 1.45 * vn * nx;
        vel.z -= 1.45 * vn * nz;
      }
    }
  }

  // vs Static AABB boxColliders (platforms, walls, crouch archway, static crates)
  for (const box of boxColliders) {
    if (pos.y - halfH >= box.maxY - 0.08 || pos.y + halfH <= box.minY + 0.02) continue;
    const cx = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
    const cz = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < r * r) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        pos.x += nx * (r - dist);
        pos.z += nz * (r - dist);
        const vn = vel.x * nx + vel.z * nz;
        if (vn < 0) {
          vel.x -= 1.4 * vn * nx;
          vel.z -= 1.4 * vn * nz;
        }
      } else {
        const penL = pos.x - box.minX;
        const penR = box.maxX - pos.x;
        const penF = pos.z - box.minZ;
        const penB = box.maxZ - pos.z;
        const minPen = Math.min(penL, penR, penF, penB);
        if (minPen === penL) {
          pos.x = box.minX - r;
          if (vel.x > 0) vel.x *= -0.4;
        } else if (minPen === penR) {
          pos.x = box.maxX + r;
          if (vel.x < 0) vel.x *= -0.4;
        } else if (minPen === penF) {
          pos.z = box.minZ - r;
          if (vel.z > 0) vel.z *= -0.4;
        } else {
          pos.z = box.maxZ + r;
          if (vel.z < 0) vel.z *= -0.4;
        }
      }
    }
  }

  // vs Other dynamic objects (crates & mini-cubes)
  for (const other of [...physicsCrates, ...throwableCubes]) {
    if (other === obj || other.userData.isHeld) continue;
    const oh = other.userData.halfHeight || 0.36;
    if (Math.abs(pos.y - other.position.y) >= halfH + oh) continue;
    const dx = pos.x - other.position.x;
    const dz = pos.z - other.position.z;
    const dist = Math.hypot(dx, dz);
    const minDist = r + (other.userData.radius || 0.36);
    if (dist < minDist && dist > 1e-5) {
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;
      pos.x += nx * overlap * 0.5;
      pos.z += nz * overlap * 0.5;
      other.position.x -= nx * overlap * 0.5;
      other.position.z -= nz * overlap * 0.5;

      const rvx = vel.x - other.userData.vel.x;
      const rvz = vel.z - other.userData.vel.z;
      const vn = rvx * nx + rvz * nz;
      if (vn < 0) {
        const j = -0.75 * vn;
        vel.x += j * nx;
        vel.z += j * nz;
        other.userData.vel.x -= j * nx;
        other.userData.vel.z -= j * nz;
      }
    }
  }
}
