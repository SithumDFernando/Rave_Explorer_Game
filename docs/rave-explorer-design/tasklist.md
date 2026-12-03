# Rave Explorer — Implementation Tasklist & Project TODO

**Last Updated:** 2 December 2026

**Status:** Main Menu, HUD & Practice Arena Tutorial Complete

**Design Reference:** [Central Hub & Mini-game Design](README.md) | [Phased Implementation Plan](implementation-plan.md)

---

## Progress Overview

| Phase / Component | Target | Status | Notes |
| :--- | :--- | :--- | :--- |
| **Phase 0: Agent Mandates & Architecture** | Codebase-wide | **COMPLETED** | Guidelines in `AGENTS.md` and specialized docs created |
| **Phase 1: Central Hub & Framework** | Hub + Lifecycle | **COMPLETED** | Atrium, portals, `manager.js`, `registry.js`, `progress.js`, step collision tuning |
| **Wave 1: Mini-games 01–03** | Core Mechanics | **COMPLETED** | Skybound, Catapult & The Vault completed |
| **Wave 2: Mini-games 04–06** | Alternate Modes | **COMPLETED** | Overdrive (Runner), Deadeye (1st-person), Rampage (Combat) completed |
| **Optional Bonus Arcade** | Hub Kiosk Extras | **COMPLETED** | All 8 optional mini-games (07–14) implemented; launched via Hub Directory Kiosk |
| **Phase 3: Polish & Cross-Device Parity** | Polish / Release | **READY FOR PLAYTEST** | Audio, touch controls, and browser checks complete. Creator playtest pending. |
| **Phase 4: Presentation & Main Menu** | 4-Stage UX Overhaul | **COMPLETED** | Start Menu, HUD/control symbols overhaul, Practice Arena tutorial & `Esc` flow |

---

## Phase 0: Agent Guidelines & Technical Standards (Completed)

- [x] **Agent Rules Constitution (`AGENTS.md`)**
  - [x] Rule 1: Mandatory object colliders & physics simulation on all solid geometry.
  - [x] Rule 2: Strict 3D rendering error elimination (Z-fighting, shadow acne, alpha sorting).
  - [x] Rule 3: Reusable asset discipline & modular CC0 kits prioritization.
  - [x] Rule 4: Loosely coupled architecture across modules.
  - [x] Rule 5: Accurate humanoid biomechanics (opposing limb swings, hinge constraints).
  - [x] Rule 6: Proactive escalation for missing assets, animations, or Blender capabilities.
  - [x] Rule 7: Responsive UI/UX, screen aspect ratio agility, and DPR capping.
  - [x] Rule 8: WebGL memory hygiene & lifecycle disposal (Zero-Leak Rule).
  - [x] Rule 9: Multi-sensory game feel (audio chimes, VFX particles, camera shake).
  - [x] Rule 10: Strict path conventions and version cache-busting.
- [x] **Specialized Technical Documentation**
  - [x] Rigging and animation technical spec created at `docs/spec/rigging-and-animation.md`.
  - [x] 3D rendering, performance, and responsiveness guidelines created at `docs/spec/rendering-and-performance.md`.
  - [x] Physics, world building, and asset discipline created at `docs/spec/physics-and-world-building.md`.
  - [x] Technical changelog updated at `docs/worksummary.md`.

---

## Phase 1: Central Hub & Shared Mini-Game Framework (Completed)

- [x] **1.1 Central Hub World (`src/worlds/hubWorld.js`)**
  - [x] Construct compact circular central atrium geometry with dais, pillars, and boundary curb.
  - [x] Add 6 color-coded portal arches with district previews and distinct props:
    - [x] Skybound (Sky-Blue arch, floating steps motif)
    - [x] Catapult (Orange arch, target bullseye stand motif)
    - [x] The Vault (Violet arch, power socket pillars motif)
    - [x] Overdrive (Green arch, chevron speed markings motif)
    - [x] Deadeye (Crimson arch, crosshair turret motif)
    - [x] Rampage (Yellow arch, stacked warning crates motif)
  - [x] Add proximity prompt triggers (`T` / modal click) on each portal arch.
  - [x] Integrate central progress kiosk displaying unlocked tokens (0/6) and directory modal.
  - [x] Register all hub boundaries, props, dais, and curb colliders in `worldState.js`.
  - [x] Step-up tolerance (< 1/3 unit) allowing walking onto dais and low platforms without jumping.
