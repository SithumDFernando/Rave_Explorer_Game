import * as THREE from 'three';
import {
  rampColliders,
  boxColliders,
  cylinderColliders,
  physicsCrates,
  throwableCubes,
} from '../worlds/worldState.js';
import { heldObject, throwPower, aimYawOffset, aimPitchAngle, isSlingshotAiming } from './equipmentState.js';
import {
  trajectoryLine,
  rave,
  slingshotLine,
  aimReticle,
  trajectoryBeads,
  aimReticleRing,
  aimReticleDot,
} from './rig.js';
import { computeThrowVelocity } from './slingshot.js';
import { GRAVITY } from '../physics/constants.js';
import { upVec } from './motionState.js';

const ARC_DT = 0.035;
const tmpArcColor = new THREE.Color();
const tmpHitNormal = new THREE.Vector3(0, 1, 0);
const tmpReticleQuat = new THREE.Quaternion();

function testArcCollision(x, y, z, prevX, prevY, prevZ, r, normalOut) {
  // 1. Floor
  if (y <= r) {
    normalOut.set(0, 1, 0);
    return true;
  }

  // 2. Ramps
  for (const ramp of rampColliders) {
    const zMin = Math.min(ramp.zStart, ramp.zEnd) - r;
    const zMax = Math.max(ramp.zStart, ramp.zEnd) + r;
    if (x >= ramp.minX - r && x <= ramp.maxX + r && z >= zMin && z <= zMax) {
      const t = THREE.MathUtils.clamp((z - ramp.zStart) / (ramp.zEnd - ramp.zStart), 0, 1);
      const ry = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, t);
      if (y <= ry + r && prevY >= ry - 0.15) {
        normalOut.set(0, 1, 0);
        return true;
      }
    }
  }

  // 3. Static AABB boxColliders
  for (const box of boxColliders) {
    if (
      x >= box.minX - r && x <= box.maxX + r &&
      y >= box.minY - r && y <= box.maxY + r &&
      z >= box.minZ - r && z <= box.maxZ + r
    ) {
      if (prevY >= box.maxY + r - 0.08) {
        normalOut.set(0, 1, 0);
      } else if (prevX < box.minX - r + 0.05) {
        normalOut.set(-1, 0, 0);
      } else if (prevX > box.maxX + r - 0.05) {
        normalOut.set(1, 0, 0);
      } else if (prevZ < box.minZ - r + 0.05) {
        normalOut.set(0, 0, -1);
      } else if (prevZ > box.maxZ + r - 0.05) {
        normalOut.set(0, 0, 1);
      } else {
        normalOut.set(0, 1, 0);
      }
      return true;
    }
  }

  // 4. Cylinder colliders (pillars & beacon)
  for (const cyl of cylinderColliders) {
    if (y >= cyl.minY - r && y <= cyl.maxY + r) {
      const dx = x - cyl.x;
      const dz = z - cyl.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= cyl.radius + r) {
        if (prevY >= cyl.maxY + r - 0.08) {
          normalOut.set(0, 1, 0);
        } else if (dist > 1e-4) {
          normalOut.set(dx / dist, 0, dz / dist);
        } else {
          normalOut.set(0, 1, 0);
        }
        return true;
      }
    }
  }

  // 5. Dynamic crates & throwable cubes
  for (const other of [...physicsCrates, ...throwableCubes]) {
    if (other === heldObject || other.userData.isHeld) continue;
    const or = other.userData.radius || 0.36;
    const oh = other.userData.halfHeight || 0.36;
    const ox = other.position.x;
    const oy = other.position.y;
    const oz = other.position.z;
    if (
      Math.abs(x - ox) <= or + r &&
      Math.abs(y - oy) <= oh + r &&
      Math.abs(z - oz) <= or + r
    ) {
      if (prevY >= oy + oh + r - 0.08) {
        normalOut.set(0, 1, 0);
      } else {
        const dx = x - ox;
        const dz = z - oz;
        const d = Math.hypot(dx, dz) || 1;
        normalOut.set(dx / d, 0, dz / d);
      }
      return true;
    }
  }

  return false;
}

