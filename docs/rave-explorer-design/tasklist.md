# Rave Explorer — Implementation Tasklist & Project TODO

**Last Updated:** 30 November 2026  
**Status:** In Progress — Hub & Shared Mini-Game Framework active  
**Design Reference:** [Central Hub & Mini-game Design](README.md) | [Phased Implementation Plan](implementation-plan.md)

---

## Progress Overview

| Phase / Component | Target | Status | Notes |
| :--- | :--- | :--- | :--- |
| **Phase 0: Agent Mandates & Architecture** | Codebase-wide | **COMPLETED** | Guidelines in `AGENTS.md` and specialized docs created |
| **Phase 1: Central Hub & Framework** | Hub + Lifecycle | **COMPLETED** | Atrium, portals, `manager.js`, `registry.js`, `progress.js`, step collision tuning |
| **Wave 1: Mini-games 01–03** | Core Mechanics | **PENDING** | Skybound (Parkour), Catapult (Slingshot), The Vault (Escape) |
| **Wave 2: Mini-games 04–06** | Alternate Modes | **PENDING** | Overdrive (Runner), Deadeye (1st-person), Rampage (Combat) |
| **Phase 3: Polish & Cross-Device Parity** | Polish / Release | **PENDING** | Audio synthesis, touch controls, 60 FPS optimization |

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
  - [x] Rigging and animation technical spec created at `docs/rigging-and-animation.md`.
  - [x] 3D rendering, performance, and responsiveness guidelines created at `docs/rendering-and-performance.md`.
  - [x] Physics, world building, and asset discipline created at `docs/physics-and-world-building.md`.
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
- [ ] Spec reference: `docs/rave-explorer-design/minigames/01-skybound.md`.
- [ ] Static terrain platforms, ruins, and stone pillars with tight AABB colliders.
- [ ] Moving platforms with player momentum inheritance.
- [ ] Upward launch pads (vertical velocity impulse + thruster audio).
- [ ] Checkpoint volumes and fall-out reset plane.
- [ ] Finish ring with token award and fanfare.

### 02. Catapult (Slingshot Physics)
- [ ] Spec reference: `docs/rave-explorer-design/minigames/02-catapult.md`.
- [ ] Slingshot launch bay with 3D aiming trajectory arc and reticle.
- [ ] Projectile dispenser (light balls, heavy cubes, explosive canisters).
- [ ] Physics target structures (destructible barrels, wooden stacks, weighted targets).
- [ ] Bullseye ring scoring logic with multiplier zones.
- [ ] Shot counter (e.g., 5 shots) and target point evaluation.

### 03. The Vault (Escape Room & Puzzle)
- [ ] Spec reference: `docs/rave-explorer-design/minigames/03-the-vault.md`.
- [ ] Multi-chamber modular sci-fi security bunker.
- [ ] Pressure plates requiring heavy crate placement to hold down.
- [ ] Timed laser grid barriers (contact triggers reset to chamber entrance).
- [ ] Energy cell insertion sockets to restore power to blast doors.
- [ ] Interactive keypad modal (`src/ui.js`) for access code entry.
- [ ] Vault core room with final extraction token.

---

## Wave 2: Alternate Modes

### 04. Overdrive (Three-Lane Runner)
- [ ] Spec reference: `docs/rave-explorer-design/minigames/04-overdrive.md`.
- [ ] Continuous moving tunnel / speedway with fixed forward velocity.
- [ ] 3-lane snap locomotion (`A`/`D` or `Left`/`Right` swipe).
- [ ] Low barriers requiring `Space` jump / `Frontflip`.
- [ ] High laser gates requiring `Alt` / `X` slide / roll.
- [ ] Collectible energy sparks and speed boost pads.
- [ ] 60-second survival distance goal.

### 05. Deadeye (First-Person Target Gallery)
- [ ] Spec reference: `docs/rave-explorer-design/minigames/05-deadeye.md`.
- [ ] First-person camera lock on mounted energy cannon turret.
- [ ] Reticle free-aiming via mouse pointer lock or touch drag.
- [ ] Target rails with moving drone targets, stationary bullseyes, and penalty decoys.
- [ ] Energy bolt projectile shooting with muzzle flash and impact bursts.
- [ ] 45-second timer with accuracy rating and score thresholds.

### 06. Rampage (Destruction & Combo Arena)
- [ ] Spec reference: `docs/rave-explorer-design/minigames/06-rampage.md`.
- [ ] Enclosed warehouse arena packed with breakable props (crates, glass tanks, machines).
- [ ] Mecha combat combo integration (3-hit punches, spin kick, aerial ground slam).
- [ ] Prop destruction physics: particle debris and fracture impulses.
- [ ] Combo meter with score multiplier and timer extension.
- [ ] Destruction quota or time-attack score target.

---

## Phase 3: Global Audio, VFX & Release Polish

- [ ] **Synthesized Web Audio API Enhancement (`src/audio.js`)**
  - [ ] Footstep clinks calibrated to surface types (metal, stone, wood).
  - [ ] Thruster swoosh for double jumps, launch pads, and dashes.
  - [ ] Melodic robotic vox chirps on UI interaction and victory.
- [ ] **Cross-Device UI/UX & Responsive Calibration**
  - [ ] Comprehensive testing on mobile viewports (portrait and landscape).
  - [ ] Touch joystick and dedicated action buttons for all mini-game modes.
  - [ ] Safe-area padding adjustments for notched devices.
- [ ] **Performance & WebGL Memory Audit**
  - [ ] Verify < 150 draw calls per scene via mesh instancing.
  - [ ] Confirm zero memory leaks across 20 rapid world switches via DevTools heap snapshot.
  - [ ] Verify 60 FPS performance on standard laptop integrated GPUs.