- [x] **1.2 Shared Mini-game Lifecycle Orchestrator (`src/minigames/manager.js`)**
  - [x] Implement state machine: `HUB` → `READY` → `PLAYING` → `PAUSED` → `RESULT` → `HUB`.
  - [x] Standardize lifecycle interface: `mount(context)`, `start()`, `update(dt)`, `finish(result)`, `dispose()`.
  - [x] Input mode isolation: restore default WASD and OrbitControls on return to Hub.
  - [x] Clean resource disposal: zero leaked event listeners, timers, or colliders on exit.
- [x] **1.3 Mini-game Registry (`src/minigames/registry.js`)**
  - [x] Register metadata (ID, title, color, rules, controls, token requirements) for all 6 mini-games.
  - [x] Dynamic world factory loaders for seamless lazy-loading.
- [x] **1.4 Persistence & Token System (`src/minigames/progress.js`)**
  - [x] LocalStorage schema for tokens earned (`tokens: { skybound: true, ... }`).
  - [x] Best completion times and high score tracking.
  - [x] Reset progress button for testing.

---

## Wave 1: Core Mechanics Expansion

### 01. Skybound (Vertical Parkour)
- [x] Spec reference: `docs/rave-explorer-design/minigames/01-skybound.md`.
- [x] Static terrain platforms, ruins, and stone pillars with tight AABB colliders.
- [x] Moving platforms with player momentum inheritance.
- [x] Upward launch pads (vertical velocity impulse + thruster audio).
- [x] Checkpoint volumes and fall-out reset plane.
- [x] Finish ring with token award and fanfare.

### 02. Catapult (Slingshot Physics)
- [x] Spec reference: `docs/rave-explorer-design/minigames/02-catapult.md`.
- [x] Slingshot launch bay with 3D aiming trajectory arc and reticle.
- [x] Projectile dispenser (light balls, heavy cubes, explosive canisters).
- [x] Physics target structures (destructible barrels, wooden stacks, weighted targets).
- [x] Bullseye ring scoring logic with multiplier zones.
- [x] Shot counter (e.g., 5 shots) and target point evaluation.

### 03. The Vault (Escape Room & Puzzle)
- [x] Spec reference: `docs/rave-explorer-design/minigames/03-the-vault.md`.
- [x] Multi-chamber modular sci-fi security bunker.
- [x] Pressure plates requiring heavy crate placement to hold down.
- [x] Timed laser grid barriers (contact triggers reset/spark knockback).
- [x] Energy cell insertion sockets to restore power to blast doors.
- [x] Interactive keypad modal (`src/ui.js`) for access code entry.
- [x] Vault core room with final extraction token.

---

## Wave 2: Alternate Modes

### 04. Overdrive (Three-Lane Runner)
- [x] Spec reference: `docs/rave-explorer-design/minigames/04-overdrive.md`.
- [x] Continuous moving tunnel / speedway with fixed forward velocity.
- [x] 3-lane snap locomotion (`A`/`D` or `Left`/`Right` swipe).
- [x] Low barriers requiring `Space` jump / `Frontflip`.
- [x] High laser gates requiring `Alt` / `X` slide / roll.
- [x] Collectible energy sparks and speed boost pads.
- [x] 60-second survival distance goal.

### 05. Deadeye (First-Person Target Gallery)
- [x] Spec reference: `docs/rave-explorer-design/minigames/05-deadeye.md`.
- [x] First-person camera lock on mounted energy cannon turret.
- [x] Reticle free-aiming via mouse pointer lock or touch drag.
- [x] Target rails with moving drone targets, stationary bullseyes, and penalty decoys.
- [x] Energy bolt projectile shooting with muzzle flash and impact bursts.
- [x] 45-second timer with accuracy rating and score thresholds.

### 06. Rampage (Destruction & Combo Arena)
- [x] Spec reference: `docs/rave-explorer-design/minigames/06-rampage.md`.
- [x] Enclosed warehouse arena packed with breakable props (crates, glass tanks, machines).
- [x] Mecha combat combo integration (3-hit punches, spin kick, aerial ground slam).
- [x] Prop destruction physics: particle debris and fracture impulses.
- [x] Combo meter with score multiplier and timer extension.
- [x] Destruction quota or time-attack score target.

---

## Phase 3: Global Audio, VFX & Release Polish

- [x] **Synthesized Web Audio API Enhancement (`src/audio.js`)**
  - [x] Footstep clinks follow ground contacts tagged as metal, stone, or wood.
  - [x] Thruster swoosh for double jumps, launch pads, and dashes.
  - [x] Melodic robotic chirps on UI interaction and victory.
