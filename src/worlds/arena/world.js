import * as THREE from 'three';
import {
  beaconBeamMat,
  beaconOrbMat,
  beaconRingMat,
  buildGeometry,
  unmountGeometry,
  floatingPads,
  worldGroup,
  ARENA_RADIUS,
  beaconOrb,
} from './geometry.js';
import { scene } from '../../scene.js';
import { initPhysicsCrates, initThrowableCubes } from './props.js';
import { playChime } from '../../audio.js';
import { spawnBurst } from '../../effects.js';
import { jumpsUsed, isDashing, setThrowObserver, setCombatObserver } from '../../player.js';

const CORE_POSITIONS = [
  [3.2, 1.65, -2.5],   // Top of Deck A1
  [0.6, 2.48, -5.0],   // Floating Pad A2
  [-2.8, 3.30, -5.2],  // High Tower A3
  [-5.8, 2.30, -1.6],  // Elevated Platform B2
  [3.2, 2.38, 5.2],    // Floating Pad C2
];

const cores = [];
const coreGeo = new THREE.OctahedronGeometry(0.24, 0);
const coreMat = new THREE.MeshStandardMaterial({
  color: 0xffc400,
  emissive: 0xff9800,
  emissiveIntensity: 1.3,
  roughness: 0.25,
  metalness: 0.6,
});

