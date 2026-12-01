// world.js — Floor Is Lava mini-game lifecycle, wave scheduler, and survival scoring

import * as THREE from 'three';
import { controls, scene, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { disposeObjectTree } from '../resources.js';
import { buildLavaArena, setTileColliderActive } from './arena.js';
import {
  SURVIVAL_TARGET_SECONDS,
  GRACE_SECONDS,
  LAVA_HAZARD_Y,
  LAVA_ACCENT,
  LAVA_ORANGE,
  WAVE_PATTERNS,
} from './config.js';

function computeScore(world, won = false) {
  return Math.round(world.survivedSeconds * 20) + world.orbsCollected * 150 + (won ? 300 : 0);
}

function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const remaining = Math.max(0, SURVIVAL_TARGET_SECONDS - world.survivedSeconds);
  const score = computeScore(world, world.finished && world.survivedSeconds >= SURVIVAL_TARGET_SECONDS);
  const sig = `${remaining.toFixed(1)}|${score}|${world.waveIndex}|${world.orbsCollected}|${world.finished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = `Get ready! Lava waves start in ${Math.max(0, GRACE_SECONDS - world.survivedSeconds).toFixed(1)}s`;
  if (world.finished) {
    objective = `Survived ${world.survivedSeconds.toFixed(2)}s! Orbs: ${world.orbsCollected}`;
  } else if (world.survivedSeconds >= GRACE_SECONDS) {
    objective = `Wave ${world.waveIndex} • Stay on safe tiles! • Orbs: ${world.orbsCollected}`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Survive:',
    carried: `${remaining.toFixed(1)}s`,
    coresLabel: 'Score:',
    cores: `${score}`,
    objective,
  });
}

function setTileState(world, tile, nextState, duration = 0) {
  tile.state = nextState;
  tile.timer = duration;

  if (nextState === 'safe') {
    tile.group.visible = true;
    tile.group.position.y = 0;
    tile.group.scale.set(1, 1, 1);
    tile.baseMesh.material = world.safeTileMat;
    tile.trimMesh.material = world.safeTrimMat;
    setTileColliderActive(tile, true);
  } else if (nextState === 'warning') {
    tile.group.visible = true;
    tile.group.position.y = 0;
    tile.group.scale.set(1, 1, 1);
    tile.baseMesh.material = world.warnTileMat;
    tile.trimMesh.material = world.warnTrimMat;
    setTileColliderActive(tile, true);
  } else if (nextState === 'gone') {
    tile.group.visible = false;
    setTileColliderActive(tile, false);
  }
}

function spawnBonusOrb(world) {
  const safeTiles = world.tiles.filter((t) => t.state === 'safe');
  if (safeTiles.length === 0 || !world.bonusOrbMesh) return;
  const pick = safeTiles[Math.floor(Math.random() * safeTiles.length)];
  world.bonusOrbTile = pick;
  world.bonusOrbActive = true;
  world.bonusOrbMesh.position.set(pick.x, 0.95, pick.z);
  world.bonusOrbMesh.visible = true;
}

function triggerNextWave(world) {
  const pattern = WAVE_PATTERNS[world.waveIndex % WAVE_PATTERNS.length];
  world.waveIndex += 1;

  // Escalate tempo smoothly from 1.85s warning down to 1.15s
  const progressRatio = Math.min(1, world.survivedSeconds / SURVIVAL_TARGET_SECONDS);
  const warnDuration = 1.85 - progressRatio * 0.7;
  const goneDuration = 2.4;

  let warnedCount = 0;
  for (const tile of world.tiles) {
    if (tile.state === 'safe' && pattern.shouldWarn(tile.row, tile.col)) {
      setTileState(world, tile, 'warning', warnDuration);
      tile.goneDuration = goneDuration;
      warnedCount += 1;
    }
  }

  if (warnedCount > 0) {
    playChime('checkpoint');
    world.uiRef?.showToast?.(`Wave ${world.waveIndex}: ${pattern.name}!`, 1.8);
  }
}

export function createFloorIsLavaWorld(context) {
  const world = {
    context,
    group: null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    uiRef: null,
    tiles: [],
    cornerBeacons: [],
    lavaMesh: null,
    lavaMat: null,
    safeTileMat: null,
    safeTrimMat: null,
    warnTileMat: null,
    warnTrimMat: null,
    bonusOrbMesh: null,
    bonusOrbTile: null,
    bonusOrbActive: false,
    orbCooldown: 4.5,
    orbsCollected: 0,
    survivedSeconds: 0,
    waveIndex: 0,
    nextWaveAt: GRACE_SECONDS,
    finished: false,
    lastHudSignature: '',
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
  };

  return {
    id: 'floor-is-lava',
    name: 'Floor Is Lava',
    subtitle: 'Platform Survival',
    baseFloorY: -999,
    spawnPosition: new THREE.Vector3(0, 0, 0),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Retry Arena',

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      world.disposed = false;
      world.mountEpoch += 1;

      setAtmosphere({
        background: 0x1c0a0a,
        fogColor: 0x1c0a0a,
        fogNear: 24,
        fogFar: 75,
        lightPos: [10, 22, 10],
        lightTarget: [0, 0, 0],
        shadowExtent: 16,
        shadowFar: 55,
        hemiSky: 0xfecaca,
        hemiGround: 0x450a0a,
        hemiIntensity: 1.15,
      });
      controls.maxPolarAngle = Math.PI * 0.56;

      world.group = new THREE.Group();
      scene.add(world.group);

      buildLavaArena(world);
      updateHud(world, true);
    },

    start() {
      world.survivedSeconds = 0;
      world.waveIndex = 0;
      world.nextWaveAt = GRACE_SECONDS;
      world.orbsCollected = 0;
      world.orbCooldown = 4.5;
      world.bonusOrbActive = false;
      world.bonusOrbTile = null;
      world.finished = false;
      world.lastHudSignature = '';

      if (world.bonusOrbMesh) world.bonusOrbMesh.visible = false;

      for (const tile of world.tiles) {
        setTileState(world, tile, 'safe', 0);
      }

      updateHud(world, true);
      world.uiRef?.showToast?.('Survive 45s! Jump off flashing tiles before they drop!', 3.0);
    },

    reset(ui) {
      world.uiRef = ui || world.uiRef;
      this.start();
    },

    update(dt, elapsed, raveObj, ui, onVictory) {
      if (!world.mounted || world.disposed) return;
      world.uiRef = ui || world.uiRef;

      // Animate lava glow & corner beacons
      if (world.lavaMat) {
        world.lavaMat.emissiveIntensity = 1.2 + Math.sin(elapsed * 3.2) * 0.25;
      }
      if (world.warnTrimMat) {
        world.warnTrimMat.emissiveIntensity = 1.1 + Math.sin(elapsed * 18.0) * 0.85;
      }
      for (let i = 0; i < world.cornerBeacons.length; i++) {
        const b = world.cornerBeacons[i];
        b.rotation.y += dt * 1.6;
        b.position.y = 4.1 + Math.sin(elapsed * 2.4 + i) * 0.12;
      }

      if (world.finished) {
        updateHud(world);
        return;
      }

      world.survivedSeconds += dt;

      // Wave scheduling
      if (world.survivedSeconds >= world.nextWaveAt) {
        triggerNextWave(world);
        const progressRatio = Math.min(1, world.survivedSeconds / SURVIVAL_TARGET_SECONDS);
        const waveInterval = 3.2 - progressRatio * 0.9;
        world.nextWaveAt = world.survivedSeconds + waveInterval;
      }

      // Tile state machine updates
      for (const tile of world.tiles) {
        if (tile.state === 'warning') {
          tile.timer -= dt;
          tile.group.position.y = Math.sin(elapsed * 42 + tile.row + tile.col) * 0.03;
          if (tile.timer <= 0) {
            setTileState(world, tile, 'gone', tile.goneDuration || 2.4);
            spawnBurst(new THREE.Vector3(tile.x, -0.2, tile.z), LAVA_ORANGE, 8, 2.6);
          }
        } else if (tile.state === 'gone') {
          tile.timer -= dt;
          if (tile.timer <= 0) {
            setTileState(world, tile, 'safe', 0);
          }
        }
      }

      // Bonus Orb spawn & pickup
      if (!world.bonusOrbActive) {
        world.orbCooldown -= dt;
        if (world.orbCooldown <= 0 && world.survivedSeconds >= GRACE_SECONDS) {
          spawnBonusOrb(world);
          world.orbCooldown = 6.0;
        }
      } else if (world.bonusOrbMesh) {
        world.bonusOrbMesh.rotation.y += dt * 2.5;
        world.bonusOrbMesh.position.y = 0.95 + Math.sin(elapsed * 3.4) * 0.14;
        if (world.bonusOrbTile && world.bonusOrbTile.state === 'gone') {
          world.bonusOrbActive = false;
          world.bonusOrbMesh.visible = false;
        } else if (raveObj) {
          const dx = raveObj.position.x - world.bonusOrbMesh.position.x;
          const dy = (raveObj.position.y + 0.65) - world.bonusOrbMesh.position.y;
          const dz = raveObj.position.z - world.bonusOrbMesh.position.z;
          if (dx * dx + dy * dy + dz * dz <= 1.15 * 1.15) {
            world.orbsCollected += 1;
            world.bonusOrbActive = false;
            world.bonusOrbMesh.visible = false;
            playChime('pickup');
            spawnBurst(world.bonusOrbMesh.position, 0xfacc15, 16, 3.6);
            world.uiRef?.showToast?.('+150 Bonus Orb!', 1.5);
          }
        }
      }

      // Win condition: survive full target duration
      if (world.survivedSeconds >= SURVIVAL_TARGET_SECONDS) {
        world.finished = true;
        world.survivedSeconds = SURVIVAL_TARGET_SECONDS;
        for (const tile of world.tiles) {
          setTileState(world, tile, 'safe', 0);
        }
        const finalScore = computeScore(world, true);
        if (raveObj) {
          spawnShockwave(new THREE.Vector3(raveObj.position.x, raveObj.position.y + 0.08, raveObj.position.z), 0xfacc15, 3.4);
          spawnBurst(new THREE.Vector3(raveObj.position.x, raveObj.position.y + 1.0, raveObj.position.z), 0xfacc15, 32, 5.0);
        }
        onVictory?.();
        updateHud(world, true);
        world.context?.finish({
          outcome: 'win',
          elapsedSeconds: SURVIVAL_TARGET_SECONDS,
          score: finalScore,
          summary: `Waves: ${world.waveIndex} • Orbs: ${world.orbsCollected}`,
        });
        return;
      }

      // Lose condition: fell into lava
      if (raveObj && raveObj.position.y <= LAVA_HAZARD_Y) {
        world.finished = true;
        const finalScore = computeScore(world, false);
        playChime('fall');
        spawnBurst(new THREE.Vector3(raveObj.position.x, LAVA_HAZARD_Y, raveObj.position.z), LAVA_ACCENT, 26, 4.8);
        updateHud(world, true);
        world.context?.finish({
          outcome: 'lose',
          elapsedSeconds: Number(world.survivedSeconds.toFixed(2)),
          score: finalScore,
          summary: `Fell at ${world.survivedSeconds.toFixed(1)}s • Waves: ${world.waveIndex}`,
        });
        return;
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

      for (const tile of world.tiles) {
        setTileColliderActive(tile, false);
      }
      world.tiles.length = 0;
      world.cornerBeacons.length = 0;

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
