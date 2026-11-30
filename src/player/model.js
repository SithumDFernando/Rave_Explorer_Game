import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { initializeRig, mixer, actions, upperMixer, upperActions } from './rig.js';
import { setAnimationState, activeAction } from './animationState.js';
import { isGrounded, isDashing, setMotionState } from './motionState.js';
import { fadeTo, startUpperAction, stopUpperAction } from './animation.js';
import { isGroundSlamming, setCombatState, comboBuffered, comboStep, isGuarding } from './combatState.js';
import { triggerPunch } from './combat.js';

export function loadRave(callbacks = {}) {
  const opts = typeof callbacks === 'function' ? { onLoaded: callbacks } : (callbacks || {});
  const { onLoaded, onProgress, onError } = opts;
  const loader = new GLTFLoader();
  loader.load(
    './assets/models/Rave_Rigged.glb?v=10',
    (gltf) => {
      initializeRig(gltf);
      mixer.addEventListener('finished', (e) => {
        if (e.action === actions['Wave']) {
          setAnimationState({ isWaving: false });
          if (isGrounded && !isDashing) fadeTo('Idle', 0.25);
        } else if (e.action === actions['Victory']) {
          setAnimationState({ isCelebrating: false });
          if (isGrounded && !isDashing) fadeTo('Idle', 0.25);
        } else if (e.action === actions['Jump_Start']) {
          if (!isGrounded && !isDashing && !isGroundSlamming) fadeTo('Jump_Air', 0.12, 1.0);
        } else if (e.action === actions['Frontflip']) {
          if (!isGrounded && !isDashing && !isGroundSlamming) fadeTo('Jump_Air', 0.14, 1.0);
        } else if (e.action === actions['Jump_Land']) {
          setAnimationState({ isLanding: false });
        } else if (e.action === actions['Dash']) {
          setMotionState({ isDashing: false });
        } else if (e.action === actions['Spin_Kick']) {
          setCombatState({ isSpinKicking: false });
          if (isGrounded && !isDashing) fadeTo('Idle', 0.18);
        } else if (e.action === actions['Ground_Slam_Impact']) {
          setCombatState({ isSlamImpacting: false });
          if (isGrounded && !isDashing) fadeTo('Idle', 0.2);
        }
      });

      upperMixer.addEventListener('finished', (e) => {
        if (
          e.action === upperActions['Punch_1'] ||
          e.action === upperActions['Punch_2'] ||
          e.action === upperActions['Punch_3']
        ) {
          setCombatState({ isPunching: false });
          if (comboBuffered && comboStep < 3) {
            setCombatState({ comboBuffered: false });
            triggerPunch();
          } else if (isGuarding) {
            startUpperAction('Guard', 1.0);
          } else {
            stopUpperAction();
          }
        }
      });

      if (actions['Idle']) {
        setAnimationState({ activeAction: actions['Idle'] });
        activeAction.play();
        setAnimationState({ animStateLabel: 'Idle' });
      }

      if (onLoaded) onLoaded();
    },
    (xhr) => {
      if (onProgress) onProgress(xhr);
    },
    (err) => {
      if (onError) onError(err);
      console.error(err);
    }
  );
}
