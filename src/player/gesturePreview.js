import { Quaternion, Vector3 } from 'three';
import { actions, bones } from './rig.js';
import { UPPER_BODY_BONES } from './clips.js';
import { isDashing, isDodging, isGrounded, isMantling } from './motionState.js';
import { isGroundSlamming, isGuarding, isPunching, isSlamImpacting, isSpinKicking } from './combatState.js';
import { heldObject } from './equipmentState.js';
import { isCelebrating, isWaving } from './animationState.js';

export const gesturePreviews = [
  { clip: 'ThumbsUpPreview', label: 'Thumbs-up', face: 'Happy', leftOnly: true },
  { clip: 'DoubleThumbsPreview', label: 'Double thumbs-up', face: 'Happy' },
  { clip: 'PointPreview', label: 'Pointing', face: 'Determined', leftOnly: true },
  { clip: 'BeckonPreview', label: 'Beckon', face: 'Happy', leftOnly: true },
  { clip: 'ThankYouPreview', label: 'Thank you bow', face: 'Happy', fullBody: true },
  { clip: 'EmbarrassedPreview', label: 'Embarrassed', face: 'Embarrassed', leftOnly: true },
  { clip: 'DabPreview', label: 'Dab', face: 'Playful' },
  { clip: 'TalkingPreview', label: 'Talking', face: 'Talking', loop: true },
  { clip: 'SingingPreview', label: 'Singing', face: 'Singing', loop: true },
  { clip: 'SurprisedPreview', label: 'Surprised', face: 'Surprised' },
  { clip: 'InspectPreview', label: 'Inspect / Thinking', face: 'Puzzled', leftOnly: true },
  { clip: 'SuspiciousPreview', label: 'Suspicious', face: 'Suspicious', fullBody: true },
  { clip: 'ReadLabelPreview', label: 'Read tiny label', face: 'Determined', fullBody: true },
  { clip: 'IdeaPreview', label: 'Aha! Idea', face: 'Happy', fullBody: true },
  { clip: 'CollectiblePreview', label: 'Rare collectible', face: 'Starstruck' },
  { clip: 'ScaredPreview', label: 'Startled / Scared', face: 'Scared', fullBody: true },
  { clip: 'NearMissPreview', label: 'Near miss relief', face: 'Worried', faceSwitch: { at: 0.56, face: 'Neutral' } },
  { clip: 'AngryPreview', label: 'Angry reaction', face: 'Angry' },
  { clip: 'SadPreview', label: 'Disappointed', face: 'Sad' },
  { clip: 'SlowClapPreview', label: 'Slow clap', face: 'Unimpressed' },
  { clip: 'BoredPreview', label: 'Bored / Waiting', face: 'Bored', fullBody: true, loop: true },
  { clip: 'ExhaustedPreview', label: 'Exhausted pant', face: 'Exhausted', fullBody: true, loop: true },
  { clip: 'SleepyPreview', label: 'Drift off / Wake', face: 'Sleepy', faceSwitch: { at: 0.72, face: 'Surprised' } },
  { clip: 'FightPreview', label: 'Fight stance', face: 'Fight mode', loop: true },
  { clip: 'GuardWalkPreview', label: 'Walk in guard', face: 'Fight mode', fullBody: true, loop: true },
  { clip: 'Punch2Preview', label: 'Combo cross (2nd)', face: 'Determined', fullBody: true },
  { clip: 'Punch3Preview', label: 'Uppercut finisher (3rd)', face: 'Angry', fullBody: true },
  { clip: 'SwingMissPreview', label: 'Swing and miss', face: 'Surprised', fullBody: true },
  { clip: 'BlockImpactPreview', label: 'Block impact', face: 'Fight mode', fullBody: true },
  { clip: 'SideSlipPreview', label: 'Side slip dodge', face: 'Fight mode', fullBody: true },
  { clip: 'SideHitPreview', label: 'Take side hit', face: 'Shocked', fullBody: true },
  { clip: 'HardLandPreview', label: 'Hard landing', face: 'Determined', fullBody: true },
  { clip: 'KnockdownRecoverPreview', label: 'Knockdown recovery', face: 'Exhausted', fullBody: true },
  { clip: 'StandDownPreview', label: 'Stand down', face: 'Fight mode', faceSwitch: { at: 0.55, face: 'Neutral' } },
  { clip: 'SmallFistPumpPreview', label: 'Small fist pump', face: 'Happy', fullBody: true },
  { clip: 'HighFivePreview', label: 'High-five', face: 'Victory', fullBody: true },
  { clip: 'LoseRetryPreview', label: 'Lose and retry', face: 'Sad', fullBody: true, faceSwitch: { at: 0.52, face: 'Determined' } },
  { clip: 'FrontKickPreview', label: 'Front push kick', face: 'Determined', fullBody: true },
  { clip: 'RoundhouseKickPreview', label: 'Roundhouse kick', face: 'Angry', fullBody: true },
  { clip: 'SideKickPreview', label: 'Side kick', face: 'Determined', fullBody: true },
  { clip: 'LowSweepPreview', label: 'Low sweep kick', face: 'Fight mode', fullBody: true },
  { clip: 'FlyingKickPreview', label: 'Jump / flying kick', face: 'Angry', fullBody: true },
  { clip: 'FighterBouncePreview', label: 'Fighter bounce stance', face: 'Fight mode', fullBody: true, loop: true },
  { clip: 'BringItOnPreview', label: 'Bring it on taunt', face: 'Playful', fullBody: true },
  { clip: 'ParryPreview', label: 'Parry / deflect', face: 'Fight mode', fullBody: true },
  { clip: 'BackstepEvadePreview', label: 'Backstep evade', face: 'Surprised', fullBody: true, faceSwitch: { at: 0.52, face: 'Fight mode' } },
  { clip: 'GuardBreakPreview', label: 'Guard break / stagger', face: 'Shocked', fullBody: true },
  { clip: 'SpinBackfistPreview', label: 'Spinning backfist', face: 'Angry', fullBody: true },
  { clip: 'BattleCryPreview', label: 'Power-up / battle cry', face: 'Determined', fullBody: true },
  { clip: 'GloveTapPreview', label: 'Combat glove tap', face: 'Victory', fullBody: true },
];

