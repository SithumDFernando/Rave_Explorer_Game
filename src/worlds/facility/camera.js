import * as THREE from 'three';
import { updateFollowCamera } from '../../game/cameraFollow.js';
import { cameraColliders } from '../worldState.js';

// The shared 1.2 minimum can put the eye outside a wall at contact.
// Sweep the whole near plane conservatively against the axis-aligned solids.
export function createClearance() {
  const ray = new THREE.Ray(), box = new THREE.Box3(), hit = new THREE.Vector3();
  const live = new THREE.Vector3(), boom = new THREE.Vector3(), lastEye = new THREE.Vector3();
  let shortened = false;

  function clearance(origin, direction, distance, margin) {
    ray.set(origin, direction);
    for (const mesh of cameraColliders) {
      box.setFromCenterAndSize(mesh.position, mesh.scale).expandByScalar(margin);
      if (box.containsPoint(origin)) return 0;
      if (ray.intersectBox(box, hit)) distance = Math.min(distance, hit.distanceTo(origin));
    }
    return distance;
  }

  function constrain(camera, controls, player, menu = false) {
    if (!player) return;
    const { target } = controls;
    live.copy(player.position).y += menu ? .85 : .8;
    const h = camera.near * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const pad = Math.hypot(h, h * camera.aspect) + .015;
    const lag = ray.direction.subVectors(target, live).length();
    if (lag && clearance(live, ray.direction.normalize(), lag, pad) < lag) {
      camera.position.sub(target).add(live);
      target.copy(live);
    }
    const length = ray.direction.subVectors(camera.position, target).length();
    ray.direction.normalize();
    let limit = clearance(target, ray.direction, length, pad);
    if (menu && limit < 1.4) {
      // Keep the menu portrait in the room even when facing a corner.
      for (let i = 0; i < 3 && limit < 1.4; i++) {
        ray.direction.applyAxisAngle(camera.up, Math.PI/2);
        limit = clearance(target, ray.direction, length, pad);
      }
    }
    camera.position.copy(target).addScaledVector(ray.direction, Math.max(.01, limit));
    if (!menu && limit < 1.6) {
      // Lift along the same azimuth instead of pushing through Rave's head.
      const lift = Math.sqrt(1.6 ** 2 - limit ** 2);
      ray.direction.multiplyScalar(limit).y += lift;
      const desired = ray.direction.length();
      const safe = clearance(target, ray.direction.normalize(), desired, pad);
      camera.position.copy(target).addScaledVector(ray.direction, safe);
    }
    camera.lookAt(target);
    lastEye.copy(camera.position);
    shortened = !menu && limit < boom.length() - .001;
  }

  return {
    follow(camera, controls, player, dt) {
      if (shortened && camera.position.equals(lastEye)) camera.position.copy(controls.target).add(boom);
      // OrbitControls emits change after applying orbit/zoom, before the shared ray clamp.
      const remember = () => boom.subVectors(camera.position, controls.target);
      remember();
      controls.addEventListener('change', remember);
      try {
        updateFollowCamera(player, dt);
      } finally {
        controls.removeEventListener('change', remember);
      }
      constrain(camera, controls, player);
      return true;
    },
    menu(camera, controls, player) {
      constrain(camera, controls, player, true);
    },
  };
}
