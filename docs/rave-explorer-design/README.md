# Rave Explorer — Central Hub & Mini-game Design

**Design snapshot:** 30 November 2026  
**Status:** Proposed standalone game specification; six mini-games selected by the creator, eight retained as optional ideas.  
**Scope:** Rave only. Pico, the full Convergence campaign, story, dialogue, voice production and conversational AI are intentionally outside this design pass.

## 1. Concept

Rave Explorer is a third-person 3D arcade adventure: walk around a central hub, discover themed districts, enter a mini-game, complete its challenge, earn a result, and return to explore or replay. Each district has its own atmosphere, gameplay rules and camera/control mode. The hub is a place to explore, not just a menu.

Design around the strengths of the current character: movement, jumping, double jumping, dashing, rolling, grabbing and throwing objects, and interacting with machinery. Combat is a supporting mechanic; the creator reports that punches and spin kicks are not yet visually satisfying. No new articulated opponent or boss fight is required.

## 2. Roster and selection

The six checked games from the selection screen are the chosen roster. The wave split below is a suggested delivery order, not an additional scope decision by the creator. All eight unselected games remain documented for future experiments.

| ID | Mini-game | Selection | Proposed delivery | Core experience | Spec |
|---|---|---|---|---|---|
| 01 | Skybound | Selected | Wave 1 | Parkour | [Design](minigames/01-skybound.md) |
| 02 | Catapult | Selected | Wave 1 | Physics throwing | [Design](minigames/02-catapult.md) |
| 03 | The Vault | Selected | Wave 1 | Physical escape room | [Design](minigames/03-the-vault.md) |
| 04 | Overdrive | Selected | Wave 2 | Three-lane runner | [Design](minigames/04-overdrive.md) |
| 05 | Deadeye | Selected | Wave 2 | First-person target gallery | [Design](minigames/05-deadeye.md) |
| 06 | Rampage | Selected | Wave 2 | Environmental destruction | [Design](minigames/06-rampage.md) |
| 07 | Gravity Ball | Backlog | Optional | Trick-shot basketball | [Design](minigames/07-gravity-ball.md) |
| 08 | Floor Is Lava | Backlog | Optional | Platform survival | [Design](minigames/08-floor-is-lava.md) |
| 09 | Factory Frenzy | Backlog | Optional | Conveyor sorting | [Design](minigames/09-factory-frenzy.md) |
| 10 | The Labyrinth | Backlog | Optional | Maze navigation | [Design](minigames/10-the-labyrinth.md) |
| 11 | Ghost Protocol | Backlog | Optional | Stealth retrieval | [Design](minigames/11-ghost-protocol.md) |
| 12 | Beat Circuit | Backlog | Optional | Rhythm movement | [Design](minigames/12-beat-circuit.md) |
| 13 | Bot Bash | Backlog | Optional | Whack-a-mole targets | [Design](minigames/13-bot-bash.md) |
| 14 | Gravity Golf | Backlog | Optional | Physics-based golf | [Design](minigames/14-gravity-golf.md) |

For the phased roadmap, asset audit, and step-by-step technical execution details, see [Phased Implementation Plan](implementation-plan.md) and the active [Implementation Tasklist & TODO](tasklist.md).

A traditional boss fight is deliberately excluded from the roster: it would require opponent behavior, health, attack telegraphs, reaction animations and more combat polish. Reconsider only if desired later.

## 3. Central hub

### Spatial plan

A compact, open atrium with six visibly distinct entrances. It may be an indoor futuristic arcade or an outdoor courtyard enclosed by themed buildings; the indoor/outdoor choice is not locked. Give every entrance a large sign, color accent, recognizable prop and preview of its activity. Avoid six identical corridors. The layout below is conceptual, not a measured floor plan.

