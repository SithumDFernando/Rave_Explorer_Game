import { physicsCrates, throwableCubes } from '../worlds/worldState.js';
import { spawnBurst } from '../effects.js';
import { GRAVITY } from './constants.js';
import { getSupportHeight, resolveDynamicObjectCollisions } from './collisions.js';

// --- Dynamic Physics Objects (Crates & Throwable Mini-Cubes) ---
export function updateDynamicObjects(dt, worldInstance) {
  for (const obj of [...physicsCrates, ...throwableCubes]) {
    if (obj.userData.throwCooldown > 0) {
      obj.userData.throwCooldown = Math.max(0, obj.userData.throwCooldown - dt);
    }
    if (obj.userData.isHeld) continue;
    const halfH = obj.userData.halfHeight || 0.36;
    const support = getSupportHeight(obj.position.x, obj.position.z, obj.position.y - halfH, worldInstance) + halfH;
    const airborne = obj.position.y > support + 0.01 || obj.userData.vel.y > 0.05;

    if (airborne) {
      obj.userData.vel.y += GRAVITY * dt;
    }

    if (obj.userData.vel.lengthSq() > 1e-4 || airborne) {
      const r = obj.userData.radius || 0.36;
      const moveDist = obj.userData.vel.length() * dt;
      const steps = Math.min(8, Math.max(1, Math.ceil(moveDist / (r * 0.55))));
      const subDt = dt / steps;
      for (let s = 0; s < steps; s++) {
        obj.position.addScaledVector(obj.userData.vel, subDt);
        resolveDynamicObjectCollisions(obj);
      }
      obj.rotation.y += obj.userData.angVel * dt;

      if (obj.position.y <= support) {
        obj.position.y = support;
        if (obj.userData.vel.y < -1.8) {
          obj.userData.vel.y *= -0.38;
          if (obj.userData.isHeavy) {
            spawnBurst(obj.position.clone().setY(support - halfH + 0.1), 0x22d3ee, 10, 3.0);
          }
        } else {
          obj.userData.vel.y = 0;
        }
        const damp = Math.exp(-5.5 * dt);
        obj.userData.vel.x *= damp;
        obj.userData.vel.z *= damp;
        obj.userData.angVel *= damp;
      }

      if (worldInstance && worldInstance.clampDynamicObject) {
        worldInstance.clampDynamicObject(obj);
      }
    }
  }
}