- [x] **Cross-Device UI/UX & Responsive Calibration**
  - [x] Automated Chrome touch and layout checks at 320×568, 390×844, and 844×390.
  - [x] Touch joystick and dedicated action buttons for all mini-game modes.
  - [x] Safe-area padding for HUD, touch controls, and scrollable dialogs.
- [x] **Performance & WebGL Memory Audit**
  - [x] Batch hub curb segments, pillars, and particle bursts using instancing.
  - [x] Each sampled scene stayed under 150 draw calls in Chrome.
  - [x] Compared DevTools heap snapshots, DOM listeners, collider registrations, and WebGL allocations across 20 rapid world switches.
  - [x] Verified the 60 FPS frame budget in warmed scene samples at 1440×900 on AMD Radeon 780M integrated graphics.
- [ ] **Creator playtest** on the target phone and laptop for controls, scoring, difficulty, audio balance, and visual coherence.

---

## Optional Bonus Arcade (Hub Directory Kiosk)

- [x] **Bonus Arcade Kiosk Integration (`src/minigames/registry.js`, `src/ui/minigameDialogs.js`)**
  - [x] Register optional mini-games with `optional: true` without altering the 6-portal Central Hub or `Tokens: X / 6` counter.
  - [x] Separate **Bonus Arcade (Optional)** section in the Hub Directory Kiosk modal.
- [x] **07. Gravity Ball (`src/minigames/gravityBall/`)**
  - [x] Spec reference: `docs/rave-explorer-design/minigames/07-gravity-ball.md`.
  - [x] Brightened neon sports court, perimeter wall colliders, and 3 elevated hoops with solid backboards.
  - [x] Energy basketball slingshot throwing via `setThrowObserver`, downward hoop-plane crossing detection, 10-shot round tracking, and immediate win at `200+` pts.
  - [x] Clean ball removal/disposal from `scene` on exit to Hub.
- [x] **08. Floor Is Lava (`src/minigames/floorIsLava/`)**
  - [x] Spec reference: `docs/rave-explorer-design/minigames/08-floor-is-lava.md`.
  - [x] 5×5 disappearing tile grid over glowing lava floor with dynamic `boxColliders` add/remove.
  - [x] 3.0s grace period, 8 deterministic escalating wave patterns, warning flash/shudder, bonus heat-shield orbs, and 45s survival win.
- [x] **09. Factory Frenzy (`src/minigames/factoryFrenzy/`)**
  - [x] Spec reference: `docs/rave-explorer-design/minigames/09-factory-frenzy.md`.
  - [x] Industrial logistics hall using `ASSET_KITS.INDUSTRIAL` (`conveyor_long_sides.glb`, `lever_single.glb`, `robot_arm_a.glb`, `piston_round.glb`, `crane.glb`, `bollard_steel.glb`) with solid colliders.
  - [x] Shape- & color-coded packages (`Alpha Cube`, `Beta Cylinder`, `Gamma Prism`) on an escalating conveyor belt; grab (`G`), place (`T`) into matching bins via `detachHeldObject()`, pause/resume lever, 60s shift timer, and `600+` pt win threshold.
- [x] **10. The Labyrinth (`src/minigames/theLabyrinth/`)**
  - [x] Spec reference: `docs/rave-explorer-design/minigames/10-the-labyrinth.md`.
  - [x] 7×7 teal modular maze with solid `boxColliders` + `cameraColliders` indoor wall clamping.
  - [x] 2 glowing Access Tokens, 2 lever switches (`lever_single.glb`) toggling non-blocking shortcut gates, South Hint Beacon (`prop_computer.gltf`) pulsing skyward token beams, and North Exit Gate unlock on `2/2` tokens.
- [x] **11. Ghost Protocol (`src/minigames/ghostProtocol/`)**
  - [x] Spec reference: `docs/rave-explorer-design/minigames/11-ghost-protocol.md`.
  - [x] Dark blue stealth warehouse with tall cover blocks (`boxColliders` + `cameraColliders` + raycast occluders), Extraction Pad (`prop_item_holder.gltf`), and Security Override Terminal (`prop_computer.gltf`).
  - [x] 2 patrolling EyeDrones (`enemy_eyedrone.gltf`) and 2 sweeping fixed cameras with matched 3D additive scanner cones, line-of-sight occlusion raycasting, and hysteresis warning meter.
  - [x] 2 grabbable Energy Cells (`alpha`, `beta`) with extraction completion and full alarm reset (clears held cell, restores unextracted cells, returns Rave to spawn).
