import * as THREE from 'three';
import { scene, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { clearEffects } from '../../effects.js';
import { isPlayerGrounded } from '../../player.js';
import { buildActivationSector } from './geometry.js';
import { buildAtriumSector } from './atrium.js';
import { buildFreightThreshold } from './freight.js';
import { createSectorStream } from './streaming.js';
import { createDoor } from './door.js';
import { createClearance } from './camera.js';
import { contains, courtY, freightTurn, onFacilityRoute, overlook, spawn } from './layout.js';

export function createFacilityWorld(recover) {
  const spawnPosition = new THREE.Vector3(...spawn);
  const access = { activated: false, t: 0 };
  let root, stream, door, player, hud, reached, arrived, framed, clearance;
  function objective(text) {
    hud.setStats({ carriedLabel: '', coresLabel: '', cores: '', objective: text });
  }
  function syncSectors({ y, z }) {
    const required = [];
    // Prefetch beyond the next bend and leave a wider margin on retreat.
    if (y > -3 && z > (stream.has('s01') ? -38 : -33)) required.push('s01');
    if (y < -1 || z < (stream.has('s02') ? -6.8 : -8.5)) required.push('s02');
    if (y < (stream.has('s03') ? -2.6 : -4.2)) {
      required.push('s03');
    }
    stream.sync(required);
  }
  function reset() {
    if (!stream) return;
    player = null;
    reached = false;
    arrived = false;
    framed = false;
    clearance = createClearance();
    clearEffects();
    access.activated = false;
    access.t = 0;
    syncSectors(spawnPosition);
    door.restore();
    objective('Use the access console');
  }
  return {
    id: 'facility', name: 'Facility', resetButtonLabel: 'Reset',
    spawnPosition, spawnYaw: Math.PI,
    baseFloorY: -30, floorSurface: 'metal',
    mount(ui) {
      hud = ui;
      setAtmosphere({
        background: 0x243747, fogColor: 0x425b73, fogNear: 18, fogFar: 75,
        lightPos: [9, 21, -6], lightTarget: [5, 0, -11], shadowExtent: 19, shadowFar: 48,
        hemiSky: 0xcdeaff, hemiGround: 0x54657e, hemiIntensity: 1.6,
      });
      root = new THREE.Group();
      root.name = 'Facility';
      scene.add(root);
      stream = createSectorStream(root, {
        s01() {
          const sector = buildActivationSector();
          door = createDoor(sector, ui, () => player, () => objective('Reach the overlook'), access);
          return {
            group: sector.group,
            dispose() {
              door.dispose();
              door = null;
              sector.dispose();
            },
          };
        },
        s02: buildAtriumSector,
        s03: buildFreightThreshold,
      });
      reset();
    },
    reset,
    updateCamera(camera, controls, raveObj, dt) {
      const feet = raveObj?.position;
      if (!framed && feet && feet.y >= 0 && feet.y < .2 &&
          feet.x >= 8 && feet.x <= 12 && feet.z < -20.35 && feet.z > -22) {
        clearance.frameAtrium(camera, controls);
        framed = true;
      }
      return clearance.follow(camera, controls, raveObj, dt);
    },
    clearShowcaseCamera(camera, controls, raveObj) {
      clearance.menu(camera, controls, raveObj);
    },
    update(dt, elapsed, raveObj, ui) {
      player = raveObj;
      if (!stream || !player || ui.isMainMenuOpen()) return;
      const feet = player.position;
      if (!onFacilityRoute(feet)) {
        player = null;
        syncSectors(spawnPosition);
        recover();
        return;
      }
      syncSectors(feet);
      door?.update(dt);
      if (!reached && isPlayerGrounded() && Math.abs(feet.y) < .01 && contains(overlook, feet)) {
        reached = true;
        if (!arrived) objective('Atrium reached');
      }
      if (!arrived && isPlayerGrounded() && Math.abs(feet.y - courtY) < .01 && contains(freightTurn, feet)) {
        arrived = true;
        objective('S03 freight threshold');
      }
    },
    unmount() {
      if (!stream) return;
      stream.dispose();
      root.removeFromParent();
      hud.setInteractPrompt(null);
      objective('');
      resetAtmosphere();
      root = stream = door = player = hud = clearance = null;
      reached = false;
    },
  };
}
