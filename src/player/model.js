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
  let modelUrl = './assets/models/Rave_Rebuilt_V1.glb?v=1';
  if (opts.model === 'original') {
    modelUrl = './assets/models/Rave_Rigged.glb?v=10';
  } else if (opts.model === 'rebuilt') {
    modelUrl = './assets/models/Rave_Rebuilt.glb?v=9';
    if (opts.textureTest) modelUrl = './assets/models/Rave_Rebuilt_TextureTest.glb?v=3';
    if (opts.shapeTest) modelUrl = './assets/models/Rave_Rebuilt_ShapeTest.glb?v=3';
  } else if (opts.model === 'low-poly' || opts.lowPoly) modelUrl = './assets/models/Rave_LowPoly.glb?v=2';
  loader.load(
    modelUrl,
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
            stopUpperAction({ fade: (!opts.model || opts.model === 'rebuilt') && e.action === upperActions['Punch_1'] });
          }
        }
      });

      if (actions['Idle']) {
        setAnimationState({ activeAction: actions['Idle'] });
        activeAction.play();
        setAnimationState({ animStateLabel: 'Idle' });
      }

      // The blink clip only targets the eyes, so it can loop alongside any body action.
      actions['Blink']?.play();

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
