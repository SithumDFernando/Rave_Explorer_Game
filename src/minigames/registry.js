// registry.js — Selected mini-game metadata, rules, color accents, and world factories
import { createSkyboundWorld } from './skyboundWorld.js';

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
    objective: 'Grab cubes and use the 3D slingshot to shatter all targets.',
    controlsHint: 'G Grab Cube • Hold R-Click + Drag Aim • Scroll Arc • Release Throw',
    implemented: false,
    worldFactory: null,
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
    implemented: false,
    worldFactory: null,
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
    controlsHint: 'A / D Switch Lanes • Space Jump • X Roll',
    implemented: false,
    worldFactory: null,
  },
  {
    id: 'deadeye',
    name: 'Deadeye',
    subtitle: 'Target Gallery',
    wave: 2,
    colorHex: '#ec4899',
    colorInt: 0xec4899,
    scoreType: 'score',
    objective: 'Operate the mounted energy cannon and hit targets in 45s.',
    controlsHint: 'Mouse Aim • Left-Click Fire • Esc Exit',
    implemented: false,
    worldFactory: null,
  },
  {
    id: 'rampage',
    name: 'Rampage',
    subtitle: 'Demolition Yard',
    wave: 2,
    colorHex: '#f59e0b',
    colorInt: 0xf59e0b,
    scoreType: 'score',
    objective: 'Smash crates and targets before the 60-second timer expires.',
    controlsHint: 'F Punch • V Spin Kick • C/F (Air) Slam • G Throw',
    implemented: false,
    worldFactory: null,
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
