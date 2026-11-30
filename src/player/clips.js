import * as THREE from 'three';

export const ONE_SHOT_CLIPS = ['Wave', 'Victory', 'Jump_Start', 'Jump_Land', 'Dash', 'Frontflip', 'Spin_Kick', 'Ground_Slam_Impact'];
export const UPPER_BODY_BONES = new Set([
  'Spine', 'Chest', 'Neck', 'Head', 'EarFlapL', 'EarFlapR',
  'ClavicleL', 'UpperArmL', 'ForearmL', 'HandL',
  'Thumb1L', 'Thumb2L', 'Thumb3L', 'Index1L', 'Index2L', 'Index3L',
  'Middle1L', 'Middle2L', 'Middle3L', 'Ring1L', 'Ring2L', 'Ring3L',
  'Pinky1L', 'Pinky2L', 'Pinky3L',
  'ClavicleR', 'UpperArmR', 'ForearmR', 'HandR',
  'Thumb1R', 'Thumb2R', 'Thumb3R', 'Index1R', 'Index2R', 'Index3R',
  'Middle1R', 'Middle2R', 'Middle3R', 'Ring1R', 'Ring2R', 'Ring3R',
  'Pinky1R', 'Pinky2R', 'Pinky3R',
]);

export const UPPER_MASK_CLIPS = ['Punch_1', 'Punch_2', 'Punch_3', 'Guard'];

export function filterUpperBodyClip(clip) {
  const filteredTracks = clip.tracks.filter((track) => {
    const dotIdx = track.name.lastIndexOf('.');
    const rawNode = dotIdx > 0 ? track.name.slice(0, dotIdx) : track.name;
    const cleanNode = rawNode.replace(/\./g, '');
    return UPPER_BODY_BONES.has(cleanNode);
  });
  return new THREE.AnimationClip(clip.name + '_Upper', clip.duration, filteredTracks);
}
