// world.js — The Labyrinth mini-game lifecycle, token collection, gate switches, and hint beacon

import * as THREE from 'three';
import { boxColliders, cameraColliders, interactables } from '../../worlds/worldState.js';
import { controls, scene, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { disposeObjectTree } from '../resources.js';
import { buildLabyrinthMaze, setGateColliderActive } from './maze.js';
import { LABYRINTH_TEAL, TOKEN_GOLD, cellToWorld } from './config.js';

function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const collectedCount = world.tokens.filter((t) => t.collected).length;
  const sig = `${world.elapsedRun.toFixed(1)}|${collectedCount}|${world.hintsUsed}|${world.finished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = `Collect 2 Access Tokens (${collectedCount}/2) • Pull switches [T] for shortcuts`;
  if (world.finished) {
    objective = `Escaped The Labyrinth in ${world.elapsedRun.toFixed(2)}s! (Hints: ${world.hintsUsed})`;
  } else if (collectedCount >= 2) {
    objective = 'Exit Gate UNLOCKED! Head to the North Exit!';
  }

  world.uiRef.setStats({
    carriedLabel: 'Time:',
    carried: `${world.elapsedRun.toFixed(1)}s`,
    coresLabel: 'Tokens:',
    cores: `${collectedCount} / 2`,
    objective,
  });
}

function toggleGate(world, gateId) {
  if (!world.mounted || world.disposed || world.finished) return;
  const gate = world.gates[gateId];
  if (!gate) return;
  gate.open = !gate.open;
  gate.mesh.visible = !gate.open;
  setGateColliderActive(world, gate, !gate.open);
  playChime(gate.open ? 'mantle' : 'dodge');
  spawnBurst(new THREE.Vector3(gate.x, 1.1, gate.z), LABYRINTH_TEAL, 14, 3.0);
  world.uiRef?.showToast?.(
    gate.open ? `Shortcut Gate ${gateId} OPENED!` : `Shortcut Gate ${gateId} CLOSED`,
    1.8
  );
}

function activateHint(world) {
  if (!world.mounted || world.disposed || world.finished) return;
  const remaining = world.tokens.filter((t) => !t.collected);
  if (remaining.length === 0) {
    world.uiRef?.showToast?.('All tokens collected! Head North to the Exit Gate!', 2.2);
    playChime('checkpoint');
    return;
  }

  world.hintsUsed += 1;
  world.hintBeamTimer = 6.0;
  for (const t of remaining) {
    t.beam.visible = true;
  }
  playChime('pickup');
  const names = remaining.map((t) => t.label).join(' & ');
  world.uiRef?.showToast?.(`Hint Beacon Active (6s): Look for ${names}!`, 2.8);
  updateHud(world, true);
}

export function createTheLabyrinthWorld(context) {
  const spawn = cellToWorld(3, 3);
  const world = {
    context,
    group: null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    uiRef: null,
    activeColliders: [],
    activeCameraColliders: [],
    activeInteractables: [],
    gates: {},
    leverHandles: {},
    leverAngles: { A: -0.55, B: -0.55 },
    tokens: [],
    exitGate: null,
    elapsedRun: 0,
    hintsUsed: 0,
    hintBeamTimer: 0,
    finished: false,
    lastHudSignature: '',
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
  };

  return {
    id: 'the-labyrinth',
    name: 'The Labyrinth',
    subtitle: 'Maze Navigation',
    baseFloorY: 0,
    spawnPosition: new THREE.Vector3(spawn.x, 0, spawn.z),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Reset Maze',

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      world.disposed = false;
      world.mountEpoch += 1;

      setAtmosphere({
        background: 0x071a1a,
        fogColor: 0x071a1a,
        fogNear: 20,
        fogFar: 65,
        lightPos: [10, 24, 10],
        lightTarget: [0, 0, 0],
        shadowExtent: 16,
        shadowFar: 60,
        hemiSky: 0x99f6e4,
        hemiGround: 0x0f172a,
        hemiIntensity: 1.15,
      });
      controls.maxPolarAngle = Math.PI * 0.48;

      world.group = new THREE.Group();
      scene.add(world.group);

      buildLabyrinthMaze(world, {
        onToggleGate: (gateId) => toggleGate(world, gateId),
        onUseHint: () => activateHint(world),
      });

      updateHud(world, true);
    },

    start() {
      world.elapsedRun = 0;
      world.hintsUsed = 0;
      world.hintBeamTimer = 0;
      world.finished = false;
      world.lastHudSignature = '';

      for (const token of world.tokens) {
        token.collected = false;
        token.mesh.visible = true;
        token.beam.visible = false;
      }

      for (const gateId of Object.keys(world.gates)) {
        const gate = world.gates[gateId];
        gate.open = false;
        gate.mesh.visible = true;
        setGateColliderActive(world, gate, true);
        world.leverAngles[gateId] = -0.55;
      }

      if (world.exitGate) {
        world.exitGate.unlocked = false;
        world.exitGate.barrierMesh.visible = true;
        world.exitGate.padMat.color.setHex(0xef4444);
      }

      updateHud(world, true);
      world.uiRef?.showToast?.('Find 2 Access Tokens and escape North! Hint Beacon is South.', 3.0);
    },

    reset(ui) {
      world.uiRef = ui || world.uiRef;
      this.start();
    },

    update(dt, elapsed, raveObj, ui, onVictory) {
      if (!world.mounted || world.disposed) return;
      world.uiRef = ui || world.uiRef;

      // Animate lever handles
      for (const gateId of ['A', 'B']) {
        const gate = world.gates[gateId];
        const target = gate?.open ? 0.55 : -0.55;
        world.leverAngles[gateId] = THREE.MathUtils.lerp(world.leverAngles[gateId], target, Math.min(1, dt * 10));
        if (world.leverHandles[gateId]) {
          world.leverHandles[gateId].rotation.z = world.leverAngles[gateId];
        }
      }

      // Animate uncollected tokens
      for (let i = 0; i < world.tokens.length; i++) {
        const token = world.tokens[i];
        if (!token.collected) {
          token.mesh.rotation.y += dt * 2.2;
          token.mesh.position.y = 1.0 + Math.sin(elapsed * 2.8 + i) * 0.14;
        }
      }

      // Hint beam timeout
      if (world.hintBeamTimer > 0) {
        world.hintBeamTimer = Math.max(0, world.hintBeamTimer - dt);
        if (world.hintBeamTimer === 0) {
          for (const token of world.tokens) token.beam.visible = false;
        }
      }

      if (world.finished) {
        updateHud(world);
        return;
      }

      world.elapsedRun += dt;

      // Token pickup check
      if (raveObj) {
        let newlyCollected = false;
        for (const token of world.tokens) {
          if (token.collected) continue;
          const dx = raveObj.position.x - token.x;
          const dz = raveObj.position.z - token.z;
          if (dx * dx + dz * dz <= 1.25 * 1.25 && Math.abs(raveObj.position.y) < 1.8) {
            token.collected = true;
            token.mesh.visible = false;
            token.beam.visible = false;
            newlyCollected = true;
            playChime('pickup');
            spawnBurst(new THREE.Vector3(token.x, 1.0, token.z), TOKEN_GOLD, 22, 4.0);
            const count = world.tokens.filter((t) => t.collected).length;
            world.uiRef?.showToast?.(`${token.label} collected! (${count}/2)`, 2.2);
          }
        }

        if (newlyCollected && world.exitGate && !world.exitGate.unlocked) {
          const allCollected = world.tokens.every((t) => t.collected);
          if (allCollected) {
            world.exitGate.unlocked = true;
            world.exitGate.barrierMesh.visible = false;
            world.exitGate.padMat.color.setHex(0x22c55e);
            playChime('powerup');
            world.uiRef?.showToast?.('All Tokens Collected! North Exit Gate UNLOCKED!', 2.8);
          }
        }

        // Exit Gate completion check
        if (world.exitGate?.unlocked) {
          const dx = raveObj.position.x - world.exitGate.x;
          const dz = raveObj.position.z - world.exitGate.z;
          if (dx * dx + dz * dz <= 1.25 * 1.25 && Math.abs(raveObj.position.y) < 1.8) {
            world.finished = true;
            const finalTime = Number(world.elapsedRun.toFixed(2));
            spawnShockwave(new THREE.Vector3(world.exitGate.x, 0.1, world.exitGate.z), 0x22c55e, 3.4);
            spawnBurst(new THREE.Vector3(world.exitGate.x, 1.1, world.exitGate.z), 0x22c55e, 30, 5.0);
            onVictory?.();
            updateHud(world, true);
            world.context?.finish({
              outcome: 'win',
              elapsedSeconds: finalTime,
              summary: `Escaped in ${finalTime.toFixed(2)}s • Hints: ${world.hintsUsed}`,
            });
            return;
          }
        }
      }

      updateHud(world);
    },

    unmount() {
      this.dispose();
    },

    dispose() {
      if (world.disposed) return;
      world.disposed = true;
      world.mounted = false;
      world.mountEpoch += 1;

      for (const c of world.activeColliders) {
        const idx = boxColliders.indexOf(c);
        if (idx !== -1) boxColliders.splice(idx, 1);
      }
      world.activeColliders.length = 0;

      for (const m of world.activeCameraColliders) {
        const idx = cameraColliders.indexOf(m);
        if (idx !== -1) cameraColliders.splice(idx, 1);
      }
      world.activeCameraColliders.length = 0;

      for (const item of world.activeInteractables) {
        const idx = interactables.indexOf(item);
        if (idx !== -1) interactables.splice(idx, 1);
      }
      world.activeInteractables.length = 0;

      world.tokens.length = 0;
      world.gates = {};
      world.leverHandles = {};
      world.exitGate = null;

      for (const geo of world.disposableGeos) geo.dispose();
      world.disposableGeos.length = 0;
      for (const mat of world.disposableMats) mat.dispose();
      world.disposableMats.length = 0;
      for (const tex of world.disposableTexs) tex.dispose();
      world.disposableTexs.length = 0;

      if (world.group) {
        disposeObjectTree(world.group);
        scene.remove(world.group);
        world.group = null;
      }

      controls.maxPolarAngle = Math.PI * 0.48;
      resetAtmosphere();
      world.uiRef?.setStats({ carriedLabel: 'Carried:', coresLabel: 'Deposited:' });
    },
  };
}