export function updateTrajectoryArc(elapsed = 0) {
  if (!trajectoryLine) return;
  if (!heldObject || !rave) {
    trajectoryLine.visible = false;
    if (slingshotLine) slingshotLine.visible = false;
    if (aimReticle) aimReticle.visible = false;
    for (const b of trajectoryBeads) b.visible = false;
    return;
  }
  const p0 = new THREE.Vector3();
  heldObject.getWorldPosition(p0);
  const v0 = computeThrowVelocity(heldObject.userData.isHeavy, throwPower, aimYawOffset, aimPitchAngle);
  const objRadius = heldObject.userData.radius || (heldObject.userData.isHeavy ? 0.36 : 0.22);

  const posAttr = trajectoryLine.geometry.getAttribute('position');
  const count = posAttr.count;
  let stopped = false;
  let hitStep = count - 1;
  let hitX = p0.x, hitY = p0.y, hitZ = p0.z;
  let prevX = p0.x, prevY = p0.y, prevZ = p0.z;
  tmpHitNormal.set(0, 1, 0);

  for (let i = 0; i < count; i++) {
    if (stopped) {
      posAttr.setXYZ(i, hitX, hitY, hitZ);
      continue;
    }
    const t = i * ARC_DT;
    const x = p0.x + v0.x * t;
    const y = p0.y + v0.y * t + 0.5 * GRAVITY * t * t;
    const z = p0.z + v0.z * t;

    if (i > 0 && testArcCollision(x, y, z, prevX, prevY, prevZ, objRadius, tmpHitNormal)) {
      let lo = 0, hi = 1;
      for (let step = 0; step < 4; step++) {
        const mid = (lo + hi) * 0.5;
        const mx = THREE.MathUtils.lerp(prevX, x, mid);
        const my = THREE.MathUtils.lerp(prevY, y, mid);
        const mz = THREE.MathUtils.lerp(prevZ, z, mid);
        if (testArcCollision(mx, my, mz, prevX, prevY, prevZ, objRadius, tmpHitNormal)) {
          hi = mid;
        } else {
          lo = mid;
        }
      }
      hitX = THREE.MathUtils.lerp(prevX, x, lo);
      hitY = THREE.MathUtils.lerp(prevY, y, lo);
      hitZ = THREE.MathUtils.lerp(prevZ, z, lo);
      posAttr.setXYZ(i, hitX, hitY, hitZ);
      hitStep = i;
      stopped = true;
    } else {
      posAttr.setXYZ(i, x, y, z);
      prevX = x;
      prevY = y;
      prevZ = z;
      hitX = x;
      hitY = y;
      hitZ = z;
    }
  }

  posAttr.needsUpdate = true;
  trajectoryLine.computeLineDistances();
  trajectoryLine.visible = true;

  // Color shift cyan -> amber -> orange-red with power
  tmpArcColor.setHex(0x38bdf8).lerp(new THREE.Color(0xfbbf24), throwPower);
  if (throwPower > 0.75) {
    tmpArcColor.lerp(new THREE.Color(0xf97316), (throwPower - 0.75) * 4.0);
  }
  trajectoryLine.material.color.copy(tmpArcColor);
  trajectoryLine.material.opacity = isSlingshotAiming ? 0.85 : 0.48;

  // Angry Birds style trajectory beads spaced evenly along the active arc
  for (let b = 0; b < trajectoryBeads.length; b++) {
    const bead = trajectoryBeads[b];
    const frac = (b + 1) / (trajectoryBeads.length + 1);
    const idxFloat = frac * hitStep;
    const idx0 = Math.min(hitStep, Math.floor(idxFloat));
    const idx1 = Math.min(hitStep, idx0 + 1);
    const alpha = idxFloat - idx0;
    bead.position.set(
      THREE.MathUtils.lerp(posAttr.getX(idx0), posAttr.getX(idx1), alpha),
      THREE.MathUtils.lerp(posAttr.getY(idx0), posAttr.getY(idx1), alpha),
      THREE.MathUtils.lerp(posAttr.getZ(idx0), posAttr.getZ(idx1), alpha)
    );
    const s = (1.15 - frac * 0.55) * (isSlingshotAiming ? 1.15 : 0.85);
    bead.scale.setScalar(s);
    bead.material.color.copy(tmpArcColor);
    bead.material.opacity = isSlingshotAiming ? 0.92 : 0.55;
    bead.visible = hitStep > 1;
  }

  // 3D Slingshot pullback band behind the held object when dragging
  if (slingshotLine) {
    if (isSlingshotAiming) {
      const bandAttr = slingshotLine.geometry.getAttribute('position');
      const vDir = v0.clone().normalize();
      const pullLen = 0.25 + throwPower * 0.95;
      bandAttr.setXYZ(0, p0.x, p0.y, p0.z);
      bandAttr.setXYZ(1, p0.x - vDir.x * pullLen, p0.y - vDir.y * pullLen * 0.5, p0.z - vDir.z * pullLen);
      bandAttr.needsUpdate = true;
      slingshotLine.material.color.copy(tmpArcColor);
      slingshotLine.visible = true;
    } else {
      slingshotLine.visible = false;
    }
  }

  // Update 3D landing reticle
  if (aimReticle) {
    aimReticle.visible = stopped;
    if (stopped) {
      aimReticle.position.set(
        hitX + tmpHitNormal.x * 0.03,
        hitY + tmpHitNormal.y * 0.03,
        hitZ + tmpHitNormal.z * 0.03
      );
      tmpReticleQuat.setFromUnitVectors(upVec, tmpHitNormal);
      aimReticle.quaternion.copy(tmpReticleQuat);
      const pulse = 1.0 + Math.sin(elapsed * 8.0) * 0.08 + throwPower * 0.22;
      aimReticle.scale.setScalar(pulse);
      if (aimReticleRing) aimReticleRing.material.color.copy(tmpArcColor);
      if (aimReticleDot) aimReticleDot.material.color.copy(tmpArcColor);
    }
  }
}
