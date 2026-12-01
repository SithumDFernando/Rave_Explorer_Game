import { interactables } from '../worlds/worldState.js';
import { ui } from '../ui.js';

let nearestInteractable = null;
export function triggerNearestInteractable(options) {
  if (nearestInteractable?.onInteract && interactables.includes(nearestInteractable)) {
    nearestInteractable.onInteract(options);
  }
}

export function updateInteractPrompt(raveObj) {
  nearestInteractable = null;
  let bestDist = Infinity;
  for (const item of interactables) {
    const d = raveObj.position.distanceTo(item.position);
    if (d <= item.radius && d < bestDist) {
      bestDist = d;
      nearestInteractable = item;
    }
  }
  ui.setInteractPrompt(nearestInteractable ? nearestInteractable.getLabel() : null);
}
