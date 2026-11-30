# Phased Implementation Plan & Asset Roadmap

**Date:** 30 November 2026  
**Scope:** Architecture rollout, asset availability audit, and step-by-step implementation order for the Rave Explorer Central Hub and the six selected mini-games.

---

## 1. Asset Audit & Inventory Findings

All required core 3D model assets specified across the design documents are **curated and git-tracked** under `assets/kits/` (organized via `src/worlds/assetPaths.js`, with original source packs preserved in gitignored `assets/external/`). No immediate external 3D model downloads are required to commence Wave 1 or Wave 2 development.

### Verified Existing Assets (`assets/kits/`)
- **Sci-Fi Architecture (`assets/kits/scifi_architecture/`):**
  - `door_frame_square.gltf`, `door_frame_square_blocked.gltf`, `door_metal.gltf`, `gate_lasers.gltf`, `gate_door.gltf` (Portals, blast doors, laser barriers)
  - `room_large.glb`, `room_large_variation.glb`, `room_small.glb`, `corridor.glb`, `corridor_corner.glb`, `corridor_wide.glb` (Modular rooms and hallways)
  - `platform_metal.gltf`, `platform_round.gltf`, `platform_ramp_2.gltf`, `platform_stairs_2.gltf` (Elevated decks & stairs)
- **Industrial (`assets/kits/industrial/`):**
  - `button_floor_square.glb`, `button_floor_square_small.glb`, `conveyor_stripe.glb`, `conveyor_stripe_corner.glb`, `piston_round.glb`, `robot_arm_a.glb`, `lever_single.glb` (Switches, transit, and hazards)
- **Sci-Fi Props & Destructibles (`assets/kits/scifi_props/`, `assets/kits/clutter/`):**
  - `prop_computer.gltf`, `prop_access_point.gltf`, `prop_item_holder.gltf`, `prop_keycard.gltf` (Kiosk, terminals, sockets, keycards)
  - `prop_chest.gltf`, `prop_locker.gltf`, `prop_shelves_wide_short.gltf` (Vault & hub props)
  - `prop_crate.gltf`, `prop_crate_large.gltf`, `prop_barrel.gltf`, `prop_barrel_closed.gltf`, `crate_closed.glb`, `barrel_steel.glb` (Physics props, destructibles)
  - Procedural throwable mini-cubes (already integrated in runtime)
- **Nature & Ruins (`assets/kits/nature_ruins/`):**
  - `bridge_wood.glb`, `bridge_stone.glb`, `platform_stone.glb`, `platform_grass.glb`, `platform_beach.glb`, `statue_obelisk.glb`, `statue_column.glb`, `statue_column_damaged.glb`, `statue_ring.glb`, `cliff_block_stone.glb` (Note: `Ultimate Modular Ruins Pack` in `assets/external/` only ships FBX/OBJ/Blend; Kenney Nature Kit + MegaKit Platforms supply all GLB/glTF pieces)
- **Robots & Decorative NPCs (`assets/kits/robots/`):**
  - `enemy_quadshell.gltf`, `enemy_eyedrone.gltf` (Hub decoration, drone hazards)
- **Character Asset:**
  - `assets/models/Rave_Rigged.glb` (62-bone armature, 17 baked animations)

### Procedural / UI Assets (Built in Code)
The following elements do not require model downloads and will be generated procedurally via Three.js meshes or HTML/CSS overlays:
- Hub entrance portal arches, emissive status strips, floating signage, and completion token pedestals.
- Skybound checkpoints, finish rings, moving platform slabs, and boundary fall planes.
- Catapult target rings, scoring plates, launch bay markers, and projectile dispensers.
- The Vault energy cells, receptacle sockets, and keypad DOM modal.
- Overdrive 3-lane floor markers, hazard beams, and countdown triggers.
- Deadeye mounted energy cannon, target rails, and HUD crosshair overlay.
- Rampage damage indicators, hit flashes, and floating score popups.

### Optional Future Asset Enhancements
- **Custom Audio (`assets/audio/`):** Currently sound is generated purely via Web Audio API chimes in `src/audio.js`. Dedicated sound clips (`.ogg`/`.mp3`) for countdowns, laser blasts, target impacts, and fanfare can be incorporated later.
- **Roll / Mantle Animation Clips:** Runtime logic currently handles roll and mantle states programmatically; dedicated custom animation clips can be baked in Blender if desired.

---

## 2. Phased Delivery Roadmap

The implementation is broken into two waves, following strict dependency chains to ensure every milestone yields a testable, playable demo.

```
+-------------------------------------------------------------------------+
| Step 0: Checkpoint & Code Audit                                         |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
| Step 1: Central Hub & Shared Mini-Game Framework                        |
| (hubWorld.js, manager.js, progress.js, registry.js)                     |
+-------------------------------------------------------------------------+
                                     |
         +---------------------------+---------------------------+
         |                                                       |
         v                                                       v
+----------------------------------+   +----------------------------------+
| WAVE 1: Core Mechanics Expansion |   | WAVE 2: Alternate Modes          |
+----------------------------------+   +----------------------------------+
| Step 2: 01 Skybound (Parkour)    |   | Step 5: 04 Overdrive (Runner)    |
| Step 3: 02 Catapult (Throwing)   |   | Step 6: 05 Deadeye (1st Person)  |
| Step 4: 03 The Vault (Escape)    |   | Step 7: 06 Rampage (Destruction) |
+----------------------------------+   +----------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
| Step 8: Integration, Calibration & Release Polish                       |
+-------------------------------------------------------------------------+
```