```text
             SKYBOUND               CATAPULT
             sky-blue               orange
                 \                    /
                  \                  /
    THE VAULT ----- CENTRAL ATRIUM ----- OVERDRIVE
    violet          spawn / kiosk       green
                  / trophy display  \
                 /                   \
             DEADEYE                 RAMPAGE
             magenta                 amber
```

| District | Entrance motif | Environment beyond |
|---|---|---|
| Skybound | Floating steps and a vertical tower silhouette | Sky ruins / elevated training platforms |
| Catapult | Target and projectile arc | Open industrial testing yard |
| The Vault | Locked door and power-cell sockets | Mysterious research lab |
| Overdrive | Transit tunnel and directional arrows | Underground rail / factory track |
| Deadeye | Crosshair and energy console | Neon simulation range |
| Rampage | Warning stripes and stacked crates | Demolition warehouse |

### Hub features

- Spawn on a clear central platform, with camera facing the entrances and a short controls hint.
- Each portal/door shows the name, short objective, best result, and whether a game is ready. Press `T` near it to open a start panel; confirm to enter.
- Each mini-game loads its own world or scene root. On exit, return to the corresponding entrance with a safe position and normal third-person controls. The hub gives the illusion of connected districts without forcing all maps into one scene.
- Central kiosk shows six games, completion marks and personal bests; use a simple HTML overlay first.
- Optional trophy shelves, benches, interactive chests, small props, decorative robots and secret corners provide atmosphere. They must not obstruct access or delay the first playable release.
- Backlog games do not need physical rooms yet. Keep a spare expansion corridor or directory listing only if useful.

### Progress and rewards

Default proposal: all six selected activities are accessible as they become implemented; no mandatory unlock order. A completion token marks first success in each game (one token per game), while replaying improves a personal best. A six-token display is a simple overall completion goal, not a story gate. Timed games rank lower time as better; score games rank higher score as better; puzzle completion can record time/hints without penalizing exploration. Do not merge incomparable scores into a single leaderboard. Optional bronze/silver/gold thresholds should be calibrated through playtesting rather than invented now.

First release: local-only progress (e.g. versioned `localStorage`, with a reset option); no account, online leaderboard or server requirement. Keep session results independent of persistent records.

### Hub assets

| Priority | Asset | Suggested source / approach |
|---|---|---|
| Required | Rave model and animations | Existing `assets/models/Rave_Rigged.glb`; preserve source Blender file |
| Required | Floor, room walls, corridor, doorway, modular ceiling/pillars | Existing Kenney Modular Space Kit; Quaternius modular sci-fi kits if available |
| Required | Six entrance portals, labels, color strips, signs | Existing door frames plus procedural Three.js geometry and HTML/CSS or texture labels |
| Required | Kiosk / computer and completion display | Existing `Prop_Computer.gltf`; procedural display UI |
| Required | Floor and wall collision proxies, spawn/return markers | Procedural; independent of render meshes |
| Optional | Seating, lockers, crates, shelves, floor lights | Existing Quaternius Sci-Fi Essentials / Modular SciFi MegaKit |
| Optional | Plants, bridges, outdoor decorations | Kenney Nature Kit already reported in outpost |
| Optional | Friendly decorative robot | Existing `Enemy_QuadShell.gltf`; static/idle only is enough |
| Optional | Trophy icons and token display | Procedural emissive geometry, simple UI artwork |

## 4. Existing implementation baseline

Based on the supplied Rave Explorer work summary and the creator's latest description, not independent source-code inspection.

