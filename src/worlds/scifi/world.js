import * as THREE from 'three';
import { setDoorState, registerInteractables } from './interactions.js';
import { scene } from '../../scene.js';
import { buildStaticColliders, buildLighting, spawnRoomPhysicsProps } from './geometry.js';
import { loadExternalAssets } from './assets.js';
import { disposeObjectTree } from '../../minigames/resources.js';

export function createScifiPlaygroundWorld() {
  const world = {
    group: null,
    mounted: false,
    mountEpoch: 0,
    mixers: [],
    doorOpen: false,
    doorProgress: 0,
    doorLeafL: null,
    doorLeafR: null,
    doorStatusMat: null,
    doorLight: null,
    doorCollider: null,
    quadNpc: null,
    quadActions: {},
    quadActive: null,
    quadGreetTimer: 0,
    eyeDrone: null,
    droneSpotLight: null,
    droneWaypointIdx: 0,
    droneAlertTimer: 0,
    chestActions: {},
    chestOpen: false,
    uiRef: null,
    droneWaypoints: [
      new THREE.Vector3(0, 1.85, -19.0),
      new THREE.Vector3(0, 1.85, -11.8),
      new THREE.Vector3(3.6, 1.85, -2.5),
      new THREE.Vector3(-3.6, 1.85, 2.2),
      new THREE.Vector3(0, 1.85, -11.8),
    ],
  };

  return {
    id: 'scifi',
    name: 'Sci-Fi Playground',
    spawnPosition: new THREE.Vector3(0, 0, 5.2),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Reset Playground',

    toggleDoorFromTerminal() {
      setDoorState(world, !world.doorOpen);
    },

    isDoorOpen() {
      return world.doorOpen;
    },

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      const epoch = ++world.mountEpoch;
      scene.background = new THREE.Color(0x0b111c);
      scene.fog = new THREE.Fog(0x0b111c, 18, 46);

      world.group = new THREE.Group();
      scene.add(world.group);

      buildStaticColliders(world);
      buildLighting(world);
      spawnRoomPhysicsProps(world);
      registerInteractables(world);
      setDoorState(world, false, true);

      ui.setStats({
        carried: '-',
        cores: 'Sector 7',
        objective: 'Explore Sector 7: Open the Door, Terminal, NPC & Drone',
        victory: false,
      });

      this.assetsReady = loadExternalAssets(world, epoch);
    },

    unmount() {
      world.mounted = false;
      this.assetsReady = null;
      world.mountEpoch++;
      for (const mx of world.mixers) mx.stopAllAction();
      world.mixers.length = 0;
      if (world.group) {
        disposeObjectTree(world.group);
        scene.remove(world.group);
        world.group = null;
      }
      world.doorLeafL = null;
      world.doorLeafR = null;
      world.doorStatusMat = null;
      world.doorLight = null;
      world.doorCollider = null;
      world.quadNpc = null;
      world.eyeDrone = null;
      world.droneSpotLight = null;
      world.quadActions = {};
      world.chestActions = {};
      if (world.uiRef && world.uiRef.hideToast) world.uiRef.hideToast();
      if (world.uiRef && world.uiRef.closeTerminalModal) world.uiRef.closeTerminalModal();
    },

    reset(ui) {
      setDoorState(world, false, true);
      world.doorProgress = 0;
      world.chestOpen = false;
      world.droneWaypointIdx = 0;
      if (world.eyeDrone) world.eyeDrone.position.copy(world.droneWaypoints[0]);
      if (ui && ui.hideToast) ui.hideToast();
    },

    clampPosition(pos) {
      // Soft safety bounds matching outer walls
      pos.x = THREE.MathUtils.clamp(pos.x, -9.2, 9.2);
      pos.z = THREE.MathUtils.clamp(pos.z, -21.8, 9.2);
    },

    clampDynamicObject(obj) {
      obj.position.x = THREE.MathUtils.clamp(obj.position.x, -9.0, 9.0);
      obj.position.z = THREE.MathUtils.clamp(obj.position.z, -21.5, 9.0);
    },

    update(dt, elapsed, raveObj) {
      for (const mx of world.mixers) mx.update(dt);

      // Smoothly animate Mechanical Door leaves
      const targetDoor = world.doorOpen ? 1 : 0;
      world.doorProgress = THREE.MathUtils.lerp(world.doorProgress, targetDoor, Math.min(1, dt * 6.5));
      if (world.doorLeafL && world.doorLeafR) {
        world.doorLeafL.position.x = -world.doorProgress * 1.75;
        world.doorLeafR.position.x = world.doorProgress * 1.75;
      }

      // Friendly Quad-Bot NPC: face Rave gently when close
      if (world.quadNpc && raveObj) {
        const dx = raveObj.position.x - world.quadNpc.position.x;
        const dz = raveObj.position.z - world.quadNpc.position.z;
        if (dx * dx + dz * dz < 36) {
          const targetAngle = Math.atan2(dx, dz);
          const targetQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), targetAngle);
          world.quadNpc.quaternion.slerp(targetQ, Math.min(1, dt * 3.5));
        }
        if (world.quadGreetTimer > 0) {
          world.quadGreetTimer -= dt;
          if (world.quadGreetTimer <= 0 && world.quadActions['Idle'] && world.quadActive !== world.quadActions['Idle']) {
            world.quadActions['Idle'].reset().play();
            if (world.quadActive) world.quadActive.crossFadeTo(world.quadActions['Idle'], 0.25, true);
            world.quadActive = world.quadActions['Idle'];
          }
        }
      }

      // Patrolling EyeDrone
      if (world.eyeDrone) {
        const wp = world.droneWaypoints[world.droneWaypointIdx];
        // If door is closed and drone is in corridor wanting to enter room, bounce back to corridor end
        if (!world.doorOpen && world.eyeDrone.position.z < -10.5 && wp.z > -10.5) {
          world.droneWaypointIdx = 0;
        }
        const target = world.droneWaypoints[world.droneWaypointIdx];
        const toTarget = new THREE.Vector3().subVectors(target, world.eyeDrone.position);
        toTarget.y = 0;
        const dist = toTarget.length();
        if (dist < 0.25) {
          world.droneWaypointIdx = (world.droneWaypointIdx + 1) % world.droneWaypoints.length;
        } else {
          toTarget.normalize();
          const speed = 2.4;
          world.eyeDrone.position.addScaledVector(toTarget, speed * dt);
          const yaw = Math.atan2(toTarget.x, toTarget.z);
          const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
          world.eyeDrone.quaternion.slerp(q, Math.min(1, dt * 4.5));
        }
        world.eyeDrone.position.y = 1.85 + Math.sin(elapsed * 3.2) * 0.14;

        // Scanner alert color if Rave is close
        if (raveObj && world.droneSpotLight) {
          const dRave = world.eyeDrone.position.distanceTo(raveObj.position);
          if (dRave < 4.2) {
            world.droneSpotLight.color.setHex(0xfef08a);
            if (world.droneAlertTimer <= 0) {
              world.droneAlertTimer = 3.0;
            }
          } else {
            world.droneSpotLight.color.setHex(0xef4444);
          }
          if (world.droneAlertTimer > 0) world.droneAlertTimer -= dt;
        }
      }
    },
  };
}