---

## 3. Detailed Step Breakdown

### Step 0: Checkpoint & Code Audit
- **Objective:** Preserve working state and inspect architecture.
- **Tasks:**
  - Create a git branch or commit point for the stable sandbox prototype.
  - Review `src/game.js`, `src/player.js`, `src/ui.js`, and `src/worlds/worldState.js` to ensure the new lifecycle hooks seamlessly into existing `mountEpoch` guards and collider cleanups.

### Step 1: Central Hub & Shared Mini-Game Lifecycle
- **Objective:** Build the hub environment and the lifecycle orchestrator required by all mini-games.
- **Architecture:**
  - `src/minigames/manager.js`: Mode state machine (`READY -> PLAYING -> PAUSED -> RESULT -> RETRY/HUB`), event listeners, and camera isolation.
  - `src/minigames/registry.js`: Game metadata, world factory loaders, and score rules.
  - `src/minigames/progress.js`: Local storage persistence for best times, high scores, and completion tokens.
  - `src/worlds/hubWorld.js`: Central atrium layout with 6 distinct color-coded portal entrances, `T` interaction triggers, kiosk display, and return spawn points.
- **Acceptance:** Rave can freely walk around the hub, approach portals, open prompt modals, and return safely without memory or collider leaks.

### Step 2: Mini-game 01 — Skybound (Wave 1)
- **Objective:** Implement the vertical parkour challenge.
- **Tasks:**
  - Greybox static platforms and climbing terraces calibrated to Rave's jump, double-jump, and dash reach.
  - Add sequential checkpoint triggers, kill/respawn plane, and active timer.
  - Implement moving platform support (applying platform delta translation to grounded player).
- **Acceptance:** Full course traversable from bottom to summit; falling respawns at the latest checkpoint; finish records elapsed time and awards completion token.

### Step 3: Mini-game 02 — Catapult (Wave 1)
- **Objective:** Implement precision projectile target shooting.
- **Tasks:**
  - Reuse `G` carry and existing right-mouse drag slingshot aiming with ballistic arc prediction.
  - Create validated projectile hit-detection events (preventing duplicate score on bounce).
  - Build three authored challenge layouts (open target, elevated target, target behind cover) with finite ammunition.
- **Acceptance:** Players can clear targets within projectile limits; canceling aim does not consume ammo; retry resets all targets and crates.

### Step 4: Mini-game 03 — The Vault (Wave 1)
- **Objective:** Implement the physical escape room puzzle.
- **Tasks:**
  - Extend contextual `T` interaction to support safe, controlled placement/insertion of carried objects (energy cells into sockets, heavy crate onto floor plate).
  - Implement formal puzzle state machine (`socketsPowered && plateDepressed && codeEntered => exitUnlocked`).
  - Terminal clue viewer and interactive keypad modal.
- **Acceptance:** Clues lead directly to the solution; improper placement gives clear feedback; door opens only upon full solution without softlocking.

### Step 5: Mini-game 04 — Overdrive (Wave 2)
- **Objective:** Implement the high-speed 3-lane escape runner.
- **Tasks:**
  - Create dedicated lane controller (A/D or arrows for lane switching, Space to jump, X to roll) and fixed trailing chase camera.
  - Authored finite track module with barriers, low clearance beams, and lane-blocking obstacles.
  - Three-hit shield system with invulnerability flashing and finish line trigger.
- **Acceptance:** Smooth lane transitions; camera and auto-run strictly terminate upon finish/pause/exit; free third-person orbit and controls restored cleanly on return to hub.

### Step 6: Mini-game 05 — Deadeye (Wave 2)
- **Objective:** Implement the stationary first-person target gallery.
- **Tasks:**
  - Console interaction toggling first-person mounted cannon view (hiding Rave model and disabling melee/locomotion inputs).
  - Pointer lock mouse aiming with bounded drag fallback; raycast shooting against static and moving targets.
  - 45-second timed round with hit/miss scoring and accuracy summary.
- **Acceptance:** Shooting does not trigger character combat attacks; Escape key exits safely; camera and player visibility restore properly upon return.

### Step 7: Mini-game 06 — Rampage (Wave 2)
- **Objective:** Implement timed environmental demolition.
- **Tasks:**
  - Populate recycling warehouse with tiered destructibles: fragile crates (punches), clustered targets (spin kick), reinforced shells (ground slam), and elevated targets (thrown props).
  - Hit flash visual effects, debris spawn, floating score numbers, and 60-second demolition countdown.
  - Score tabulation and high-score recording.
- **Acceptance:** All target tiers react correctly to designated attacks; attacks do not penetrate walls; full cleanup and reset upon retry.

### Step 8: Integration, Calibration & Release Polish
- **Objective:** System-wide stability, UI cohesion, and tuning.
- **Tasks:**
  - Stress test rapid hub-to-game switching, pause behavior, and tab focus loss.
  - Calibrate target scores and parkour platform gaps based on playtesting.
  - Update `README.md`, `worksummary.md`, and asset provenance records.
