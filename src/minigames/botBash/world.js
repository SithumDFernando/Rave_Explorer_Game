// world.js — Bot Bash mini-game lifecycle, target state machine, and combat hit scoring

import * as THREE from 'three';
import { boxColliders } from '../../worlds/worldState.js';
import { setCombatObserver } from '../../player.js';
import { controls, scene, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { disposeObjectTree } from '../resources.js';
import { buildBotBashArena } from './arena.js';
import {
  ROUND_DURATION,
  WIN_SCORE_THRESHOLD,
  SPAWN_PATTERN,
  BOT_BASH_ACCENT,
  WARN_AMBER,
  STANDARD_CYAN,
  HEAVY_GOLD,
} from './config.js';

function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const remaining = Math.max(0, ROUND_DURATION - world.elapsedRound);
  const accuracy = world.spawnedTotal > 0 ? Math.round((world.hits / world.spawnedTotal) * 100) : 100;
  const sig = `${remaining.toFixed(1)}|${world.score}|${world.hits}|${world.finished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = `Bash active bots [F / V / Air Slam]! Goal: ${WIN_SCORE_THRESHOLD}+ pts`;
  if (world.finished) {
    objective = `Score: ${world.score} pts • Hits: ${world.hits} • Accuracy: ${accuracy}%`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Time:',
    carried: `${remaining.toFixed(1)}s`,
    coresLabel: 'Score:',
    cores: `${world.score}`,
    objective,
  });
}

function setTargetState(target, nextState, duration = 0) {
  target.state = nextState;
  target.timer = duration;

  if (nextState === 'hidden') {
    target.botGroup.visible = false;
    target.botGroup.position.y = -1.1;
    target.botGroup.scale.set(1, 1, 1);
    target.ringMat.color.setHex(0x475569);
    target.hitThisCycle = false;
  } else if (nextState === 'warning') {
    target.botGroup.visible = true;
    target.botGroup.position.y = -0.78;
    target.botGroup.scale.set(1, 1, 1);
    target.hitThisCycle = false;
    const color = target.isHeavy ? HEAVY_GOLD : WARN_AMBER;
    target.botMat.color.setHex(color);
    target.botMat.emissive.setHex(color);
    target.botMat.emissiveIntensity = 0.4;
    target.ringMat.color.setHex(color);
  } else if (nextState === 'active') {
    target.botGroup.visible = true;
    target.botGroup.position.y = 0.0;
    target.botGroup.scale.set(1, 1, 1);
    const color = target.isHeavy ? HEAVY_GOLD : STANDARD_CYAN;
    target.botMat.color.setHex(color);
    target.botMat.emissive.setHex(color);
    target.botMat.emissiveIntensity = 0.55;
    target.ringMat.color.setHex(color);
  } else if (nextState === 'hit') {
    target.botMat.color.setHex(0x22c55e);
    target.botMat.emissive.setHex(0x22c55e);
    target.botMat.emissiveIntensity = 0.9;
    target.ringMat.color.setHex(0x22c55e);
  } else if (nextState === 'retract') {
    target.ringMat.color.setHex(0x475569);
  }
}

function activateNextTarget(world, isHeavy = false) {
  const hidden = world.targets.filter((t) => t.state === 'hidden');
  if (hidden.length === 0) return;

  let pick = null;
  for (let attempt = 0; attempt < SPAWN_PATTERN.length; attempt++) {
    const idx = SPAWN_PATTERN[(world.patternCursor + attempt) % SPAWN_PATTERN.length];
    const candidate = world.targets[idx];
    if (candidate && candidate.state === 'hidden') {
      pick = candidate;
      world.patternCursor = (world.patternCursor + attempt + 1) % SPAWN_PATTERN.length;
      break;
    }
  }
  if (!pick) pick = hidden[0];

  pick.isHeavy = isHeavy;
  pick.hp = isHeavy ? 2 : 1;
  world.spawnedTotal += 1;

  const progress = Math.min(1, world.elapsedRound / ROUND_DURATION);
  const warnDuration = 0.65 - progress * 0.2;
  pick.activeDuration = 2.6 - progress * 0.75;
  setTargetState(pick, 'warning', warnDuration);
}

function onCombatEvent(world, event) {
  if (!world.mounted || world.disposed || world.finished) return;
  world.activeAttacks.push({
    kind: event.kind,
    range: event.range || 1.75,
    damage: event.damage || 1,
    radial: Boolean(event.radial),
    remaining: event.windowDuration ?? 0.14,
    hitIndices: new Set(),
  });
}

function evaluateAttacks(world, raveObj) {
  if (!raveObj || world.activeAttacks.length === 0) return;

  const forwardX = Math.sin(raveObj.rotation.y);
  const forwardZ = Math.cos(raveObj.rotation.y);

  for (const atk of world.activeAttacks) {
    const maxDist = atk.range + (atk.radial ? 0.85 : 0.75);
    const maxDistSq = maxDist * maxDist;

    for (const target of world.targets) {
      if (target.state !== 'active' || target.hitThisCycle) continue;
      if (atk.hitIndices.has(target.index)) continue;

      const dx = target.x - raveObj.position.x;
      const dz = target.z - raveObj.position.z;
      const distSq = dx * dx + dz * dz;
      if (distSq > maxDistSq) continue;

      if (!atk.radial && distSq > 0.04) {
        const inv = 1 / Math.sqrt(distSq);
        const dot = dx * inv * forwardX + dz * inv * forwardZ;
        if (dot < -0.15) continue;
      }

      atk.hitIndices.add(target.index);

      if (target.isHeavy && atk.kind !== 'slam' && target.hp > 1) {
        target.hp -= 1;
        target.botGroup.scale.setScalar(1.12);
        playChime('armorHit');
        spawnBurst(new THREE.Vector3(target.x, 1.0, target.z), HEAVY_GOLD, 10, 3.0);
        world.uiRef?.showToast?.('Heavy Bot cracked! Hit again or Ground Slam!', 1.2);
        continue;
      }

      // Target bashed! Strictly once per activation
      target.hitThisCycle = true;
      world.hits += 1;
      const basePts = target.isHeavy ? (atk.kind === 'slam' ? 250 : 200) : 100;
      const styleBonus = !target.isHeavy && (atk.kind === 'slam' || atk.kind === 'spinKick') ? 50 : 0;
      const pts = basePts + styleBonus;
      world.score += pts;

      setTargetState(target, 'hit', 0.22);
      playChime(atk.kind === 'slam' ? 'slam' : 'hit');
      spawnBurst(new THREE.Vector3(target.x, 1.0, target.z), target.isHeavy ? HEAVY_GOLD : STANDARD_CYAN, 18, 4.0);
      if (atk.kind === 'slam') {
        spawnShockwave(new THREE.Vector3(target.x, 0.08, target.z), HEAVY_GOLD, 2.2);
      }
      world.uiRef?.showToast?.(`+${pts} pts!`, 1.0);
      updateHud(world, true);
    }
  }
}

export function createBotBashWorld(context) {
  const world = {
    context,
    group: null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    uiRef: null,
    activeColliders: [],
    targets: [],
    activeAttacks: [],
    patternCursor: 0,
    spawnTimer: 0.4,
    elapsedRound: 0,
    score: 0,
    hits: 0,
    misses: 0,
    spawnedTotal: 0,
    finished: false,
    lastHudSignature: '',
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
  };

  return {
    id: 'bot-bash',
    name: 'Bot Bash',
    subtitle: 'Whack-a-Bot Arena',
    baseFloorY: 0,
    spawnPosition: new THREE.Vector3(0, 0, 5.2),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Retry Round',

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      world.disposed = false;
      world.mountEpoch += 1;

      setAtmosphere({
        background: 0x160d24,
        fogColor: 0x160d24,
        fogNear: 24,
        fogFar: 75,
        lightPos: [8, 22, 10],
        lightTarget: [0, 0, 0],
        shadowExtent: 12,
        shadowFar: 50,
        hemiSky: 0xfda4af,
        hemiGround: 0x1e1b4b,
        hemiIntensity: 1.15,
      });
      controls.maxPolarAngle = Math.PI * 0.52;

      world.group = new THREE.Group();
      scene.add(world.group);

      buildBotBashArena(world);
      setCombatObserver((evt) => onCombatEvent(world, evt));
      updateHud(world, true);
    },

    start() {
      world.activeAttacks.length = 0;
      world.patternCursor = 0;
      world.spawnTimer = 0.35;
      world.elapsedRound = 0;
      world.score = 0;
      world.hits = 0;
      world.misses = 0;
      world.spawnedTotal = 0;
      world.finished = false;
      world.lastHudSignature = '';

      for (const target of world.targets) {
        setTargetState(target, 'hidden', 0);
      }

      updateHud(world, true);
      world.uiRef?.showToast?.('Bash pop-up bots with [F] Punch, [V] Spin Kick, or Air Slam!', 2.8);
    },

    reset(ui) {
      world.uiRef = ui || world.uiRef;
      this.start();
    },

    update(dt, elapsed, raveObj, ui, onVictory) {
      if (!world.mounted || world.disposed) return;
      world.uiRef = ui || world.uiRef;

      if (world.finished) {
        updateHud(world);
        return;
      }

      world.elapsedRound += dt;

      // Update active combat attack windows
      for (let i = world.activeAttacks.length - 1; i >= 0; i--) {
        world.activeAttacks[i].remaining -= dt;
        if (world.activeAttacks[i].remaining <= 0) {
          world.activeAttacks.splice(i, 1);
        }
      }
      evaluateAttacks(world, raveObj);

      // Spawn scheduler
      const progress = Math.min(1, world.elapsedRound / ROUND_DURATION);
      const spawnInterval = 1.55 - progress * 0.55;
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) {
        const activeCount = world.targets.filter((t) => t.state !== 'hidden').length;
        const maxSimultaneous = progress > 0.45 ? 3 : 2;
        if (activeCount < maxSimultaneous) {
          const isHeavy = world.spawnedTotal > 0 && world.spawnedTotal % 5 === 0;
          activateNextTarget(world, isHeavy);
        }
        world.spawnTimer = spawnInterval;
      }

      // Update target state machine
      for (const target of world.targets) {
        if (target.state === 'warning') {
          target.timer -= dt;
          target.ringMat.opacity = 0.5 + Math.sin(elapsed * 24) * 0.4;
          if (target.timer <= 0) {
            target.ringMat.opacity = 0.85;
            setTargetState(target, 'active', target.activeDuration || 2.2);
            spawnBurst(new THREE.Vector3(target.x, 0.2, target.z), target.isHeavy ? HEAVY_GOLD : STANDARD_CYAN, 8, 2.2);
          }
        } else if (target.state === 'active') {
          target.timer -= dt;
          target.botGroup.position.y = Math.sin(elapsed * 6 + target.index) * 0.04;
          if (target.timer <= 0) {
            world.misses += 1;
            setTargetState(target, 'retract', 0.2);
          }
        } else if (target.state === 'hit' || target.state === 'retract') {
          target.timer -= dt;
          target.botGroup.position.y = THREE.MathUtils.lerp(target.botGroup.position.y, -1.1, Math.min(1, dt * 14));
          if (target.timer <= 0) {
            setTargetState(target, 'hidden', 0);
          }
        }
      }

      // Round end check
      if (world.elapsedRound >= ROUND_DURATION) {
        world.finished = true;
        world.elapsedRound = ROUND_DURATION;
        for (const target of world.targets) {
          setTargetState(target, 'hidden', 0);
        }

        const accuracy = world.spawnedTotal > 0 ? Math.round((world.hits / world.spawnedTotal) * 100) : 100;
        const won = world.score >= WIN_SCORE_THRESHOLD;
        const summary = `Hits: ${world.hits} • Missed: ${world.misses} • Accuracy: ${accuracy}%`;

        if (won) {
          if (raveObj) {
            spawnShockwave(new THREE.Vector3(raveObj.position.x, 0.08, raveObj.position.z), BOT_BASH_ACCENT, 3.2);
            spawnBurst(new THREE.Vector3(raveObj.position.x, 1.0, raveObj.position.z), BOT_BASH_ACCENT, 28, 4.6);
          }
          onVictory?.();
        } else {
          playChime('denied');
        }

        updateHud(world, true);
        world.context?.finish({
          outcome: won ? 'win' : 'lose',
          elapsedSeconds: ROUND_DURATION,
          score: world.score,
          summary,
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

      setCombatObserver(null);
      world.activeAttacks.length = 0;

      for (const c of world.activeColliders) {
        const idx = boxColliders.indexOf(c);
        if (idx !== -1) boxColliders.splice(idx, 1);
      }
      world.activeColliders.length = 0;
      world.targets.length = 0;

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
