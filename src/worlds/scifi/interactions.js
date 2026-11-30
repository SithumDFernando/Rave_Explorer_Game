import { playChime } from '../../audio.js';
import { interactables } from '../worldState.js';
import * as THREE from 'three';
import { spawnBurst } from '../../effects.js';

function showToast(world, msg, duration = 3.5) {
  if (world.uiRef && world.uiRef.showToast) world.uiRef.showToast(msg, duration);
}

export function setDoorState(world, open, silent = false) {
  world.doorOpen = open;
  if (!silent) playChime(open ? 'mantle' : 'dodge');
  if (world.doorCollider) {
    if (open) {
      world.doorCollider.minY = -10;
      world.doorCollider.maxY = -9;
    } else {
      world.doorCollider.minY = 0;
      world.doorCollider.maxY = 4.2;
    }
  }
  if (world.doorStatusMat) {
    world.doorStatusMat.color.setHex(open ? 0x22d3ee : 0xf59e0b);
    world.doorStatusMat.emissive.setHex(open ? 0x06b6d4 : 0xd97706);
  }
  if (world.doorLight) {
    world.doorLight.color.setHex(open ? 0x22d3ee : 0xf59e0b);
  }
  if (world.uiRef && world.uiRef.setDoorStatus) {
    world.uiRef.setDoorStatus(open);
  }
}

export function registerInteractables(world) {
  interactables.push({
    id: 'door',
    position: new THREE.Vector3(0, 1.0, -9.8),
    radius: 2.6,
    getLabel: () => (world.doorOpen ? '[T] Close Mechanical Door' : '[T] Open Mechanical Door'),
    onInteract: () => {
      setDoorState(world, !world.doorOpen);
      showToast(world, world.doorOpen ? 'Mechanical Door: OPENED' : 'Mechanical Door: SEALED');
    },
  });

  interactables.push({
    id: 'terminal',
    position: new THREE.Vector3(-5.2, 1.0, -4.5),
    radius: 2.3,
    getLabel: () => '[T] Access Sector 7 Terminal',
    onInteract: () => {
      if (world.uiRef && world.uiRef.openTerminalModal) {
        playChime('pickupObj');
        world.uiRef.openTerminalModal(() => setDoorState(world, !world.doorOpen));
      }
    },
  });

  interactables.push({
    id: 'npc',
    position: new THREE.Vector3(4.2, 0.8, -2.5),
    radius: 2.5,
    getLabel: () => '[T] Talk to Quad-Bot',
    onInteract: () => {
      playChime('pickup');
      world.quadGreetTimer = 2.0;
      if (world.quadActions['Look'] && world.quadActive !== world.quadActions['Look']) {
        world.quadActions['Look'].reset().setLoop(THREE.LoopOnce, 1).play();
        if (world.quadActive) world.quadActive.crossFadeTo(world.quadActions['Look'], 0.15, true);
        world.quadActive = world.quadActions['Look'];
      }
      spawnBurst(new THREE.Vector3(4.2, 1.4, -2.5), 0x22d3ee, 14, 3.2);
      showToast(world, 'QUAD-BOT: "Welcome to Sector 7, Rave! Use the terminal or open the corridor gate."', 4.5);
    },
  });

  interactables.push({
    id: 'chest',
    position: new THREE.Vector3(0, 0.6, -20.8),
    radius: 2.2,
    getLabel: () => (world.chestOpen ? '[T] Close Supply Chest' : '[T] Open Supply Chest'),
    onInteract: () => {
      world.chestOpen = !world.chestOpen;
      playChime(world.chestOpen ? 'pickup' : 'dodge');
      const clip = world.chestOpen ? world.chestActions['Open'] : world.chestActions['Close'];
      if (clip) {
        for (const a of Object.values(world.chestActions)) a.stop();
        clip.reset().setLoop(THREE.LoopOnce, 1);
        clip.clampWhenFinished = true;
        clip.play();
      }
      if (world.chestOpen) {
        spawnBurst(new THREE.Vector3(0, 0.8, -20.8), 0xffc400, 20, 4.0);
        showToast(world, 'Supply Chest opened! Sector 7 diagnostics nominal.');
      }
    },
  });
}
