export let activeAction = null;
export let upperBlend = 0;
export let isWaving        = false;
export let isCelebrating   = false;
export let isLanding       = false;
export let animStateLabel = 'Loading...';

// Update live ES-module bindings used by the public player API.
export function setAnimationState(changes) {
  ({
    activeAction = activeAction,
    upperBlend = upperBlend,
    isWaving = isWaving,
    isCelebrating = isCelebrating,
    isLanding = isLanding,
    animStateLabel = animStateLabel,
  } = changes);
}
