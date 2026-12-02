import { Quaternion } from 'three';
import { actions, bones } from './rig.js';
import { UPPER_BODY_BONES } from './clips.js';
import { isDashing, isDodging, isGrounded, isMantling } from './motionState.js';
import { isGroundSlamming, isGuarding, isPunching, isSlamImpacting, isSpinKicking } from './combatState.js';
import { heldObject } from './equipmentState.js';
import { isCelebrating, isWaving } from './animationState.js';

export const gesturePreviews = [
  { clip: 'ThumbsUpPreview', label: 'Thumbs-up', face: 'Happy', leftOnly: true },
  { clip: 'AngryPreview', label: 'Angry reaction', face: 'Angry' },
  { clip: 'FightPreview', label: 'Fight stance', face: 'Fight mode', loop: true },
];

export function createGesturePreview(onStop) {
  const clips = new Map();
  for (const preset of gesturePreviews) {
    const clip = actions[preset.clip]?.getClip();
    if (!clip?.duration) continue;
    const tracks = [];
    for (const track of clip.tracks) {
      if (!track.name.endsWith('.quaternion')) continue;
      const name = track.name.slice(0, -'.quaternion'.length).replaceAll('.', '');
      if (!bones[name] || !UPPER_BODY_BONES.has(name)) continue;
      if (preset.leftOnly && name !== 'Head' && !name.endsWith('L')) continue;
      tracks.push({ bone: bones[name], sample: track.createInterpolant(), base: new Quaternion() });
    }
    if (tracks.length) clips.set(preset.clip, { ...preset, duration: clip.duration, tracks });
  }

  const target = new Quaternion();
  let active = null;
  let elapsed = 0;
  let appliedTracks = null;

  function restorePose() {
    if (!appliedTracks) return;
    for (const { bone, base } of appliedTracks) bone.quaternion.copy(base);
    appliedTracks = null;
  }

  function stop() {
    restorePose();
    if (!active) return;
    active = null;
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
    },
    update(dt, { moving, blocked }) {
      if (!active) return;
      if (blocked || (moving && active.loop) || !isGrounded || isDashing ||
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
      const time = elapsed % active.duration;
      const fadeOut = active.loop ? 1 : (active.duration - elapsed) / .16;
      const weight = Math.min(1, elapsed / .14, fadeOut);
      appliedTracks = active.tracks;
      for (const { bone, sample, base } of appliedTracks) {
        base.copy(bone.quaternion);
        bone.quaternion.slerp(target.fromArray(sample.evaluate(time)), weight);
      }
    },
  };
}
