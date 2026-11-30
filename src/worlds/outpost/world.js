import * as THREE from 'three';
import { scene } from '../../scene.js';
import { buildTerrainAndRiver, buildLighting } from './environment.js';
import { registerInteractables, showToast } from './interactions.js';
import { loadExternalAssets } from './assets.js';
import { physicsCrates, throwableCubes } from '../worldState.js';
import { playChime } from '../../audio.js';
import { spawnBurst } from '../../effects.js';
import { disposeObjectTree } from '../../minigames/resources.js';

export function createOutpostWorld() {
  const world = {
    group: null,
    mounted: false,
    mountEpoch: 0,
    uiRef: null,
    campfireLit: true,
    campfireLight: null,
    campfireFlame: null,
    conveyorActive: true,
    conveyorBoostTimer: 0,
    leverHandle: null,
    leverAngle: -0.55,
    floorButtonMesh: null,
    buttonCooldown: 0,
    robotBase: null,
    robotArmB: null,
    robotArmD: null,
    robotClawA: null,
    robotClawB: null,
    pistonArm: null,
    pistonTop: null,
    conveyorBoxes: [],
  };

  return {
    id: 'outpost',
    name: 'Scrapyard Oasis',
    spawnPosition: new THREE.Vector3(0, 0, 8.2),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Reset Outpost',

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      const epoch = ++world.mountEpoch;
      scene.background = new THREE.Color(0x162230);
      scene.fog = new THREE.Fog(0x162230, 22, 54);

      world.group = new THREE.Group();
      scene.add(world.group);

      buildTerrainAndRiver(world);
      buildLighting(world);
      registerInteractables(world);

      ui.setStats({
        carried: '-',
        cores: 'Outpost',
        objective: 'Explore Scrapyard Oasis — [G] Grab/Throw Props, [T] Interact',
        victory: false,
      });

      loadExternalAssets(world, epoch);
    },

    unmount() {
      world.mounted = false;
      world.mountEpoch++;
      if (world.group) {
        disposeObjectTree(world.group);
        scene.remove(world.group);
        world.group = null;
      }
      world.conveyorBoxes.length = 0;
      world.robotBase = null;
      world.robotArmB = null;
      world.robotArmD = null;
      world.robotClawA = null;
      world.robotClawB = null;
      world.pistonArm = null;
      world.pistonTop = null;
      world.leverHandle = null;
      world.floorButtonMesh = null;
      world.campfireLight = null;
      world.campfireFlame = null;
      if (world.uiRef && world.uiRef.hideToast) world.uiRef.hideToast();
    },

    reset(ui) {
      world.campfireLit = true;
      world.conveyorActive = true;
      world.conveyorBoostTimer = 0;
      if (world.campfireFlame) world.campfireFlame.visible = true;
      if (world.campfireLight) world.campfireLight.intensity = 10;
      for (const obj of [...physicsCrates, ...throwableCubes]) {
        if (obj.userData.spawnPos) {
          if (obj.parent !== world.group) world.group.add(obj);
          obj.position.copy(obj.userData.spawnPos);
          obj.rotation.set(0, 0, 0);
          obj.userData.vel.set(0, 0, 0);
          obj.userData.angVel = 0;
          obj.userData.isHeld = false;
        }
      }
      if (ui && ui.hideToast) ui.hideToast();
    },

    clampPosition(pos) {
      pos.x = THREE.MathUtils.clamp(pos.x, -14.8, 14.8);
      pos.z = THREE.MathUtils.clamp(pos.z, -14.8, 14.8);
    },

    clampDynamicObject(obj) {
      obj.position.x = THREE.MathUtils.clamp(obj.position.x, -14.5, 14.5);
      obj.position.z = THREE.MathUtils.clamp(obj.position.z, -14.5, 14.5);
    },

    update(dt, elapsed, raveObj) {
      // Smoothly animate Lever handle (tilts along Z without tilting the base!)
      const targetLever = world.conveyorActive ? -0.55 : 0.55;
      world.leverAngle = THREE.MathUtils.lerp(world.leverAngle, targetLever, Math.min(1, dt * 10));
      if (world.leverHandle) {
        world.leverHandle.rotation.z = world.leverAngle;
      }

      // Campfire flicker
      if (world.campfireLit && world.campfireLight && world.campfireFlame) {
        world.campfireLight.intensity = 9.0 + Math.sin(elapsed * 14.0) * 1.8 + Math.cos(elapsed * 23.0) * 1.1;
        const s = 0.9 + Math.sin(elapsed * 16.0) * 0.14;
        world.campfireFlame.scale.set(s, 0.85 + Math.cos(elapsed * 19.0) * 0.2, s);
      }

      // Floor button step trigger
      if (world.buttonCooldown > 0) world.buttonCooldown -= dt;
      if (world.floorButtonMesh && raveObj && world.buttonCooldown <= 0) {
        const d = Math.hypot(raveObj.position.x - (-4.5), raveObj.position.z - (-5.5));
        if (d < 0.95 && raveObj.position.y < 0.8) {
          world.buttonCooldown = 2.0;
          world.conveyorActive = true;
          world.conveyorBoostTimer = 5.0;
          playChime('pickup');
          spawnBurst(new THREE.Vector3(-4.5, 0.4, -5.5), 0x22d3ee, 14, 3.2);
          showToast(world, 'Floor Button Pressed: Conveyor Overdrive (5s)!');
        }
      }

      // Conveyor & Machinery Animation
      if (world.conveyorBoostTimer > 0) world.conveyorBoostTimer = Math.max(0, world.conveyorBoostTimer - dt);
      if (world.conveyorActive) {
        const speedMul = world.conveyorBoostTimer > 0 ? 2.2 : 1.0;
        for (const pkg of world.conveyorBoxes) {
          pkg.position.x += 1.4 * speedMul * dt;
          if (pkg.position.x > 3.85) pkg.position.x = -3.85;
        }
        if (world.robotBase) {
          world.robotBase.rotation.y = Math.sin(elapsed * 1.4 * speedMul) * 0.85;
        }
        if (world.robotArmB) {
          world.robotArmB.rotation.z = Math.sin(elapsed * 2.2 * speedMul) * 0.25;
        }
        if (world.robotArmD) {
          world.robotArmD.rotation.z = -0.3 + Math.cos(elapsed * 2.2 * speedMul) * 0.25;
        }
        if (world.robotClawA && world.robotClawB) {
          const pinch = 0.12 + Math.sin(elapsed * 4.0 * speedMul) * 0.12;
          world.robotClawA.rotation.z = -pinch;
          world.robotClawB.rotation.z = pinch;
        }
        const pistonOffset = (Math.sin(elapsed * 3.5 * speedMul) * 0.5 + 0.5) * 0.45;
        if (world.pistonArm) world.pistonArm.position.y = pistonOffset;
        if (world.pistonTop) world.pistonTop.position.y = pistonOffset;
      }
    },
  };
}
