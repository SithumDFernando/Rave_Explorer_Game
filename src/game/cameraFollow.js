import * as THREE from 'three';
import { getCameraShakeOffset } from '../player.js';
import { controls, camera } from '../scene.js';
import { cameraColliders } from '../worlds/worldState.js';

const camRaycaster = new THREE.Raycaster();
const camRayDir    = new THREE.Vector3();
const desiredTarget = new THREE.Vector3();
const deltaTarget   = new THREE.Vector3();
const shakeOffset   = new THREE.Vector3();

export function updateFollowCamera(raveObj, dt, targetHeight = 0.8, occlude = true) {
  if (raveObj) {
    // Smooth camera follow + Ground Slam shake
    getCameraShakeOffset(shakeOffset);
    desiredTarget.set(
      raveObj.position.x + shakeOffset.x,
      raveObj.position.y + targetHeight + shakeOffset.y,
      raveObj.position.z + shakeOffset.z
    );
    deltaTarget.subVectors(desiredTarget, controls.target);
    const followAlpha = Math.min(1, dt * 6);
    controls.target.addScaledVector(deltaTarget, followAlpha);
    camera.position.addScaledVector(deltaTarget, followAlpha);
  }

  controls.update();

  // Indoor camera-wall occlusion clamp
  if (occlude && cameraColliders.length > 0 && raveObj) {
    camRayDir.subVectors(camera.position, controls.target);
    const camDist = camRayDir.length();
    if (camDist > 0.2) {
      camRayDir.normalize();
      camRaycaster.set(controls.target, camRayDir);
      camRaycaster.far = camDist;
      const hits = camRaycaster.intersectObjects(cameraColliders, false);
      if (hits.length > 0 && hits[0].distance < camDist - 0.25) {
        const clampedDist = Math.max(1.2, hits[0].distance - 0.25);
        camera.position.copy(controls.target).addScaledVector(camRayDir, clampedDist);
      }
    }
  }
}
