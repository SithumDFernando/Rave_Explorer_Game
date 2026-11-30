import { interactables } from '../worldState.js';
import * as THREE from 'three';
import { playChime } from '../../audio.js';
import { spawnBurst } from '../../effects.js';

export function showToast(world, msg, duration = 3.5) {
  if (world.uiRef && world.uiRef.showToast) world.uiRef.showToast(msg, duration);
}

export function registerInteractables(world) {
  interactables.push({
    id: 'campfire',
    position: new THREE.Vector3(5.2, 0.5, 6.2),
    radius: 2.3,
    getLabel: () => (world.campfireLit ? '[T] Extinguish Campfire' : '[T] Light Campfire'),
    onInteract: () => {
      world.campfireLit = !world.campfireLit;
      playChime(world.campfireLit ? 'pickup' : 'dodge');
      if (world.campfireFlame) world.campfireFlame.visible = world.campfireLit;
      if (world.campfireLight) world.campfireLight.intensity = world.campfireLit ? 10 : 0;
      spawnBurst(new THREE.Vector3(5.2, 0.4, 6.2), world.campfireLit ? 0xf97316 : 0x94a3b8, 12, 3.0);
      showToast(world, world.campfireLit ? 'Campfire lit!' : 'Campfire extinguished.');
    },
  });

  interactables.push({
    id: 'lever',
    position: new THREE.Vector3(0, 0.6, -5.2),
    radius: 2.2,
    getLabel: () => (world.conveyorActive ? '[T] Pause Conveyor & Machinery' : '[T] Start Conveyor & Machinery'),
    onInteract: () => {
      world.conveyorActive = !world.conveyorActive;
      playChime(world.conveyorActive ? 'mantle' : 'dodge');
      showToast(world, world.conveyorActive ? 'Industrial Conveyor: ONLINE' : 'Industrial Conveyor: PAUSED');
    },
  });

  interactables.push({
    id: 'till',
    position: new THREE.Vector3(7.6, 0.8, -5.2),
    radius: 2.2,
    getLabel: () => '[T] Ring Outpost Register',
    onInteract: () => {
      playChime('victory');
      spawnBurst(new THREE.Vector3(7.6, 1.3, -5.2), 0xffc400, 14, 3.4);
      showToast(world, 'OUTPOST REGISTER: +1 Scrapyard Supply Token! (Cha-ching!)');
    },
  });

  interactables.push({
    id: 'scifi-terminal',
    position: new THREE.Vector3(-7.6, 0.8, -5.8),
    radius: 2.3,
    getLabel: () => '[T] Pulse Factory Overdrive',
    onInteract: () => {
      world.conveyorActive = true;
      world.conveyorBoostTimer = 6.0;
      playChime('deposit');
      spawnBurst(new THREE.Vector3(-7.6, 1.2, -5.8), 0x22d3ee, 18, 4.0);
      showToast(world, 'OVERDRIVE ENGAGED: Conveyor & Robot Arm at 2x speed for 6s!');
    },
  });
}
