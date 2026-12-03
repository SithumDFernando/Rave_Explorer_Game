import * as THREE from 'three';
import { scene, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { clearEffects } from '../../effects.js';
import { isPlayerGrounded } from '../../player.js';
import { buildFacility } from './geometry.js';
import { createDoor } from './door.js';
import { createClearance } from './camera.js';
import { contains, decks, overlook, spawn } from './layout.js';

export function createFacilityWorld(recover) {
  let build, door, player, hud, reached, clearance;
  function objective(text) {
    hud.setStats({ carriedLabel: '', coresLabel: '', cores: '', objective: text });
  }
  function reset() {
    if (!build) return;
    player = null;
    reached = false;
    clearance = createClearance();
    clearEffects();
    door.reset();
    objective('Use the access console');
  }
  return {
    id: 'facility', name: 'Facility', resetButtonLabel: 'Reset',
    spawnPosition: new THREE.Vector3(...spawn), spawnYaw: Math.PI,
    baseFloorY: -30, floorSurface: 'metal',
    mount(ui) {
      hud = ui;
      setAtmosphere({
        background: 0x243747, fogColor: 0x425b73, fogNear: 18, fogFar: 75,
        lightPos: [9, 21, -6], lightTarget: [5, 0, -11], shadowExtent: 19, shadowFar: 48,
        hemiSky: 0xcdeaff, hemiGround: 0x54657e, hemiIntensity: 1.6,
      });
      build = buildFacility();
      scene.add(build.group);
      door = createDoor(build, ui, () => player, () => objective('Reach the overlook'));
      reset();
    },
    reset,
    updateCamera(camera, controls, raveObj, dt) {
      return clearance.follow(camera, controls, raveObj, dt);
    },
    clearShowcaseCamera(camera, controls, raveObj) {
      clearance.menu(camera, controls, raveObj);
    },
    update(dt, elapsed, raveObj, ui) {
      player = raveObj;
      if (!build || !player || ui.isMainMenuOpen()) return;
      const feet = player.position;
      if (feet.y < -1 || !decks.some(rect => contains(rect, feet))) {
        player = null;
        recover();
        return;
      }
      door.update(dt);
      if (!reached && isPlayerGrounded() && Math.abs(feet.y) < .01 && contains(overlook, feet)) {
        reached = true;
        objective('Atrium reached');
      }
    },
    unmount() {
      if (!build) return;
      build.dispose();
      hud.setInteractPrompt(null);
      objective('');
      resetAtmosphere();
      build = door = player = hud = clearance = null;
      reached = false;
    },
  };
}