export function createArenaWorld() {
  let carriedCount = 0;
  let depositedCount = 0;
  let victoryTriggered = false;
  let tutorialCompleteAnnounced = false;
  let uiRef = null;

  const tutorialState = {
    doubleJump: false,
    dash: false,
    throwProp: false,
    combat: false,
    deposit: false,
  };

  function syncTutorialChecklist(ui) {
    const targetUi = ui || uiRef;
    if (!targetUi?.setTutorialChecklist) return;
    const steps = [
      { id: 'doubleJump', label: 'Double Jump (Space × 2)', done: tutorialState.doubleJump },
      { id: 'dash', label: 'Dash Boost (Q)', done: tutorialState.dash },
      { id: 'throwProp', label: 'Grab & Throw Cube (G / R-Click)', done: tutorialState.throwProp },
      { id: 'combat', label: 'Combat Move (F / V / C)', done: tutorialState.combat },
      { id: 'deposit', label: 'Deposit Core at Beacon', done: tutorialState.deposit },
    ];
    targetUi.setTutorialChecklist(steps);
    if (!tutorialCompleteAnnounced && steps.every((s) => s.done)) {
      tutorialCompleteAnnounced = true;
      playChime('victory');
      targetUi.showToast('Training Complete! Open Menu to enter the Central Hub.', 4.5);
    }
  }

  function markTutorialStep(key, ui) {
    if (tutorialState[key]) return;
    tutorialState[key] = true;
    playChime('pickup');
    syncTutorialChecklist(ui);
  }

  function updateHudState(ui) {
    const victory = depositedCount === CORE_POSITIONS.length;
    let objective = 'Complete the Training Checklist & deposit Energy Cores';
    if (victory) {
      objective = 'Training Complete! Open Menu to explore other worlds.';
    } else if (carriedCount > 0) {
      objective = `Deposit Energy Core at the Central Beacon (${carriedCount} carried)`;
    }
    ui.setStats({
      carried: carriedCount,
      cores: `${depositedCount} / ${CORE_POSITIONS.length}`,
      objective,
      victory,
    });

    const progress = depositedCount / CORE_POSITIONS.length;
    if (beaconBeamMat && beaconOrbMat) {
      beaconBeamMat.opacity = 0.16 + progress * 0.38;
      beaconOrbMat.emissiveIntensity = 1.4 + progress * 1.8;
      if (depositedCount === CORE_POSITIONS.length) {
        beaconRingMat.color.setHex(0xffc400);
        beaconRingMat.emissive.setHex(0xff9800);
        beaconBeamMat.color.setHex(0xffc400);
        beaconOrbMat.color.setHex(0xffd54f);
        beaconOrbMat.emissive.setHex(0xff9800);
      } else {
        beaconRingMat.color.setHex(0x22d3ee);
        beaconRingMat.emissive.setHex(0x06b6d4);
        beaconBeamMat.color.setHex(0x22d3ee);
        beaconOrbMat.color.setHex(0x67e8f9);
        beaconOrbMat.emissive.setHex(0x22d3ee);
      }
    }
  }

  return {
    id: 'arena',
    name: 'Practice Arena',
    spawnPosition: new THREE.Vector3(0, 0, 3.0),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Reset Practice',

    mount(ui) {
      uiRef = ui;
      scene.background = new THREE.Color(0x141a24);
      scene.fog = new THREE.Fog(0x141a24, 16, 42);
      buildGeometry();
      setThrowObserver(() => markTutorialStep('throwProp'));
      setCombatObserver(() => markTutorialStep('combat'));
      this.reset(ui);
    },

    unmount() {
      setThrowObserver(null);
      setCombatObserver(null);
      uiRef?.hideTutorialChecklist?.();
      uiRef = null;
      unmountGeometry();
      cores.length = 0;
      floatingPads.length = 0;
    },

    reset(ui) {
      uiRef = ui || uiRef;
      for (const c of cores) {
        if (c.parent) c.parent.remove(c);
      }
      cores.length = 0;
      carriedCount = 0;
      depositedCount = 0;
      victoryTriggered = false;
      tutorialCompleteAnnounced = false;
      for (const key of Object.keys(tutorialState)) {
        tutorialState[key] = false;
      }

      for (const [x, y, z] of CORE_POSITIONS) {
        const mesh = new THREE.Mesh(coreGeo, coreMat);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.userData.baseY = y;
        mesh.userData.collected = false;
        worldGroup.add(mesh);
        cores.push(mesh);
      }

      initPhysicsCrates(worldGroup);
      initThrowableCubes(worldGroup);
      updateHudState(uiRef);
      syncTutorialChecklist(uiRef);
    },

    clampPosition(pos) {
      const dist = Math.hypot(pos.x, pos.z);
      if (dist > ARENA_RADIUS) {
        pos.x *= ARENA_RADIUS / dist;
        pos.z *= ARENA_RADIUS / dist;
      }
    },

    clampDynamicObject(obj) {
      const dist = Math.hypot(obj.position.x, obj.position.z);
      if (dist > ARENA_RADIUS - 0.5) {
        obj.position.x *= (ARENA_RADIUS - 0.5) / dist;
        obj.position.z *= (ARENA_RADIUS - 0.5) / dist;
        obj.userData.vel.x *= -0.4;
        obj.userData.vel.z *= -0.4;
      }
    },

    update(dt, elapsed, raveObj, ui, onVictory) {
      for (const pad of floatingPads) {
        pad.mesh.position.y = pad.baseY + Math.sin(elapsed * 2.0 + pad.phase) * 0.04;
      }
      if (beaconOrb) {
        beaconOrb.rotation.y += dt * 1.6;
        beaconOrb.position.y = 0.85 + Math.sin(elapsed * 2.6) * 0.08;
      }
      for (const c of cores) {
        if (!c.userData.collected) {
          c.rotation.y += dt * 1.8;
          c.position.y = c.userData.baseY + Math.sin(elapsed * 2.5 + c.position.x) * 0.08;
        }
      }

      if (!raveObj) return;

      if (jumpsUsed >= 2) markTutorialStep('doubleJump', ui);
      if (isDashing) markTutorialStep('dash', ui);

      for (const c of cores) {
        if (!c.userData.collected) {
          const dx = raveObj.position.x - c.position.x;
          const dy = (raveObj.position.y + 0.65) - c.position.y;
          const dz = raveObj.position.z - c.position.z;
          if (dx * dx + dy * dy + dz * dz < 0.95 * 0.95) {
            c.userData.collected = true;
            c.visible = false;
            carriedCount++;
            playChime('pickup');
            spawnBurst(c.position, 0xffc400, 18, 3.8);
            updateHudState(ui);
          }
        }
      }

      if (carriedCount > 0 && raveObj.position.y < 0.6) {
        const distBeacon = Math.hypot(raveObj.position.x, raveObj.position.z);
        if (distBeacon < 1.85) {
          depositedCount += carriedCount;
          carriedCount = 0;
          spawnBurst(new THREE.Vector3(0, 0.9, 0), 0x22d3ee, 22, 4.2);
          updateHudState(ui);
          markTutorialStep('deposit', ui);

          if (depositedCount === CORE_POSITIONS.length && !victoryTriggered) {
            victoryTriggered = true;
            onVictory();
          } else {
            playChime('deposit');
          }
        }
      }
    },
  };
}