export function createGesturePreview(onStop, onFaceChange) {
  const clips = new Map();
  for (const preset of gesturePreviews) {
    const clip = actions[preset.clip]?.getClip();
    if (!clip?.duration) continue;
    const tracks = [];
    for (const track of clip.tracks) {
      const isPosition = track.name.endsWith('.position');
      const isQuaternion = track.name.endsWith('.quaternion');
      if (!isPosition && !isQuaternion) continue;
      const suffix = isPosition ? '.position' : '.quaternion';
      const name = track.name.slice(0, -suffix.length).replaceAll('.', '');
      if (!bones[name]) continue;
      if (!preset.fullBody && (!UPPER_BODY_BONES.has(name) || isPosition)) continue;
      if (isPosition && name !== 'Root' && name !== 'Pelvis') continue;
      if (preset.leftOnly && name !== 'Head' && (!name.endsWith('L') || name === 'EarFlapL')) continue;
      tracks.push({
        bone: bones[name],
        isPosition,
        sample: track.createInterpolant(),
        base: isPosition ? new Vector3() : new Quaternion(),
      });
    }
    if (tracks.length) clips.set(preset.clip, { ...preset, duration: clip.duration, tracks });
  }

  const targetQuat = new Quaternion();
  const targetVec = new Vector3();
  let active = null;
  let elapsed = 0;
  let faceSwitched = false;
  let appliedTracks = null;

  function restorePose() {
    if (!appliedTracks) return;
    for (const { bone, isPosition, base } of appliedTracks) {
      if (isPosition) bone.position.copy(base);
      else bone.quaternion.copy(base);
    }
    appliedTracks = null;
  }

  function stop() {
    restorePose();
    if (!active) return;
    active = null;
    faceSwitched = false;
    onStop();
  }

  return {
    has: (name) => clips.has(name),
    restorePose,
    stop,
    play(name) {
      restorePose();
      active = clips.get(name) ?? null;
      elapsed = 0;
      faceSwitched = false;
    },
    update(dt, { moving, blocked }) {
      if (!active) return;
      if (blocked || (moving && (active.loop || active.fullBody)) || !isGrounded || isDashing ||
          isDodging || isMantling || isGroundSlamming ||
          isGuarding || isPunching || isSpinKicking || isSlamImpacting || heldObject ||
          isCelebrating || isWaving) {
        stop();
        return;
      }
      elapsed += dt;
      if (!active.loop && elapsed >= active.duration) {
        stop();
        return;
      }
      if (active.faceSwitch && !faceSwitched && elapsed >= active.duration * active.faceSwitch.at) {
        faceSwitched = true;
        onFaceChange?.(active.faceSwitch.face);
      }
      const time = elapsed % active.duration;
      const fadeOut = active.loop ? 1 : (active.duration - elapsed) / .16;
      const weight = Math.min(1, elapsed / .14, fadeOut);
      appliedTracks = active.tracks;
      for (const { bone, isPosition, sample, base } of appliedTracks) {
        if (isPosition) {
          base.copy(bone.position);
          bone.position.lerp(targetVec.fromArray(sample.evaluate(time)), weight);
        } else {
          base.copy(bone.quaternion);
          bone.quaternion.slerp(targetQuat.fromArray(sample.evaluate(time)), weight);
        }
      }
    },
  };
}
