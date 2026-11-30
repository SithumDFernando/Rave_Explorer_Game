import { DEFAULT_AIM_PITCH } from './tuning.js';

export let heldObject = null;
export let isSlingshotAiming = false;
export let throwPower      = 0.55;
export let aimYawOffset    = 0;
export let aimPitchAngle   = DEFAULT_AIM_PITCH;

// Update live ES-module bindings used by the public player API.
export function setEquipmentState(changes) {
  ({
    heldObject = heldObject,
    isSlingshotAiming = isSlingshotAiming,
    throwPower = throwPower,
    aimYawOffset = aimYawOffset,
    aimPitchAngle = aimPitchAngle,
  } = changes);
}
