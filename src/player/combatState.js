export let isPunching      = false;
export let isSpinKicking   = false;
export let isGroundSlamming = false;
export let isSlamImpacting  = false;
export let isGuarding      = false;
export let comboStep        = 0;
export let comboWindowTimer = 0;
export let comboBuffered    = false;

// Update live ES-module bindings used by the public player API.
export function setCombatState(changes) {
  ({
    isPunching = isPunching,
    isSpinKicking = isSpinKicking,
    isGroundSlamming = isGroundSlamming,
    isSlamImpacting = isSlamImpacting,
    isGuarding = isGuarding,
    comboStep = comboStep,
    comboWindowTimer = comboWindowTimer,
    comboBuffered = comboBuffered,
  } = changes);
}