- Blender 5.0 character source and Three.js v0.170.0 browser runtime; GLB rig with documented movement, gesture and combat clips.
- Camera-relative movement, walk/run, jump/double jump, dash, roll and mantle; AABB and ramp collision. Mantle/roll behavior is reported but their separate exported animation clips are not confirmed in the clip list. No crouch is available.
- Punch combo, spin kick, aerial ground slam and shield exist; use readable hit feedback and ground slam/throw mechanics rather than requiring accurate martial-arts animation.
- Carry light or heavy objects; right-mouse slingshot aiming, force/pitch controls, trajectory beads and landing reticle. Throw direction is constrained to the character's forward 180 degrees. Existing collision prediction and crate impulses are not proof of full rigid-body stacking/fracture physics.
- Existing arena, sci-fi playground and scrapyard outpost; modular room/corridor, door, terminal, friendly robot, patrolling drone, conveyors and switches.
- `src/worlds/worldState.js` manages world data and object isolation; `mountEpoch` guards are reported for async loading. `src/player.js` owns player and dynamic object simulation, `src/game.js` orchestration, `src/ui.js` DOM access. Inspect actual source before implementation; the older repository tree in the summary predates some refactors.

### Input conventions (proposed shared mapping)

| Action | Existing / proposed binding |
|---|---|
| Move | WASD / arrows |
| Run | Shift |
| Jump / double jump / mantle | Space, contextual |
| Dash | Q |
| Roll | X / Alt (prefer X if browser shortcuts conflict) |
| Environmental interaction / door / chest | T |
| Grab object | G |
| Precision throw | Hold/drag right mouse while carrying, scroll pitch, release to throw |
| Camera orbit/zoom | Existing OrbitControls in free-explore modes |
| Punch | F / left click where enabled |
| Spin kick | V / Shift+F |
| Ground slam | C / airborne F where enabled |
| Guard | B / right click when empty-handed, if mode allows |
| Pause / exit aim | Escape (proposed; pointer lock may consume first press) |

The creator mentioned a common interaction button and specifically T for doors/chests. Keep D for movement and T for interaction unless the creator chooses a remap. Inspect current G/left-click quick-throw behavior before editing; precision aiming takes precedence while carrying. Vault needs a new safe place/drop action (contextual T at a socket or pressure plate); do not force puzzle pieces to be thrown. Mode-specific controls must be visibly explained and restored on exit.

## 5. Shared mini-game architecture

Extend the existing vanilla JS / Three.js system rather than rewriting it into another framework. Suggested logical separation, subject to repo inspection:

```text
src/
  game.js                       # existing app orchestration
  player.js                     # shared Rave controller
  ui.js                         # shared overlays
  worlds/
    worldState.js               # existing colliders / interactables
    hubWorld.js                 # proposed hub
    minigames/                  # proposed per-game worlds
  minigames/
    manager.js                  # proposed lifecycle / active mode
    progress.js                 # proposed local results
    registry.js                 # proposed IDs, rules, world factory
```

A mini-game exposes a logical contract (not a claim about present APIs): `mount(context)`, `start()`, `update(dt)`, `handleAction(action)`, `finish(result)`, `reset()`, `dispose()`. Context includes player, world registration, camera/input mode, UI adapter and a scoped resource tracker. Prefer adapting existing interfaces rather than copying this pseudocode literally.

```text
HUB -> ENTER / LOAD -> READY -> PLAYING -> RESULT -> RETRY or HUB
                             \-> PAUSED -> resume or HUB
```

- One active world and one active input context at a time; no simultaneous game loops.
- Session score, timers, collectibles, targets, hazards and spawned objects reset on retry. Pause suspends game time and simulation; use a clamped delta or fixed-step physics where needed.
- Save/restore camera, orbit settings, player visibility, key state, held-object state and input bindings on every exit path. Release pointer lock and event listeners; handle focus loss, loading errors and rapid transitions.
- Dispose world-owned meshes/materials/textures only when not shared; unregister colliders, interactions, particles and async loads. Reuse existing epoch guards and object isolation. Clean up reparented objects and detach held props.
- Results include game ID, outcome, elapsed active time, score (if meaningful), optional stats and completion token eligibility. Save only validated terminal results; prevent duplicate token awards.
- Use existing synthesized feedback and simple VFX as placeholders. No voice, narrative or live AI dependencies in these specs.

### Shared asset and level-design rules

