import { CHECKPOINT_DEFS, SHARD_DEFS, SKY_ACCENT, SKY_ACCENT_BRIGHT, FALL_PLANE_Y } from './config.js';
import { resetPlayer, launchPlayer } from '../../player.js';
import { controls, camera, setAtmosphere, scene, resetAtmosphere } from '../../scene.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import * as THREE from 'three';
import { buildCourseGeometry, loadKitDecorations } from './course.js';
import { updateMovingPlatforms } from './movingPlatforms.js';
import { disposeObjectTree } from '../resources.js';

function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const timeStr = world.courseStarted ? `${world.courseElapsed.toFixed(1)}s` : 'READY';
  const cpStr = `${world.activeCheckpoint} / ${CHECKPOINT_DEFS.length}`;
  const sig = `${timeStr}|${cpStr}|${world.falls}|${world.shardsCollected}|${world.finished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = 'Cross the START GATE to start timer (Practice Jump & Dash!)';
  if (world.finished) {
    objective = `Summit Reached in ${world.courseElapsed.toFixed(2)}s!`;
  } else if (world.courseStarted) {
    const nextTarget = world.activeCheckpoint < CHECKPOINT_DEFS.length
      ? `Checkpoint ${world.activeCheckpoint + 1}`
      : 'Summit Finish Ring';
    objective = `Reach ${nextTarget} • Falls: ${world.falls} • Shards: ${world.shardsCollected}/${SHARD_DEFS.length}`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Timer:',
    carried: timeStr,
    coresLabel: 'Checkpoints:',
    cores: cpStr,
    objective,
    victory: world.finished,
  });
}

function respawnAtCheckpoint(world, raveObj) {
  world.falls += 1;
  resetPlayer(world.latestRespawnPos, world.latestRespawnYaw);
  if (raveObj) {
    const fwdX = Math.sin(world.latestRespawnYaw);
    const fwdZ = Math.cos(world.latestRespawnYaw);
    controls.target.set(world.latestRespawnPos.x, world.latestRespawnPos.y + 0.8, world.latestRespawnPos.z);
    camera.position.set(
      world.latestRespawnPos.x - fwdX * 4.4,
      world.latestRespawnPos.y + 3.0,
      world.latestRespawnPos.z - fwdZ * 4.4
    );
  }
  playChime('fall');
  spawnBurst(world.latestRespawnPos.clone().add(new THREE.Vector3(0, 0.7, 0)), SKY_ACCENT, 18, 3.6);
  const label = world.activeCheckpoint === 0 ? 'Start Deck' : `Checkpoint ${world.activeCheckpoint}`;
  world.uiRef?.showToast?.(`Fell! Respawned at ${label}`, 2.2);
  updateHud(world, true);
}

export function createSkyboundWorld(context) {
  const startSpawn = new THREE.Vector3(0, 0, 15.2);
  const world = {
    context,
    group: null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    uiRef: null,
    courseStarted: false,
    courseElapsed: 0,
    activeCheckpoint: 0,
    falls: 0,
    shardsCollected: 0,
    finished: false,
    launchCooldown: 0,
    earlyWarningCooldown: 0,
    lastHudSignature: '',
    startSpawn,
    latestRespawnPos: startSpawn.clone(),
    latestRespawnYaw: Math.PI,
    movingPlatforms: [],
    checkpointNodes: [],
    launchPadNodes: [],
    shardNodes: [],
    cloudMeshes: [],
    startGateStripMat: null,
    summitRingMesh: null,
    summitCrystal: null,
    summitBeaconMat: null,
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
    loadedGltfRoots: [],
  };

  return {
    id: 'skybound',
    name: 'Skybound',
    subtitle: 'Vertical Parkour',
    baseFloorY: -999,
    spawnPosition: world.startSpawn.clone(),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Retry Course',

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      world.disposed = false;
      const epoch = ++world.mountEpoch;

      setAtmosphere({
        background: 0x163252,
        fogColor: 0x163252,
        fogNear: 45,
        fogFar: 145,
        lightPos: [16, 32, 16],
        lightTarget: [-1, 6, -2],
        shadowExtent: 28,
        shadowFar: 85,
        hemiSky: 0xe0f2fe,
        hemiGround: 0x1e293b,
        hemiIntensity: 1.3,
      });
      controls.maxPolarAngle = Math.PI * 0.62;

      world.group = new THREE.Group();
      scene.add(world.group);

      buildCourseGeometry(world);
      loadKitDecorations(world, epoch);
      updateHud(world, true);
    },

    start() {
      world.courseStarted = false;
      world.courseElapsed = 0;
      world.activeCheckpoint = 0;
      world.falls = 0;
      world.shardsCollected = 0;
      world.finished = false;
      world.launchCooldown = 0;
      world.earlyWarningCooldown = 0;
      world.latestRespawnPos = world.startSpawn.clone();
      world.latestRespawnYaw = Math.PI;
      world.lastHudSignature = '';

      for (const cp of world.checkpointNodes) {
        cp.reached = false;
        cp.ringMat.color.setHex(0xf59e0b);
        cp.gemMat.color.setHex(0xfbbf24);
        cp.gemMat.emissive.setHex(0xd97706);
      }
      for (const sh of world.shardNodes) {
        sh.collected = false;
        sh.mesh.visible = true;
      }
      if (world.startGateStripMat) world.startGateStripMat.color.setHex(SKY_ACCENT_BRIGHT);
      if (world.summitBeaconMat) {
        world.summitBeaconMat.color.setHex(0x94a3b8);
        world.summitBeaconMat.emissive.setHex(SKY_ACCENT);
      }

      updateHud(world, true);
      world.uiRef?.showToast?.('Cross the START GATE to begin the timed climb!', 3.2);
    },

    reset(ui) {
      world.uiRef = ui || world.uiRef;
      this.start();
    },

    update(dt, elapsed, raveObj, ui, onVictory) {
      if (!world.mounted || world.disposed) return;
      world.uiRef = ui || world.uiRef;

      if (world.launchCooldown > 0) world.launchCooldown = Math.max(0, world.launchCooldown - dt);
      if (world.earlyWarningCooldown > 0) world.earlyWarningCooldown = Math.max(0, world.earlyWarningCooldown - dt);

      if (world.courseStarted && !world.finished) {
        world.courseElapsed += dt;
      }

      // 1. Update moving platforms & player carry
      updateMovingPlatforms(world, dt, elapsed, raveObj);

      // 2. Animate world props
      for (const pad of world.launchPadNodes) {
        pad.ring.position.y = 0.22 + ((elapsed * 1.6) % 0.45);
        pad.ring2.position.y = 0.22 + (((elapsed * 1.6) + 0.22) % 0.45);
      }
      for (const cp of world.checkpointNodes) {
        cp.gem.rotation.y += dt * (cp.reached ? 2.6 : 1.2);
        cp.gem.position.y = cp.y + 1.45 + Math.sin(elapsed * 2.4 + cp.index) * 0.1;
      }
      for (const sh of world.shardNodes) {
        if (!sh.collected) {
          sh.mesh.rotation.y += dt * 2.2;
          sh.mesh.position.y = sh.baseY + Math.sin(elapsed * 2.8 + sh.phase) * 0.12;
        }
      }
      for (const cl of world.cloudMeshes) {
        cl.mesh.position.x = cl.baseX + Math.sin(elapsed * 0.18 + cl.phase) * 1.6;
        cl.mesh.position.y = cl.baseY + Math.cos(elapsed * 0.25 + cl.phase) * 0.25;
      }
      if (world.summitRingMesh && world.summitCrystal) {
        world.summitRingMesh.rotation.y += dt * 1.1;
        world.summitCrystal.rotation.y -= dt * 2.0;
        world.summitCrystal.position.y = 17.85 + Math.sin(elapsed * 2.5) * 0.14;
      }

      if (!raveObj || world.finished) {
        updateHud(world);
        return;
      }

      const px = raveObj.position.x;
      const py = raveObj.position.y;
      const pz = raveObj.position.z;

      // 3. Start Gate trigger
      if (!world.courseStarted && pz <= 9.0 && Math.abs(px) <= 2.3 && py >= -0.3 && py <= 3.2) {
        world.courseStarted = true;
        world.courseElapsed = 0;
        playChime('checkpoint');
        spawnBurst(new THREE.Vector3(px, py + 0.8, 9.0), SKY_ACCENT_BRIGHT, 22, 4.0);
        if (world.startGateStripMat) world.startGateStripMat.color.setHex(0x22d3ee);
        world.uiRef?.showToast?.('GO! Ascend to Checkpoint 1!', 2.2);
      }

      // 4. Sequential Checkpoints
      for (const cp of world.checkpointNodes) {
        const dist = Math.hypot(px - cp.x, pz - cp.z);
        if (dist <= cp.triggerRadius && Math.abs(py - cp.y) <= 1.8) {
          if (!cp.reached && cp.index === world.activeCheckpoint + 1) {
            cp.reached = true;
            world.activeCheckpoint = cp.index;
            world.latestRespawnPos.set(cp.x, cp.y, cp.z);
            world.latestRespawnYaw = cp.yaw;
            if (!world.courseStarted) world.courseStarted = true;
            cp.ringMat.color.setHex(0x22d3ee);
            cp.gemMat.color.setHex(0x38bdf8);
            cp.gemMat.emissive.setHex(0x0284c7);
            playChime('checkpoint');
            spawnShockwave(new THREE.Vector3(cp.x, cp.y + 0.05, cp.z), SKY_ACCENT, 2.2);
            spawnBurst(new THREE.Vector3(cp.x, cp.y + 1.0, cp.z), SKY_ACCENT_BRIGHT, 20, 4.0);
            const nextMsg = cp.index < CHECKPOINT_DEFS.length
              ? `Checkpoint ${cp.index}/${CHECKPOINT_DEFS.length} activated!`
              : 'Final Checkpoint! Launch to the Summit!';
            world.uiRef?.showToast?.(nextMsg, 2.4);
          } else if (!cp.reached && cp.index > world.activeCheckpoint + 1 && world.earlyWarningCooldown <= 0) {
            world.earlyWarningCooldown = 2.5;
            world.uiRef?.showToast?.(`Activate Checkpoint ${world.activeCheckpoint + 1} first!`, 2.2);
          }
        }
      }

      // 5. Upward Launch Pads
      if (world.launchCooldown <= 0) {
        for (const pad of world.launchPadNodes) {
          const dist = Math.hypot(px - pad.x, pz - pad.z);
          if (dist <= pad.radius && Math.abs(py - pad.y) <= 0.85) {
            world.launchCooldown = 0.45;
            launchPlayer(pad.vy, { resetDoubleJump: true, sound: 'launch' });
            spawnShockwave(new THREE.Vector3(pad.x, pad.y + 0.14, pad.z), SKY_ACCENT_BRIGHT, 2.6);
            spawnBurst(new THREE.Vector3(pad.x, pad.y + 0.4, pad.z), 0x67e8f9, 24, 4.8);
            break;
          }
        }
      }

      // 6. Optional Sky Shards
      for (const sh of world.shardNodes) {
        if (sh.collected) continue;
        const dx = px - sh.mesh.position.x;
        const dy = (py + 0.65) - sh.mesh.position.y;
        const dz = pz - sh.mesh.position.z;
        if (dx * dx + dy * dy + dz * dz <= 1.05 * 1.05) {
          sh.collected = true;
          sh.mesh.visible = false;
          world.shardsCollected += 1;
          playChime('pickup');
          spawnBurst(sh.mesh.position, 0x67e8f9, 16, 3.6);
        }
      }

      // 7. Summit Finish Ring
      const summitDist = Math.hypot(px - (-5.2), pz - 16.4);
      if (summitDist <= 2.15 && Math.abs(py - 15.8) <= 2.4) {
        if (world.activeCheckpoint >= CHECKPOINT_DEFS.length) {
          world.finished = true;
          if (world.summitBeaconMat) {
            world.summitBeaconMat.color.setHex(0xfacc15);
            world.summitBeaconMat.emissive.setHex(0xf59e0b);
          }
          spawnShockwave(new THREE.Vector3(-5.2, 15.85, 16.4), 0xfacc15, 3.8);
          spawnBurst(new THREE.Vector3(-5.2, 17.2, 16.4), 0xfacc15, 36, 5.4);
          onVictory?.();
          updateHud(world, true);
          world.context?.finish({
            outcome: 'win',
            elapsedSeconds: Number(world.courseElapsed.toFixed(2)),
            summary: `Checkpoints: ${world.activeCheckpoint}/${CHECKPOINT_DEFS.length} • Falls: ${world.falls} • Shards: ${world.shardsCollected}/${SHARD_DEFS.length}`,
          });
          return;
        } else if (world.earlyWarningCooldown <= 0) {
          world.earlyWarningCooldown = 2.5;
          world.uiRef?.showToast?.(`Touch all ${CHECKPOINT_DEFS.length} Checkpoints first (${world.activeCheckpoint}/${CHECKPOINT_DEFS.length})!`, 2.5);
        }
      }

      // 8. Fall-out reset plane
      if (py < FALL_PLANE_Y) {
        respawnAtCheckpoint(world, raveObj);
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

      world.movingPlatforms.length = 0;
      world.checkpointNodes.length = 0;
      world.launchPadNodes.length = 0;
      world.shardNodes.length = 0;
      world.cloudMeshes.length = 0;

      for (const root of world.loadedGltfRoots) disposeObjectTree(root);
      world.loadedGltfRoots.length = 0;

      for (const geo of world.disposableGeos) geo.dispose();
      world.disposableGeos.length = 0;
      for (const mat of world.disposableMats) mat.dispose();
      world.disposableMats.length = 0;
      for (const tex of world.disposableTexs) tex.dispose();
      world.disposableTexs.length = 0;

      if (world.group) {
        scene.remove(world.group);
        world.group = null;
      }

      controls.maxPolarAngle = Math.PI * 0.48;
      resetAtmosphere();
      world.uiRef?.setStats({ carriedLabel: 'Carried:', coresLabel: 'Deposited:' });
    },
  };
}
