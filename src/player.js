// Public player API. Named state exports stay live across actions and world switches.
export { GRAVITY, PLAYER_RADIUS, PLAYER_HEIGHT, MAX_STEP_HEIGHT } from './physics/constants.js';
export { getSupportHeight, resolveHorizontalCollisions, resolveDynamicObjectCollisions } from './physics/collisions.js';
export { updateDynamicObjects } from './physics/dynamicProps.js';

export {
  JUMP_VELOCITY,
  DOUBLE_JUMP_VELOCITY,
  MAX_JUMPS,
  DASH_SPEED,
  DASH_DURATION,
  DASH_COOLDOWN,
  DODGE_SPEED,
  DODGE_DURATION,
  DODGE_COOLDOWN,
  MANTLE_DURATION,
  SLAM_DIVE_SPEED,
  THROW_LIGHT_SPEED,
  THROW_LIGHT_MAX_SPEED,
  THROW_HEAVY_SPEED,
  THROW_HEAVY_MAX_SPEED,
  DEFAULT_AIM_PITCH,
  MIN_AIM_PITCH,
  MAX_AIM_PITCH,
} from './player/tuning.js';
export {
  rave,
  actions,
  energyShield,
  bones,
  handRSocket,
  chestSocket,
} from './player/rig.js';
export {
  activeName,
  fadeTo,
  startUpperAction,
  stopUpperAction,
  updateUpperBody,
  updateMixer,
  updateProceduralPose,
} from './player/animation.js';
export {
  heldObject,
  isSlingshotAiming,
  throwPower,
  aimYawOffset,
  aimPitchAngle,
} from './player/equipmentState.js';
export {
  setThrowObserver,
  clearHeldObject,
  detachHeldObject,
  releaseSlingshotThrow,
  triggerInteractOrThrow,
} from './player/carrying.js';
export {
  upperBlend,
  isWaving,
  isCelebrating,
  isLanding,
} from './player/animationState.js';
export {
  isGrounded,
  isDashing,
  isDodging,
  dodgeTimer,
  dodgeCooldown,
  dodgeDir,
  isMantling,
  mantleTimer,
  mantleStart,
  mantleEnd,
  jumpsUsed,
  velocityY,
  dashTimer,
  dashCooldown,
  dashDir,
  upVec,
  moveVec,
} from './player/motionState.js';
export {
  isPunching,
  isSpinKicking,
  isGroundSlamming,
  isSlamImpacting,
  isGuarding,
  comboStep,
  comboWindowTimer,
  comboBuffered,
} from './player/combatState.js';
export {
  cameraShakeTimer,
  cameraShakeIntensity,
  getRave,
  getAnimStateLabel,
  isHoldingObject,
  isAimingSlingshot,
  getThrowPower,
  isPlayerGrounded,
  getCameraShakeOffset,
  resetPlayer,
  updatePlayer,
} from './player/controller.js';
export {
  applyCombatImpulse,
  setCombatObserver,
  triggerPunch,
  triggerSpinKick,
  triggerGroundSlam,
  setGuard,
} from './player/combat.js';
export {
  triggerWave,
  triggerVictory,
} from './player/emotes.js';
export {
  tryMantle,
  triggerDodgeRoll,
  triggerJump,
  triggerDash,
  launchPlayer,
} from './player/locomotion.js';
export {
  startSlingshotAim,
  updateSlingshotDrag,
  adjustAimPitch,
  cancelSlingshotAim,
  computeThrowVelocity,
} from './player/slingshot.js';
export {
  updateTrajectoryArc,
} from './player/trajectory.js';
export {
  loadRave,
} from './player/model.js';