1. Reuse models already present in `assets/external/`; inspect inventory and license files before downloading more. Source pack suggestions in individual documents are not verified availability of individual files.
2. Documented packs: Kenney Modular Space, Nature, Conveyor/Industrial; Quaternius Sci-Fi Essentials and Modular SciFi MegaKit; Simulator Kits Sampler; SciFi Props FreePack. Exact filenames named in specs are reported in the work summary, not independently checked. Other proposed assets can be simple procedural models.
3. Keep GLB/glTF assets, textures and license files together; use local paths. Confirm license of each pack and permission to publish mascot-derived assets; prototype privately until cleared.
4. Establish scale with Rave and measured collision dimensions. Greybox jumps, routes and throw distances before decorating; no assumed reach distances from animation alone.
5. Separate visual props from collision and interaction proxies. Instancing/reuse for repeated decorations; limit simultaneous physics bodies and expensive effects after profiling.
6. Prefer readable shape, light and labels as well as color. Include restart/exit, camera-safe spaces, clear success/failure feedback and forgiving introductory challenges.

## 6. Suggested build order and dependencies

| Step | Deliverable | Why |
|---|---|---|
| 0 | Git checkpoint; inspect current game and asset inventory | Preserve satisfactory prototype |
| 1 | Hub greybox + portal + shared lifecycle, result, retry/return | All rooms share this foundation |
| 2 | Skybound static course; then moving platforms | Prove movement and checkpoint loop |
| 3 | Catapult target range; then optional stacking | Reuse current slingshot before physics expansion |
| 4 | Vault with sockets and pressure plates | Extend interaction and carrying safely |
| 5 | Overdrive authored finite track | New lane controller and chase camera |
| 6 | Deadeye stationary target gallery | New first-person mode and pointer-lock lifecycle |
| 7 | Rampage breakable props and scoring | Reuse Catapult hit events and destruction feedback |
| 8 | Polish all six and test transitions | Cohesion, readability and stability |

Backlog dependencies: Gravity Ball and Gravity Golf reuse Catapult projectile events; Floor Is Lava reuses Skybound hazards/platforms; Factory Frenzy and Labyrinth reuse Vault interactions; Ghost Protocol extends existing drone patrol; Beat Circuit requires a reliable timing clock; Bot Bash reuses Rampage target damage.

Each step should end in a runnable, testable demo. Implement one game at a time and do not let optional extensions block the first playable version.

## 7. Release acceptance

- [ ] Rave can enter, play, retry and leave every implemented selected game.
- [ ] Hub returns to a safe location and displays correct completion and personal-best data.
- [ ] Each game has instructions, at least one complete challenge, unambiguous success/failure or finish and a result screen.
- [ ] No stale assets, timers, event listeners, colliders, held objects or camera modes leak between games.
- [ ] Repeat transitions and retries; test pause, tab focus loss, load failures and rapid switching.
- [ ] Existing prototype worlds still work or remain available in a preserved checkpoint.
- [ ] Asset provenance/licenses recorded; no unapproved public mascot release.
- [ ] Creator playtests controls, scoring, challenge difficulty and visual coherence on target hardware.

## 8. Design boundaries and open decisions

The selected roster is confirmed through the selection UI; all game rules, names, thresholds, asset substitutions, hub topology and implementation order are proposals. The actual repo and runtime were not inspected for these documents. Verify moving-platform support, object placement, physics contacts and camera modes before relying on them. Do not add a boss, Pico, story, voice or AI NPC as part of this milestone. Next creative pass can build a narrative around the locked roster without requiring it to change gameplay fundamentals.

**Context references:** creator-provided Rave Explorer work summary (30 Nov conversation), current mini-game discussion and selection, original RoboGames: Convergence handoff (17 Nov). The handoff is broader vision; this standalone mini-game design supersedes its early scope for this Rave-only experiment, not official RoboGames commitments.
