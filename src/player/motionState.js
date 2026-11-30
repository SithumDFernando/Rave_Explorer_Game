import * as THREE from 'three';

export let isGrounded      = true;
export let isDashing       = false;
export let isDodging       = false;
export let dodgeTimer      = 0;
export let dodgeCooldown   = 0;
export const dodgeDir      = new THREE.Vector3(0, 0, 1);
export let isMantling      = false;
export let mantleTimer     = 0;
export const mantleStart   = new THREE.Vector3();
export const mantleEnd     = new THREE.Vector3();
export let jumpsUsed = 0;
export let velocityY = 0;
export let dashTimer   = 0;
export let dashCooldown = 0;
export const dashDir = new THREE.Vector3(0, 0, 1);
export const upVec   = new THREE.Vector3(0, 1, 0);
export const moveVec = new THREE.Vector3();

// Update live ES-module bindings used by the public player API.
export function setMotionState(changes) {
  ({
    isGrounded = isGrounded,
    isDashing = isDashing,
    isDodging = isDodging,
    dodgeTimer = dodgeTimer,
    dodgeCooldown = dodgeCooldown,
    isMantling = isMantling,
    mantleTimer = mantleTimer,
    jumpsUsed = jumpsUsed,
    velocityY = velocityY,
    dashTimer = dashTimer,
    dashCooldown = dashCooldown,
  } = changes);
}
