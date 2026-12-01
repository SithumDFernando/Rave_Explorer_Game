// registry.js — Selected mini-game metadata, rules, color accents, and world factories
import { createSkyboundWorld } from './skybound/world.js';
import { createCatapultWorld } from './catapult/world.js';
import { createVaultWorld } from './vault/world.js';
import { createOverdriveWorld } from './overdrive/world.js';
import { createDeadeyeWorld } from './deadeye/world.js';
import { createRampageWorld } from './rampage/world.js';

export const MINIGAME_LIST = [
  {
    id: 'skybound',
    name: 'Skybound',
    subtitle: 'Vertical Parkour',
    wave: 1,
    colorHex: '#38bdf8',
    colorInt: 0x38bdf8,
    scoreType: 'time',
    objective: 'Ascend the floating sky ruins to reach the summit beacon.',
    controlsHint: 'WASD Move • Space Jump / Double Jump / Mantle • Q Dash',
    implemented: true,
    worldFactory: (context) => createSkyboundWorld(context),
  },
  {
    id: 'catapult',
    name: 'Catapult',
    subtitle: 'Slingshot Range',
    wave: 1,
    colorHex: '#f97316',
    colorInt: 0xf97316,
    scoreType: 'score',
    objective: 'Grab projectiles and use the 3D slingshot to clear all 3 target layouts.',
    controlsHint: 'G Grab • Hold R-Click + Drag Aim • Scroll Pitch • Release Throw',
    implemented: true,
    worldFactory: (context) => createCatapultWorld(context),
  },
  {
    id: 'vault',
    name: 'The Vault',
    subtitle: 'Escape Room',
    wave: 1,
    colorHex: '#a855f7',
    colorInt: 0xa855f7,
    scoreType: 'time',
    objective: 'Power the sockets, weigh the pressure plate, and unlock the vault.',
    controlsHint: 'G Carry Cell / Crate • T Place / Inspect Terminal / Keypad',
    implemented: true,
    worldFactory: (context) => createVaultWorld(context),
  },
  {
    id: 'overdrive',
    name: 'Overdrive',
    subtitle: '3-Lane Runner',
    wave: 2,
    colorHex: '#22c55e',
    colorInt: 0x22c55e,
    scoreType: 'time',
    objective: 'Sprint the hazard corridor to the finish line with 3 shields.',
    controlsHint: 'A / D Switch Lanes • Space Jump • X / S Roll',
    implemented: true,
    worldFactory: (context) => createOverdriveWorld(context),
  },
  {
    id: 'deadeye',
    name: 'Deadeye',
    subtitle: 'Target Gallery',
    wave: 2,
    colorHex: '#ec4899',
    colorInt: 0xec4899,
    scoreType: 'score',
    objective: 'Mount the energy emitter [T] and score 600+ in 45s (20 shots).',
    controlsHint: 'T Mount Turret • Mouse Aim • L-Click / Space Fire • Esc Pause',
    implemented: true,
    worldFactory: (context) => createDeadeyeWorld(context),
  },
  {
    id: 'rampage',
    name: 'Rampage',
    subtitle: 'Demolition Yard',
    wave: 2,
    colorHex: '#f59e0b',
    colorInt: 0xf59e0b,
    scoreType: 'score',
    objective: 'Smash crates & targets to score 1,800+ pts before the 60s timer expires.',
    controlsHint: 'F Punch • V Spin Kick • Space+C/F (Air) Slam • G Grab/Throw',
    implemented: true,
    worldFactory: (context) => createRampageWorld(context),
  },
];

const BY_ID = new Map(MINIGAME_LIST.map((g) => [g.id, g]));

export function getAllMinigames() {
  return MINIGAME_LIST;
}

export function getMinigameById(id) {
  return BY_ID.get(id) || null;
}

export function getSelectedGameIds() {
  return MINIGAME_LIST.map((g) => g.id);
}
