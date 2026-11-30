import { isPlayerGrounded } from '../../player.js';

export function updateMovingPlatforms(world, dt, elapsed, raveObj) {
  const grounded = isPlayerGrounded();
  for (const mp of world.movingPlatforms) {
    const prevMinX = mp.collider.minX;
    const prevMaxX = mp.collider.maxX;
    const prevMinZ = mp.collider.minZ;
    const prevMaxZ = mp.collider.maxZ;
    const prevTopY = mp.collider.maxY;
    const prevX = mp.topPos.x;
    const prevY = mp.topPos.y;
    const prevZ = mp.topPos.z;

    // Smooth cosine ease so platform pauses briefly at endpoints
    const alpha = 0.5 - 0.5 * Math.cos(elapsed * mp.speed + mp.phase);
    mp.topPos.lerpVectors(mp.start, mp.end, alpha);

    const dx = mp.topPos.x - prevX;
    const dy = mp.topPos.y - prevY;
    const dz = mp.topPos.z - prevZ;

    mp.group.position.set(mp.topPos.x, mp.topPos.y - mp.h * 0.5, mp.topPos.z);
    mp.collider.minX = mp.topPos.x - mp.w * 0.5;
    mp.collider.maxX = mp.topPos.x + mp.w * 0.5;
    mp.collider.minY = mp.topPos.y - mp.h;
    mp.collider.maxY = mp.topPos.y;
    mp.collider.minZ = mp.topPos.z - mp.d * 0.5;
    mp.collider.maxZ = mp.topPos.z + mp.d * 0.5;

    // Carry grounded Rave smoothly with platform displacement
    if (
      raveObj &&
      grounded &&
      raveObj.position.x >= prevMinX - 0.24 &&
      raveObj.position.x <= prevMaxX + 0.24 &&
      raveObj.position.z >= prevMinZ - 0.24 &&
      raveObj.position.z <= prevMaxZ + 0.24 &&
      Math.abs(raveObj.position.y - prevTopY) <= 0.14
    ) {
      raveObj.position.x += dx;
      raveObj.position.y += dy;
      raveObj.position.z += dz;
    }
  }
}
