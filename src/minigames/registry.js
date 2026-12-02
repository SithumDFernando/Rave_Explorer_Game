// registry.js — Selected mini-game metadata, rules, color accents, and world factories
import { createSkyboundWorld } from './skybound/world.js';
import { createCatapultWorld } from './catapult/world.js';
import { createVaultWorld } from './vault/world.js';
import { createOverdriveWorld } from './overdrive/world.js';
import { createDeadeyeWorld } from './deadeye/world.js';
import { createRampageWorld } from './rampage/world.js';
import { createFloorIsLavaWorld } from './floorIsLava/world.js';
import { createGravityBallWorld } from './gravityBall/world.js';
import { createFactoryFrenzyWorld } from './factoryFrenzy/world.js';
import { createTheLabyrinthWorld } from './theLabyrinth/world.js';
import { createBotBashWorld } from './botBash/world.js';
import { createGhostProtocolWorld } from './ghostProtocol/world.js';
import { createBeatCircuitWorld } from './beatCircuit/world.js';
import { createGravityGolfWorld } from './gravityGolf/world.js';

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
    touchHint: 'Joystick Move • Jump twice to double jump • Dash for long gaps',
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
    touchHint: 'Grab a projectile • Set Arc − / + • Drag Pull to aim, then release to throw',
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
    touchHint: 'Grab a cell or crate • Use to place it or open a terminal',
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
    touchHint: 'Tap the arrows to change lanes • Tap Jump or Roll • You can also swipe in the scene',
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
    touchHint: 'Use at the console to mount • Drag the scene to aim • Tap Fire',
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
    touchHint: 'Strike to punch or slam in midair • Kick to spin • Grab and throw loose props',
    implemented: true,
    worldFactory: (context) => createRampageWorld(context),
  },
  {
    id: 'floor-is-lava',
    name: 'Floor Is Lava',
    subtitle: 'Platform Survival',
    optional: true,
    colorHex: '#ef4444',
    colorInt: 0xef4444,
    scoreType: 'score',
    objective: 'Survive 45s on the disappearing tile grid without falling into the lava.',
    controlsHint: 'WASD Move • Space Jump / Double Jump • Q Dash',
    touchHint: 'Joystick Move • Tap Jump twice to double jump • Dash across gaps',
    implemented: true,
    worldFactory: (context) => createFloorIsLavaWorld(context),
  },
  {
    id: 'gravity-ball',
    name: 'Gravity Ball',
    subtitle: 'Trick-Shot Hoops',
    optional: true,
    colorHex: '#06b6d4',
    colorInt: 0x06b6d4,
    scoreType: 'score',
    objective: 'Grab the energy ball and sink 200+ pts across 3 neon hoops in 10 shots.',
    controlsHint: 'G Grab • Hold R-Click + Drag Aim • Scroll Pitch • Release Throw',
    touchHint: 'Grab the ball • Set Arc − / + • Drag Pull to aim, then release to throw',
    implemented: true,
    worldFactory: (context) => createGravityBallWorld(context),
  },
  {
    id: 'factory-frenzy',
    name: 'Factory Frenzy',
    subtitle: 'Conveyor Sorting',
    optional: true,
    colorHex: '#eab308',
    colorInt: 0xeab308,
    scoreType: 'score',
    objective: 'Sort incoming packages into matching bins [G Grab, T Place]. Score 600+ in 60s!',
    controlsHint: 'G Grab Package • T Place in Matching Bin • T Lever Pause Belt',
    touchHint: 'Grab a package on the belt • Tap Use at the matching color/shape bin',
    implemented: true,
    worldFactory: (context) => createFactoryFrenzyWorld(context),
  },
  {
    id: 'the-labyrinth',
    name: 'The Labyrinth',
    subtitle: 'Maze Navigation',
    optional: true,
    colorHex: '#14b8a6',
    colorInt: 0x14b8a6,
    scoreType: 'time',
    objective: 'Find 2 Access Tokens and reach the North Exit Gate! Pull switches [T] for shortcuts.',
    controlsHint: 'WASD Move • Space Jump • T Pull Switch / Pulse Hint Beacon',
    touchHint: 'Joystick Move • Tap Use at switches or the South Hint Beacon',
    implemented: true,
    worldFactory: (context) => createTheLabyrinthWorld(context),
  },
  {
    id: 'bot-bash',
    name: 'Bot Bash',
    subtitle: 'Whack-a-Bot Arena',
    optional: true,
    colorHex: '#f43f5e',
    colorInt: 0xf43f5e,
    scoreType: 'score',
    objective: 'Bash active pop-up bots [F Punch / V Spin Kick / Air Slam]! Score 700+ in 45s!',
    controlsHint: 'F Punch • V Spin Kick • Space+C/F (Air) Ground Slam • WASD Move',
    touchHint: 'Move near glowing sockets • Tap Strike or Kick to bash active bots!',
    implemented: true,
    worldFactory: (context) => createBotBashWorld(context),
  },
  {
    id: 'ghost-protocol',
    name: 'Ghost Protocol',
    subtitle: 'Stealth Retrieval',
    optional: true,
    colorHex: '#6366f1',
    colorInt: 0x6366f1,
    scoreType: 'time',
    objective: 'Retrieve 2 Energy Cells [G] & extract without tripping scanner alarms!',
    controlsHint: 'WASD Move • Q Dash • G Grab Cell • T Deposit / Override Cameras',
    touchHint: 'Joystick Move • Use cover to hide • Grab cells & return to Extraction',
    implemented: true,
    worldFactory: (context) => createGhostProtocolWorld(context),
  },
  {
    id: 'beat-circuit',
    name: 'Beat Circuit',
    subtitle: 'Rhythm Grid',
    optional: true,
    colorHex: '#c026d3',
    colorInt: 0xc026d3,
    scoreType: 'score',
    objective: 'Step onto glowing directional pads on the beat! Score 900+ pts to pass.',
    controlsHint: 'WASD Move • Q Dash • Step onto glowing pad as the ring closes',
    touchHint: 'Joystick Move • Step onto the glowing pad as the white ring closes',
    implemented: true,
    worldFactory: (context) => createBeatCircuitWorld(context),
  },
  {
    id: 'gravity-golf',
    name: 'Gravity Golf',
    subtitle: 'Physics Mini-Golf',
    optional: true,
    colorHex: '#84cc16',
    colorInt: 0x84cc16,
    scoreType: 'score',
    objective: 'Grab the ball [G] inside the Lie Ring & Slingshot [R-Click] into the cup across 3 holes!',
    controlsHint: 'G Grab • Hold R-Click + Drag Aim • Scroll Pitch • Release Throw',
    touchHint: 'Grab the ball • Set Arc − / + • Drag Pull to aim, then release to throw',
    implemented: true,
    worldFactory: (context) => createGravityGolfWorld(context),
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
  return MINIGAME_LIST.filter((g) => !g.optional).map((g) => g.id);
}