- [x] **12. Beat Circuit (`src/minigames/beatCircuit/`)**
  - [x] Spec reference: `docs/rave-explorer-design/minigames/12-beat-circuit.md`.
  - [x] Purple arcade dance grid (`16m × 16m`) with perimeter colliders, pulsing beat pillars (`prop_light_wide.gltf`), and 4 directional floor pads (`N`, `E`, `S`, `W`).
  - [x] Synchronized 90 BPM rhythm scheduler with 3-beat countdown, shrinking approach rings, ±140ms Perfect / ±280ms Good timing windows, single-event-per-beat scoring, and `900+` pt win threshold.
- [x] **13. Bot Bash (`src/minigames/botBash/`)**
  - [x] Spec reference: `docs/rave-explorer-design/minigames/13-bot-bash.md`.
  - [x] Compact 3×3 target socket arena (`15m × 15m`) with perimeter colliders and clear space for spin kicks and ground slams.
  - [x] Timed target state machine (`hidden`, `warning`, `active`, `hit`, `retract`), `setCombatObserver` hit detection, Heavy Gold bots (instant shatter on Ground Slam), 45s round timer, and `700+` pt win threshold.
- [x] **14. Gravity Golf (`src/minigames/gravityGolf/`)**
  - [x] Spec reference: `docs/rave-explorer-design/minigames/14-gravity-golf.md`.
  - [x] 3-hole sci-fi mini-golf course (Straight Drive, Bank & Elevated Green, Chicane Gauntlet) with bank wall colliders, obstacles, and glowing cup targets.
  - [x] `throwableCubes` + `setThrowObserver` stroke counting, `2.0m` Lie Ring carry restriction, out-of-bounds `+1` penalty stroke recovery, and settle detection.

---

## Phase 4: Presentation, Main Menu & Practice Arena (4-Stage Transformation)

- [x] **Stage 1: Title & Main Menu (`src/ui/mainMenu.js`, `src/styles/menu.css`, `index.html`)**
  - [x] Layered `#main-menu` over a live 3D showcase camera (`updateMenuShowcaseCamera` in `src/game.js`) framing Rave on initial load (skipped only when `?world=` deep-link is used).
  - [x] Replaced `#world-select` dropdown with instant-launch Environment Cards for **Central Hub** (`hub`), **Practice Arena** (`arena`), and **Scrapyard Oasis** (`outpost`), hiding the retired `scifi` playground from the player-facing menu.
  - [x] Added live **Rave Status** pill and 6 district-colored **Core Tokens** pips synced with `src/minigames/progress.js`.
  - [x] Added direct Main Menu actions for **Enter Central Hub / Resume Session**, **Wave (`E`)**, **Controls (`H`)**, and **Tokens & Trials** (Hub Directory).
- [x] **Stage 2: HUD Declutter & Visual Control Symbols (`src/ui/hud.js`, `src/styles/hud.css`, `src/styles/controls.css`)**
  - [x] Replaced raw `State:` telemetry with a world-name badge, live status dot pill, compact metric chips (`.stat-chip[hidden]` cleanly collapsed), and bottom-right **Menu / Wave / Reset** icon pills.
  - [x] Upgraded `#controls-modal` into 4 categorized visual cards (**Movement & Traversal**, **Combat & Defense**, **Carry & Slingshot**, **World & Camera**) with sculpted keycaps and mouse-action badges.
  - [x] Preserved context-specific mini-game control hints (`controlsHint` / `touchHint` from `src/minigames/registry.js`) and lightweight `[T]` interaction prompts.
- [x] **Stage 3: Practice Arena Guided Tutorial (`src/worlds/arena/world.js`)**
  - [x] Repurposed `Arena Prototype` into **Practice Arena** (`Reset Practice`) with a live 5-step **Training Checklist** (`#tutorial-panel`).
  - [x] Tracked Double Jump (`Space × 2`), Dash Boost (`Q`), Grab & Throw (`G` / `R-Click` via `setThrowObserver`), Combat Move (`F` / `V` / `C` via `setCombatObserver`), and Beacon Core Deposit, with full cleanup on `unmount()`.
- [x] **Stage 4: Unified Splash, `Esc` Flow & Theme Polish (`src/game/input.js`, `src/minigames/manager.js`)**
  - [x] Upgraded `#loading` into a branded splash card with live load-progress bar transitioning smoothly into `#main-menu`.
  - [x] Wired `Esc` and **Menu** button to open/close `#main-menu` outside mini-games while preserving sub-modal isolation and mini-game pause/resume.
  - [x] Unified glass panels, typography, tabular numerals, and district accent colors across Main Menu, HUD, Kiosk, Portal, and Controls overlays.
