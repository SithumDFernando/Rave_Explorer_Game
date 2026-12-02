// world.js — Beat Circuit mini-game lifecycle, rhythm scheduler, pad timing & scoring

import * as THREE from 'three';
import { boxColliders, cameraColliders } from '../../worlds/worldState.js';
import { controls, scene, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { ensureAudio, playChime } from '../../audio.js';
import { spawnBurst, spawnShockwave } from '../../effects.js';
import { disposeObjectTree } from '../resources.js';
import { buildBeatArena } from './arena.js';
import {
  BEAT_INTERVAL,
  COUNTDOWN_BEATS,
  PERFECT_WINDOW,
  GOOD_WINDOW,
  WIN_SCORE_THRESHOLD,
  buildBeatChart,
} from './config.js';

function updateHud(world, force = false) {
  if (!world.uiRef) return;
  const total = world.cues.length;
  const completed = world.cues.filter((c) => c.resolved).length;
  const sig = `${world.score}|${world.combo}|${completed}|${world.countdownStep}|${world.finished}`;
  if (!force && sig === world.lastHudSignature) return;
  world.lastHudSignature = sig;

  let objective = `Step onto glowing pads on the beat! (${completed}/${total}) • Goal: ${WIN_SCORE_THRESHOLD}+ pts`;
  if (world.countdownStep > 0) {
    objective = `Get Ready! Beat ${world.countdownStep}...`;
  } else if (world.finished) {
    objective = `Score: ${world.score} pts • Max Combo: ${world.maxCombo}x • Perfects: ${world.perfects}/${total}`;
  }

  world.uiRef.setStats({
    carriedLabel: 'Combo:',
    carried: `${world.combo}x`,
    coresLabel: 'Score:',
    cores: `${world.score}`,
    objective,
  });
}

export function createBeatCircuitWorld(context) {
  const world = {
    context,
    group: null,
    mounted: false,
    disposed: false,
    mountEpoch: 0,
    uiRef: null,
    activeColliders: [],
    activeCameraColliders: [],
    pads: new Map(),
    beatPillars: [],
    cues: [],
    chartTime: 0,
    lastBeatIndex: -1,
    countdownStep: COUNTDOWN_BEATS,
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfects: 0,
    goods: 0,
    misses: 0,
    pillarPulse: 0,
    finished: false,
    lastHudSignature: '',
    disposableGeos: [],
    disposableMats: [],
    disposableTexs: [],
  };

  return {
    id: 'beat-circuit',
    name: 'Beat Circuit',
    subtitle: 'Rhythm Grid',
    baseFloorY: 0,
    spawnPosition: new THREE.Vector3(0, 0, 0),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Restart Chart',

    mount(ui) {
      world.uiRef = ui;
      world.mounted = true;
      world.disposed = false;
      world.mountEpoch += 1;

      setAtmosphere({
        background: 0x0d061f,
        fogColor: 0x0d061f,
        fogNear: 18,
        fogFar: 55,
        lightPos: [8, 20, 10],
        lightTarget: [0, 0, 0],
        shadowExtent: 12,
        shadowFar: 50,
        hemiSky: 0xd8b4fe,
        hemiGround: 0x150b2e,
        hemiIntensity: 1.15,
      });
      controls.maxPolarAngle = Math.PI * 0.48;

      world.group = new THREE.Group();
      scene.add(world.group);

      buildBeatArena(world);
      world.cues = buildBeatChart();
      updateHud(world, true);
    },

    start() {
      ensureAudio();
      world.cues = buildBeatChart();
      world.chartTime = 0;
      world.lastBeatIndex = -1;
      world.countdownStep = COUNTDOWN_BEATS;
      world.score = 0;
      world.combo = 0;
      world.maxCombo = 0;
      world.perfects = 0;
      world.goods = 0;
      world.misses = 0;
      world.pillarPulse = 0;
      world.finished = false;
      world.lastHudSignature = '';
      world.uiRef?.hideCountdown?.();

      for (const pad of world.pads.values()) {
        pad.flashTimer = 0;
        pad.padMat.emissiveIntensity = 0.18;
        pad.approachRing.visible = false;
      }

      updateHud(world, true);
      world.uiRef?.showToast?.('Step onto the glowing pad as the white ring closes!', 2.6);
    },

    reset(ui) {
      world.uiRef = ui || world.uiRef;
      this.start();
    },

    update(dt, _elapsed, raveObj, ui, onVictory) {
      if (!world.mounted || world.disposed) return;
      world.uiRef = ui || world.uiRef;

      // Decay pad & pillar flashes
      world.pillarPulse = Math.max(0, world.pillarPulse - dt * 3.5);
      for (const pMat of world.beatPillars) {
        pMat.emissiveIntensity = 0.25 + world.pillarPulse * 0.75;
      }
      for (const pad of world.pads.values()) {
        if (pad.flashTimer > 0) {
          pad.flashTimer = Math.max(0, pad.flashTimer - dt);
        }
      }

      if (world.finished) {
        updateHud(world);
        return;
      }

      world.chartTime += dt;

      // Beat metronome & countdown ticks
      const beatIndex = Math.floor(world.chartTime / BEAT_INTERVAL);
      if (beatIndex > world.lastBeatIndex) {
        world.lastBeatIndex = beatIndex;
        world.pillarPulse = 1.0;

        if (beatIndex < COUNTDOWN_BEATS) {
          world.countdownStep = COUNTDOWN_BEATS - beatIndex;
          playChime('ui');
          world.uiRef?.showCountdown?.(`${world.countdownStep}`, 'Step onto glowing pads on the beat!');
        } else if (beatIndex === COUNTDOWN_BEATS) {
          world.countdownStep = 0;
          playChime('pickup');
          world.uiRef?.showCountdown?.('GO!', 'Follow the closing rings!', true);
        } else {
          world.countdownStep = 0;
          if (beatIndex === COUNTDOWN_BEATS + 1) {
            world.uiRef?.hideCountdown?.();
          }
          playChime(beatIndex % 2 === 0 ? 'jump' : 'ui');
        }
      }

      // Reset all pad visuals before updating active cue
      for (const pad of world.pads.values()) {
        pad.approachRing.visible = false;
        if (pad.flashTimer <= 0) {
          pad.padMat.emissiveIntensity = 0.18;
        }
      }

      // Find next unresolved cue
      const activeCue = world.cues.find((c) => !c.resolved);
      if (activeCue) {
        const targetPad = world.pads.get(activeCue.padId);
        const dtToBeat = activeCue.targetTime - world.chartTime;
        const previewWindow = BEAT_INTERVAL * 2;

        if (targetPad && dtToBeat <= previewWindow && dtToBeat >= -GOOD_WINDOW) {
          targetPad.padMat.emissiveIntensity = 0.72;
          targetPad.approachRing.visible = true;
          const norm = THREE.MathUtils.clamp(dtToBeat / previewWindow, 0, 1);
          const ringScale = 1.0 + norm * 1.2;
          targetPad.approachRing.scale.set(ringScale, ringScale, 1);
          targetPad.approachMat.opacity = 0.35 + (1 - norm) * 0.6;
        }

        // Check player step-entry within timing window
        if (raveObj && targetPad && Math.abs(dtToBeat) <= GOOD_WINDOW) {
          const dx = raveObj.position.x - targetPad.x;
          const dz = raveObj.position.z - targetPad.z;
          if (dx * dx + dz * dz <= 1.25 * 1.25 && Math.abs(raveObj.position.y) < 1.2) {
            activeCue.resolved = true;
            const isPerfect = Math.abs(dtToBeat) <= PERFECT_WINDOW;
            const pts = isPerfect ? 100 : 50;
            activeCue.rating = isPerfect ? 'perfect' : 'good';

            world.score += pts;
            world.combo += 1;
            world.maxCombo = Math.max(world.maxCombo, world.combo);
            if (isPerfect) world.perfects += 1;
            else world.goods += 1;

            targetPad.flashTimer = 0.25;
            targetPad.padMat.emissiveIntensity = 1.0;
            targetPad.approachRing.visible = false;

            playChime(isPerfect ? 'pickup' : 'deposit');
            spawnBurst(
              new THREE.Vector3(targetPad.x, 0.3, targetPad.z),
              targetPad.color,
              isPerfect ? 22 : 12,
              isPerfect ? 4.2 : 2.8
            );
            if (isPerfect) {
              spawnShockwave(new THREE.Vector3(targetPad.x, 0.08, targetPad.z), targetPad.color, 2.2);
            }
            world.uiRef?.showToast?.(
              isPerfect ? `PERFECT! +100 (${world.combo}x)` : `GOOD! +50 (${world.combo}x)`,
              0.9
            );
          }
        }

        // Check miss if past GOOD_WINDOW
        if (!activeCue.resolved && world.chartTime > activeCue.targetTime + GOOD_WINDOW) {
          activeCue.resolved = true;
          activeCue.rating = 'miss';
          world.combo = 0;
          world.misses += 1;
          if (targetPad) targetPad.approachRing.visible = false;
          playChime('denied');
          world.uiRef?.showToast?.('MISS!', 0.8);
        }
      }

      // Check chart completion
      if (world.cues.every((c) => c.resolved)) {
        world.finished = true;
        const total = world.cues.length;
        const accuracy = Math.round(((world.perfects + world.goods * 0.6) / total) * 100);
        const passed = world.score >= WIN_SCORE_THRESHOLD;

        if (passed) {
          spawnShockwave(new THREE.Vector3(0, 0.1, 0), 0x22c55e, 4.0);
          onVictory?.();
        } else {
          playChime('denied');
        }
        updateHud(world, true);
        world.context?.finish({
          outcome: passed ? 'win' : 'lose',
          score: world.score,
          summary: `${world.score} pts • Accuracy ${accuracy}% • Max Combo ${world.maxCombo}x`,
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

      world.pads.clear();
      world.beatPillars.length = 0;
      world.cues.length = 0;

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
      world.uiRef?.hideCountdown?.();
      world.uiRef?.setStats({ carriedLabel: 'Carried:', coresLabel: 'Deposited:' });
    },
  };
}
