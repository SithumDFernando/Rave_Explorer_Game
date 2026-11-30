// worldState.js — Shared mutable state for whichever 3D world is currently active

export const boxColliders = [];
export const rampColliders = [];
export const cylinderColliders = [];
export const physicsCrates = [];
export const throwableCubes = [];
export const cameraColliders = []; // Meshes tested for indoor camera occlusion
export const interactables = [];   // { id, getLabel, position, radius, onInteract }

export const activeWorld = {
  id: 'arena',
  name: 'Arena Prototype',
  instance: null,
};

export function clearWorldArrays() {
  for (const obj of [...physicsCrates, ...throwableCubes]) {
    obj.userData.isHeld = false;
    if (obj.parent) obj.parent.remove(obj);
  }
  boxColliders.length = 0;
  rampColliders.length = 0;
  cylinderColliders.length = 0;
  physicsCrates.length = 0;
  throwableCubes.length = 0;
  cameraColliders.length = 0;
  interactables.length = 0;
}
