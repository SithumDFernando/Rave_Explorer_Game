# Rave Explorer — Work Summary

## Standalone activation cradle and facility asset viewer (5 December 2026)

The first checklist asset, HR01, has an editable Blender collection at `assets/blender/facility/rave_activation_cradle.blend` and a standalone model at `assets/models/facility/rave_activation_cradle.glb`. The origin is floor-level, the Blender front faces −Y (+Z in Three.js), and the GLB contains named latch pivots and local collision box metadata. Its dimensions are a first pass based on Rave's measured height and the S01 close-ups. World placement, gameplay collision and any latch motion are pending.

The menu links to `asset-viewer.html` for orbit, preset views, dimensions and collision box overlays. Open it through the same local HTTP server as the game. Add standalone facility exports to `src/worlds/facilityAssets.js` so they appear in the selector, and bump the relevant URL versions after updates. The focused browser check uses `RAVE_QA_ASSET_VIEWER=1`.

## Detailed S03–S04 browser slice (5 December 2026)

The full facility route at `?world=facility-master` adds warm roof bays, an ochre overhead crane, a guarded conveyor, and three fixed manipulator arms in the industrial hall. The transit tunnel uses cool structural frames, rail sleepers, and amber walkway markers. The cargo lift has a textured deck, a status strip that moves with it, a lined shaft, and destination prompts for the checkpoint and garden levels.

The detail layer lives in `src/worlds/facilityMaster/industry.js`. Machinery registers static collision volumes. Lift trim uses the moving platform's existing collider. The focused browser test walks onto the factory catwalk, leaves and boards the lift at the checkpoint, rides the return trip, and continues through S08.

## Detailed S01–S02 browser slice (5 December 2026)

The `?world=facility-master` route now has an upright service cradle, lower access console, wall panels and vents, and warm ceiling fixtures leading through the dogleg. The atrium uses the concept anchor's cool overhead diffusers, backed galleries, tower collars, and bridge fascia. The balcony now uses a low panel and open rails across its existing collision volume so Rave and the camera can see more of the court.

The detail pass mounts from `src/worlds/facilityMaster/detail.js` over the master GLB. Repeated parts share geometries and materials. Solid additions register with the facility's collision and camera arrays, and the detail group releases its geometry and textures on exit. The focused browser test walks the detailed opening and the existing route through S08 with Rave.

## Full facility browser review (4 December 2026)

Open `?world=facility-master` to walk the textured S01–S08 assembly with Rave. Use **T** or the mobile **Use** button to open the S01 door, then follow the amber floor markers and objective prompts. Board the S04 lift and use it twice to reach the garden deck via the checkpoint. The exterior overlook is the end of the route. Sector lighting and floor markers are review aids.

The full assembly loads as one review asset using its 441 collision boxes. The existing facility vertical slice and Project Aurora keep their own routes. Run the focused browser test with `RAVE_QA_FACILITY_MASTER=1`. It exercises the route with the actual player controller and checks the door, lift, camera, reset, and late-load cleanup.

## Full facility Blender export (4 December 2026)

The dedicated production directory at `assets/blender/facility_master_v01/` now includes the complete `facility_master.glb`, a character scale review scene and render, and an export validation report. All 447 environment mesh names survived a fresh GLB import, textures are embedded, and 441 source collision volumes match the assembly. The visible Rave model measures approximately 1.35 m high in its imported rest pose. The scale render places the boots on the S01 floor and excludes the hidden glTF bone display guide from the measurement. Browser integration and character-sized traversal tests remain pending. Aurora is concurrently editing the shared runtime entry files, so this pass writes the full-facility assets in their dedicated production directory.

## Project Overview

**Rave Explorer** is a 3D character & browser-game prototype featuring **Rave**, a chibi humanoid mecha robot, built in **Blender 5.0** and rendered in the browser with **Three.js**.

---

## Project Aurora smaller facility draft (4 December 2026)

Built the first draft 3D model of the **Project Aurora** multi-story facility in Blender (`assets/blender/project_aurora_v0_draft.blend`) and exported it to `assets/models/Project_Aurora_Draft.glb` based on `assets/references/concept_art/Project Aurora (smaller version)/make_plans.py`, `Project Aurora Facility Cutaway.png`, and V01 material/style sheets.

- **World & Runtime Integration (`?world=aurora` & Main Menu card)**: Added `src/worlds/aurora/` (`config.js`, `colliders.js`, `inspector.js`, `world.js`), registered in `src/game/worldSwitch.js` and `index.html` (`src/game.js?v=81`).
- **Two Modes (`Explore (Rave)` / `Free Orbit`) & Auto-Cutaway**: Scaled the facility `1.5×` (`90 × 60 m`) for spacious third-person traversal and camera clearance. Added `undersideClearance` ramp support in `src/physics/collisions.js` so Rave can walk underneath open stairs (`Stair A` & `Stair B`), auto-generated exact world-space `Box3` colliders for every solid and glass mesh in `assets/models/Project_Aurora_Draft.glb`, enabled Free Orbit panning (`enablePan`), and restricted Explore camera occlusion to currently visible vertical walls so the camera stays inside Rave's room without ceiling snapping. Pressing `[Tab]` or using the top-right **Project Aurora Inspector** switches between **Explore (Rave)** and **Free Orbit** with layer cutaway checkboxes (`Roof & Facade`, `L02 Upper Floor`, `L01 Ground Floor`, `B01 Basement`), `Open All` / `Close All` doors, 8 area camera presets, and **Move Rave to Selected Area** teleportation.

---

## Facility greybox (4 December 2026)

### S02 atrium and S03 freight threshold

Follow the amber markers east from the first overlook, down the protected stair and across the lower court to **S03 Freight**. The landing and stair descend eight game units. The route ends at a closed freight shutter after a blind turn. The production hall lies beyond this boundary.

S02 follows the V01 atrium anchor in `assets/references/concept_art/v01/S02_central_atrium/`. A structural pier and overhead bridge divide the view, with three levels of backed gallery bays, cool enclosed roof diffusers and amber service fixtures. The S03 approach uses the industrial anchor's ochre service steel and warmer task lights.

The facility now builds S01, S02 and the S03 threshold as independently owned sectors. It preloads S02 in the link and S03 during the descent. Returning to S01 or descending into the court releases geometry, textures and collision entries for sectors that leave range. Separate load and unload thresholds prevent repeated rebuilds on the boundary. The S01 access door keeps its state in memory across rebuilds until Reset or world exit. The browser suite checks the walk down and back, recovery and stable resource counts across repeated sector transitions.

The S01 art pass uses the V01 anchor, reverse and pod close-up in `assets/references/concept_art/v01/S01_activation_chamber/`. The browser builds a reusable wall kit, tiled composite floor, equipment rack, chamfered upright cradle, cyan console and warm ceiling fixtures. The chamber finish runs into the entry corridor before the cooler atrium approach. The reference cradle's wall placement is adapted to the right-hand gameplay position so the spawn, camera boom and path to the console still fit. Surface textures are generated locally at mount and disposed on exit.

Open `?world=facility` on the local game server. Follow the amber floor marks to the left console and press **T** or tap **Use**. Follow the cyan lines through the two bends to the white rectangle on the first atrium balcony. The objective changes to **Atrium reached** and the route stays open in both directions. Walk up to the rail to see the low bridge. The Hub remains the default.

- `src/worlds/facility/layout.js` holds the V01 floor intervals and structural bounds. The room, passage and protected overlook share one mount, instanced boxes and explicit support. The tower, bridge and galleries are scenery beyond the screens.
- The door slides for 0.9 seconds. Its camera meshes move with the leaves, and a single blocker stays until the opening clears. Reset closes it and restores the initial objective. Fall recovery returns Rave and the camera to spawn without removing access. Nothing is saved.
- Facility camera clearance runs after normal follow and menu positioning. Repeated world switches also exposed retained Hub textures. The Hub now owns the shadow material for its two loaded props and disposes the bot's skeleton on exit.
- `tests/e2e-browser.py` covers the keyboard round trip, touch Use, door timing, recovery, containment, viewport changes, progress isolation and repeated Hub switches. Set `RAVE_QA_SCREENSHOTS` to an existing output directory to capture the route.

## Rave shape rebuild checkpoints

The [sculpted candidate](Rave%20Rebuild/shape-transformation.md#sculpted-candidate-review) is playable at `/shape-test/` and promoted to the main game as `assets/models/Rave_Rebuilt_V1.glb` (loaded by default in `src/player/model.js` with `createBootGrounding` active in `src/game.js`). Checkpoints 22–34 cover the replacement armor, curved rear helmet, and the revised weathering and cavity bake. The separate GLB is 4.86 MB with 27,634 triangles and 68 clips. The preview uses standard external world lighting with boot grounding. Side Kick still needs clearance work.

The clean and textured GLBs are the playable comparison models. Checkpoints 15–21 are local Blender studies. The user approved the direction and described the resemblance as still below expectations. Use the studies to isolate what works, then take a reference-led geometry pass with Astra. The [shape transformation plan](Rave%20Rebuild/shape-transformation.md) has matched measurements and individual modeling targets.

| Checkpoint | Progress to carry forward | Rework for the reference match |
| --- | --- | --- |
| 15 — Chest and shoulders | More torso depth and rigid yellow clavicle bridges | Sculpt the bridge and pauldron transitions as a continuous armor silhouette. The first pass read as a slight change. |
| 16 — Layered torso and pelvis | Angled ribs, vent, rear service panel, dark waist and tapered hip guard | Fit the undercut, side pods and rear cover against the original's profile. Blend their forms into the main chest mass. Tighten the hip outline where the side panels meet the thigh sockets. |
| 17 — Knees, calves and boots | Raised greaves, rear plates and a much larger footprint | Integrate the add-on panels into a flared calf shell. Refine toe and heel shapes against the original and check foot-to-foot and floor clearance over full cycles. |
| 18 — Helmet crown | Recognizable raised cross and center hub | Refit the rails into the dome, taper the crest ends and refine the hub and seam depth from matched top and oblique views. Keep this checkpoint as the current crown study. |
| 19 — Chin guard | Wider lower frame with more forward projection and its original indicator | Extend that depth into the cheek posts and inner bezel. Refine the rear helmet panel and check the display from oblique angles with the whole expression set. |
| 20 — Visor side rails | Head-weighted cheek rails with a machined inner bevel | Blend the rail ends into the brow and chin and match the casing thickness to the original. Verify the visor expressions after finalizing the frame. |
| 21 — Visor brow | Shallow chamfered hood across the tops of the side rails | Refine the brow-to-cheek seams and check the display at oblique angles with the complete expression set. |

Review geometry in matched gray front, side, rear and top views before rebaking. Validate rig clearances and browser expressions, then verify the separate GLB against the 5 MB target. Existing Blender renders show static comparisons and selected poses.

---

## Main Menu, HUD Overhaul & Practice Arena Tutorial (2 December 2026)

- Added a **Main Menu & Branded Loading Splash** (`src/ui/mainMenu.js`, `src/styles/menu.css`, `index.html`) layered over a live 3D showcase camera (`src/game.js`), featuring:
  - Live Rave status pill and 6 district-colored Core Token progress pips synced with `src/minigames/progress.js`.
  - Direct **Wave (E)** emote trigger, **Controls (H)** modal, and **Tokens & Trials** directory access right from the menu.
  - Instant environment selection cards for **Central Hub** (`hub`), **Practice Arena** (`arena`), and **Scrapyard Oasis** (`outpost`), while hiding the retired `scifi` playground from the player-facing menu.
- Decluttered the gameplay HUD (`src/ui/hud.js`, `src/styles/hud.css`, `src/styles/controls.css`):
  - Replaced the debug `State:` telemetry and `<select id="world-select">` dropdown with a world-name badge, compact live status pill, metric chips, and bottom-right **Menu / Wave / Reset** icon pills.
  - Redesigned `#controls-modal` into 4 categorized visual cards (**Movement & Traversal**, **Combat & Defense**, **Carry & Slingshot**, **World & Camera**) with sculpted keycaps and mouse-action badges.
  - Wired `Esc` (`src/game/input.js`, `src/minigames/manager.js`) to open/close the Main Menu outside mini-games while preserving sub-modal and mini-game pause isolation.
- Repurposed **Arena Prototype** (`src/worlds/arena/world.js`) into **Practice Arena**, adding a 5-step **Training Checklist** (`#tutorial-panel`) tracking Double Jump, Dash Boost, Grab & Throw (`setThrowObserver`), Combat Move (`setCombatObserver`), and Beacon Core Deposit.

---

## Optional Mini-Games: Bonus Arcade (1 December 2026)

- Added **Bonus Arcade (Optional)** support in `src/minigames/registry.js`, `src/ui/minigameDialogs.js`, and `src/styles/dialogs.css` so optional mini-games launch directly from the Hub Directory Kiosk without modifying the 6-portal Central Hub layout or `Tokens: X / 6` counter.
- Implemented **Floor Is Lava** (`src/minigames/floorIsLava/config.js`, `arena.js`, `world.js`): a 5×5 disappearing tile grid over an emissive lava floor with perimeter wall colliders, 3.0s grace period, 8 deterministic escalating wave patterns, warning shudder/flash states synced with dynamic `boxColliders` add/remove, bonus heat-shield orbs, and 45s survival win / lava-fall loss handling.
- Implemented **Gravity Ball** (`src/minigames/gravityBall/config.js`, `court.js`, `world.js`): a brightened neon sports court with stadium fill lights, 3 elevated hoops (100 / 200 / 300 pts) with solid backboard colliders, energy basketball slingshot throwing via `setThrowObserver`, downward hoop-plane crossing detection, immediate win on reaching `200+` pts (within 10 shots), automatic ball return to the dispenser pad, and full `scene` cleanup on exit to Hub.
- Implemented **Ghost Protocol** (`src/minigames/ghostProtocol/config.js`, `warehouse.js`, `world.js`): a dark-blue stealth warehouse featuring tall cover blocks that physically collide and occlude scanner raycasts, 2 patrolling EyeDrones (`enemy_eyedrone.gltf`) and 2 sweeping fixed security cameras with matched 3D additive scanner cones, a hysteresis detection meter, a Security Override Terminal (`prop_computer.gltf`) that disables cameras for 8s, 2 grabbable Energy Cells, an Extraction Pad, and alarm-triggered reset of unextracted cells and player position.
- Implemented **Beat Circuit** (`src/minigames/beatCircuit/config.js`, `arena.js`, `world.js`): a purple arcade rhythm grid with 4 directional floor pads, shrinking approach timing rings, pulsing beat pillars (`prop_light_wide.gltf`), a 90 BPM synchronized 20-cue chart with 3-beat countdown, Web Audio metronome cues, Perfect (`±140ms`) / Good (`±280ms`) step-entry scoring, and `900+` pt pass threshold.
- Implemented **Gravity Golf** (`src/minigames/gravityGolf/config.js`, `course.js`, `world.js`): a 3-hole physics mini-golf course (Straight Drive, Bank & Elevated Green, Chicane Gauntlet) reusing `throwableCubes` and `setThrowObserver` slingshot throws, with a `2.0m` Lie Ring carry guard, out-of-bounds `+1` penalty stroke recovery, settle detection, and cup capture.

---

## Phase 3 release polish (1 December 2026)

- Fixed a Rampage control lock when attacking during a ledge climb. The climb now finishes without starting a ground slam, and an interrupted slam impact releases its movement lock.

- Added an analog touch joystick, camera drag and pinch, and controls that vary by mini-game. Catapult supports drag-and-release slingshot aiming with separate arc buttons. Overdrive has dedicated lane, jump, and roll buttons alongside swipes. Deadeye has independent drag aim and Fire.
- Synthesized surface footsteps, thrusters, jump cues, and robotic chirps through Web Audio. The contact used by the player controller determines the footstep material.
- Batched hub curbs, pillars, and trims with instancing and kept their collision proxies. Particle bursts share an instance buffer and transient effects are cleared when changing worlds.
- Added tests for focus loss, load failure recovery, portal return positions, sampled draw calls, rapid world switching, and touch input in portrait and landscape. Run `python tests/e2e-browser.py` for the software renderer or set `RAVE_QA_HARDWARE=1` to measure frame times and report the WebGL adapter. Set `RAVE_QA_HEAP_SNAPSHOTS` to an existing output directory to save DevTools snapshots before and after 20 switches.
- Warming the hub and six mini-games on Radeon 780M integrated graphics kept sampled frame intervals within the 60 FPS budget at 1440×900. The legacy Sci-Fi Playground sometimes stalled while loading assets, outside the steady frame measurements.

---

## Repository Structure

```text
Rave_explorer/
├── index.html                  # HTML entry point, HUD markup, importmap
├── README.md                   # Concise project overview and quick start
├── AGENTS.md                   # AI agent rules, storyline transition scope & doc pointers
├── .gitignore                  # Git ignore rules for Blender backups, external kits, checkpoints
├── low-poly/, rebuilt/, shape-test/, texture-test/
│                               # Model preview routes loading Practice Arena variants
├── src/
│   ├── game.js, game/          # Boot, loop, input, interactions, follow camera & world switching
│   ├── player.js, player/      # Rave model loader, rig, animation, combat, carrying, slingshot, visor
│   ├── physics/                # Collision resolution, constants and dynamic prop physics
│   ├── scene.js, audio.js, effects.js
│   ├── ui.js, ui/              # HUD, main menu, modals, touch controls & Vault keypad
│   ├── style.css, styles/      # Ordered CSS modules
│   ├── worlds/                 # worldState.js, assetPaths.js & hub/arena/scifi/outpost worlds
│   └── minigames/              # manager.js, registry.js, progress.js, resources.js & 14 mini-games
├── tests/
│   ├── module-integrity.test.mjs  # Static ESM graph, export, CSS, asset & doc compliance tests
│   └── e2e-browser.py             # Headless Chromium E2E & performance verification suite
├── assets/
│   ├── README.md               # Asset inventory, tracked vs ignored paths & character GLB mapping
│   ├── blender/                # rave_v0.blend, archive/, scripts/fix_wave.py & ignored checkpoints/
│   ├── kits/                   # Curated git-tracked CC0/Standard kits (172 files) + PROVENANCE.md
│   ├── models/                 # Rave_Rebuilt_V1.glb (default), Rave_Rigged.glb & 4 preview GLBs
│   ├── raw/                    # Rave_T_Pose.glb (original unrigged mesh)
│   ├── references/             # rave/ (19 character refs) & concept_art/v01/ (21 drafts + MANIFEST)
│   └── external/               # Gitignored raw source asset packs
└── docs/
    ├── README.md               # Documentation index across specs, storyline, rebuild & mini-games
    ├── spec/                   # Technical standards (rigging, rendering, physics, runtime architecture)
    ├── narrative/              # Storyline campaign design, sector briefs & world_architecture_v01/
    ├── Rave Rebuild/           # Character shape transformation, expressions & body language logs
    ├── rave-explorer-design/   # Central Hub & 14 mini-game specs, implementation plan & tasklist
    ├── archive/                # Completed historical plans (main-menu-transition.md)
    ├── worksummary.md          # Detailed technical changelog & rig export history
    ├── fixes.md                # Active visual defects & technical debt tracker
    └── improvements.md         # Remaining polish & gameplay enhancement roadmap
```

---

## 1. Character Mesh & Rigging (`assets/blender/rave_v0.blend`)

- **Mesh Preparation (`Mesh_0`)**:
  - Grounded so the bottom of the feet sit at `Z = 0.0` and centered on `X = 0.0` (`1.90 m` wide, `1.33 m` tall, facing `-Y`).
  - Single-material PBR setup (`Material_0` with 2048×2048 base color, ORM, and normal maps).
- **Armature (`Rave_Rig` — 62 bones total)**:
  - **54 Deform Bones**:
    - Core: `Root`, `Pelvis`, `Spine`, `Chest`, `Neck`, `Head`
    - Ear Flaps: `EarFlap.L`, `EarFlap.R` — constrained with `SingleAxis_Pitch` (`LIMIT_ROTATION` in `LOCAL` space locking `Y` and `Z` to `0°`, rotating only around `X`), with a **30° backwards** rest pose baked into the mesh and skeleton.
    - Arms & Full Fingers (`.L` / `.R`): `Clavicle`, `UpperArm`, `Forearm`, `Hand`, plus 3 phalanges each for `Thumb`, `Index`, `Middle`, `Ring`, and `Pinky`.
    - Legs & Feet (`.L` / `.R`): `Thigh`, `Shin`, `Foot`, `Toe`.
  - **8 Non-Deforming IK/Pole Controls** (`use_deform = False`): `IK_Hand.L/.R`, `Pole_Elbow.L/.R`, `IK_Foot.L/.R`, `Pole_Knee.L/.R` (excluded on glTF export via `export_def_bones=True`).
- **Skinning**:
  - Bound with Automatic Weights and cleaned up so `0` vertices remain unweighted.

---

## 2. Animations (`assets/models/Rave_Rigged.glb`)

Exported via glTF 2.0 (`export_animation_mode='ACTIONS'`, `export_def_bones=True`, `export_bake_animation=True`) so each action bakes cleanly without NLA track bleed:

| Action                   | Frames (24 fps)      | Description                                                                                                                                                                         |
| :----------------------- | :------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`Idle`**               | `1–61` (2.5 s loop)  | Natural standing posture with arms at sides, inward-facing palms, relaxed curled fingers, subtle breathing bob, gentle head look, and soft ear-flap motion.                         |
| **`Walk`**               | `1–25` (1.0 s loop)  | Human-like stride with opposite forward/backward arm swing, natural forward elbow flexion, knee flexion, heel-to-toe foot pitch, pelvis bounce, and torso counter-twist.            |
| **`Run`**                | `1–17` (0.67 s loop) | Athletic sprint cycle with opposite arm/leg swing, forward elbow flexion (+X), high knee drive, straight forward reach, double-bounce pelvis, and aerodynamic swept-back ear flaps. |
| **`Jump_Start`**         | `1–7` (0.25 s)       | Anticipation crouch into explosive upward launch with forward-flung arms and lead knee drive.                                                                                       |
| **`Jump_Air`**           | `1–17` (0.67 s loop) | Hero mid-air tuck with high front knee, forward bent elbows, and fluttering ear flaps.                                                                                              |
| **`Jump_Land`**          | `1–9` (0.33 s)       | Landing squash absorption and smooth recovery to `Idle`.                                                                                                                            |
| **`Dash`**               | `1–13` (0.50 s)      | High-speed forward lunge burst with arms tucked along hips and ear flaps pinned back.                                                                                               |
| **`Wave`**               | `1–49` (2.0 s)       | Arm-only friendly wave (left arm raises to head height with open fingers waving side-to-side; legs, hips, torso, and right arm remain still).                                       |
| **`Victory`**            | `1–49` (2.0 s)       | Celebratory anticipation crouch into joyful hop with dual-arm fist pump, perked ear flaps, second bounce pump, and smooth return to `Idle`.                                         |
| **`Punch_1`**            | `1–11` (0.42 s)      | Fast Left Jab with torso twist, pronated fist, and right hand guard (upper-body masked).                                                                                            |
| **`Punch_2`**            | `1–13` (0.50 s)      | Hard Right Cross with counter-twist and left hand guard (upper-body masked).                                                                                                        |
| **`Punch_3`**            | `1–17` (0.67 s)      | Heavy Upward Shoryuken / Uppercut finisher with skyward drive (upper-body masked).                                                                                                  |
| **`Spin_Kick`**          | `1–19` (0.75 s)      | Full-body 360° spinning roundhouse leg sweep with radial knockback.                                                                                                                 |
| **`Ground_Slam_Dive`**   | `1–9` (0.33 s loop)  | Aerodynamic downward dive with both fists aimed at the floor.                                                                                                                       |
| **`Ground_Slam_Impact`** | `1–13` (0.50 s)      | Deep superhero crouch smashing both fists into the floor with recovery.                                                                                                             |
| **`Guard`**              | `1–13` (0.50 s loop) | Crossed-forearm defensive stance projecting a hexagonal cyan energy barrier (upper-body masked).                                                                                    |
| **`Frontflip`**          | `1–15` (0.58 s)      | Tucked 360° forward somersault for double jump with cyan thruster ring.                                                                                                             |

---

## 3. Browser Game Prototype (`index.html`, `style.css`, `main.js`)

- **Rendering & Arena**: Three.js (`v0.170.0` via ES module importmap), soft shadows, ACES Filmic tone mapping, circular workshop floor with grid, perimeter pillars, elevated sci-fi platforms, floating metal pads, a sloped ramp, crate obstacles, and a Central Deposit Beacon.
- **Collision & Platforming Physics**: AABB horizontal & vertical box collision plus sloped ramp interpolation (`getSupportHeight` and `resolveHorizontalCollisions`), allowing Rave to run up ramps, jump onto multi-tier platforms, and bonk ceilings.
- **Character Controller & Locomotion State Machine**:
  - `W A S D` / Arrow keys for camera-relative movement with smooth quaternion slerp rotation.
  - `Shift` to run (switches dynamically between `Walk` and `Run` at `4.6 m/s`).
  - `Space` to jump (`Jump_Start` → `Jump_Air` → `Jump_Land` with `6.8 m/s` launch velocity, `-18.0 m/s²` gravity, and air steering).
  - `Q` to dash (`8.5 m/s` directional burst for 0.36 s with 0.75 s cooldown).
  - `E` (or **Wave** button) to trigger `Wave` emote when grounded.
  - **Phase 3C Mecha Combat**:
    - `F` / `Left-Click`: Chained 3-Hit Punch Combo (`Punch_1` → `Punch_2` → `Punch_3`) layered via `upperMixer` bone masking so Rave can punch while walking or running.
    - `Shift+F` / `V`: 360° `Spin_Kick` with radial shockwave and knockback against physics crates.
    - `C` / `F` (while mid-air): `Ground_Slam_Dive` → `Ground_Slam_Impact` with camera shake, radial shockwave ring, and physics crate impulse.
    - Hold `B` / `Right-Click`: `Guard` stance with pulsing translucent cyan hexagonal energy shield.
  - **Phase 3B Advanced Mobility & Acrobatics**:
    - `Alt` / `X`: `Dodge_Roll` (`7.2 m/s` forward 360° somersault burst over `0.45 s` with `0.85 s` cooldown and dust burst).
    - `Space` (moving at chest-high ledge): `Mantle` / ledge vault smoothly lifting Rave onto elevated platforms/crates.
  - **Phase 3D Dynamic Object Manipulation & Throwing**:
    - `G` (near object): Grab light mini-cubes into `handRSocket` (`Hand.R`, full speed) or heavy physics crates into `chestSocket` (dual-arm carry pose, `0.72x` speed).
    - `G` / `Left-Click` (while holding): Throw with camera-aimed 3D gravity arc, real-time dashed trajectory preview line, platform/floor bounce physics, and synthesized throw SFX.
  - Mouse drag / scroll via `OrbitControls` following Rave smoothly.
- **Gameplay Loop, VFX & Audio**:
  - 5 Energy Cores placed across elevated platforms, floating pads, and tower decks.
  - Collecting cores triggers golden particle bursts and synthesized Web Audio API pickup chimes.
  - Returning carried cores to the Central Deposit Beacon triggers cyan/gold particle bursts, deposit chimes, and upon depositing all 5 cores, triggers the `Victory` animation, victory fanfare, and HUD banner (with **Reset Cores** to replay).

---

## 4. Multi-World Architecture & Sci-Fi Asset Exploration Playground

- **World Switcher (`src/worlds/worldState.js`, `src/worlds/arenaWorld.js`, `src/worlds/scifiPlayground.js`)**:
  - Preserved the original circular platforming arena in `src/worlds/arenaWorld.js` and added a HUD **World Selector** (`#world-select`) to switch dynamically between **Arena Prototype** and **Sci-Fi Playground** without modifying `assets/models/Rave_Rigged.glb`.
  - Routed world colliders, dynamic physics props, interactables, and indoor camera-wall raycast clamping through `src/worlds/worldState.js`.
- **Sci-Fi Playground (`src/worlds/scifiPlayground.js`, `assets/kits/`)**:
  - **Modular Architecture**: Kenney Modular Space Kit (`room_large.glb`, `corridor.glb`, `corridor_end.glb`) with AABB wall/floor colliders and capped unused doorways (`door_frame_square_blocked.gltf`).
  - **Environmental Props**: Quaternius Sci-Fi Essentials & Modular SciFi MegaKit (`prop_desk_medium.gltf`, `prop_chair.gltf`, `prop_crate.gltf`, `prop_crate_large.gltf`, `prop_barrel.gltf`, `prop_locker.gltf`, `prop_shelves_wide_short.gltf`, `prop_chest.gltf`, `prop_fan_small.gltf`, `prop_light_floor.gltf`).
  - **Interactive Mechanical Door**: `door_frame_square.gltf` + dual sliding `door_metal.gltf` leaves at the room-to-corridor threshold (`T` to toggle), dynamically enabling/disabling its blocking AABB collider.
  - **Interactive Computer Terminal**: `prop_computer.gltf` (`T` to open `#terminal-modal` with facility diagnostics and remote door override).
  - **Friendly Robot NPC & Patrolling Drone**: Quaternius `enemy_quadshell.gltf` (cyan-accented friendly companion with `Idle`/`Look`, proximity facing, and `T` greeting) and `enemy_eyedrone.gltf` (animated waypoint patrol through the corridor and main room with scanner spotlight).
- **World 3 — Scrapyard Oasis (`src/worlds/outpostWorld.js`, `assets/kits/`)**:
  - Open-air mashup valley combining **Kenney Nature Kit** (`bridge_wood.glb`, `bridge_stone.glb`, `tent_detailed_open.glb`, `campfire_stones.glb`, `tree_oak.glb`, `tree_pine_tall_a.glb`, `platform_*`, `statue_obelisk.glb`), **Kenney Conveyor / Industrial Kit** (`conveyor_long_sides.glb`, `robot_arm_a.glb`, `piston_round.glb`, `crane.glb`, `lever_single.glb`, `button_floor_square.glb`), **Simulator Kits Sampler** (Gas Station, Factory, Apartment, Store `.glb` props), and lightweight Quaternius sci-fi props (`prop_computer.gltf`, `prop_chest.gltf`, `prop_light_floor.gltf`, `prop_barrel_closed.gltf`).
  - Interactive campfire toggle, conveyor power lever, floor surge button, cash register chime, and animated moving conveyor packages/robot arm/piston; selectable via `#world-select` or `?world=outpost`.
- **3D Angry Birds Slingshot Throwing (`src/player.js`, `src/game.js`, `src/style.css`, `index.html`)**:
  - **POV-Locked Slingshot Drag**: `Left-Click` drag and `Scroll` always remain free to orbit/zoom the camera while carrying an object. Holding & dragging `Right-Click` while carrying freezes `OrbitControls` so the screen POV stays unchanged while pulling back controls throw force (`throwPower` `0.20` → `1.0`, `7.0–19.0 m/s` light / `5.2–13.5 m/s` heavy) and steering direction; scrolling while aiming adjusts launch pitch (`6°`–`64°`), and releasing throws (or cancels if dragged `< 12 px`). Empty-handed `Right-Click` still activates the Energy Shield.
  - **Strict Front-180° FOV Constraint**: Throw direction is computed from Rave's own facing vector (`+Z` local) and clamped to `[-90°, +90°]`, preventing Rave from ever throwing backwards regardless of camera angle.
  - **Angry Birds Trajectory Beads & Reticle**: Replaced the basic line with a 40-point obstacle-aware ballistic arc (`testArcCollision` against floor, `boxColliders`, `cylinderColliders`, `rampColliders`, and dynamic crates/cubes), 16 glowing trajectory beads, a 3D slingshot pullback tension line, and an impact-normal landing reticle (`aimReticle`).
- **World Switching & Object Isolation Fix (`src/worlds/worldState.js`, `src/worlds/scifiPlayground.js`, `src/worlds/outpostWorld.js`)**:
  - Updated `clearWorldArrays()` to detach every dynamic object in `physicsCrates` and `throwableCubes` from its parent (including thrown props reparented directly to `scene`), preventing objects from leaking into subsequent worlds without colliders.
  - Added `mountEpoch` guards to `loadExternalAssets` and `spawnDynamicGLB` in `src/worlds/scifiPlayground.js` and `src/worlds/outpostWorld.js` so in-flight async `.glb`/`.gltf` loads cannot inject stale meshes or colliders after rapid world switches.
- **Module Decoupling Refactor (`src/ui.js`, `src/player.js`, `src/game.js`, `src/worlds/*.js`, `index.html`)**:
  - Extracted `src/ui.js` to encapsulate all DOM/HUD/modal/toast/loading access, removing direct DOM manipulation from `src/player.js` and the world modules (`src/worlds/arenaWorld.js`, `src/worlds/scifiPlayground.js`, `src/worlds/outpostWorld.js`) and eliminating duplicated toast timers.
  - Encapsulated player locomotion, physics, combat decay, dynamic object simulation (`updatePlayer`, `updateDynamicObjects`), and `resetPlayer` inside `src/player.js`, removing 21 exported setter functions and reducing `src/game.js` to a thin world/input/camera orchestrator.
  - Decoupled `src/game.js` from `scifiPlayground.js` terminal internals by passing the door-toggle handler into `ui.openTerminalModal()`.
- **Agent Guidelines & Documentation Modularization (`AGENTS.md`, `docs/`)**:
  - Refactored `AGENTS.md` into a high-priority constitution emphasizing binding agent rules (mandatory object colliders/physics, 3D rendering error reduction, asset reusability, decoupled architecture, accurate biomechanics, missing asset/tooling escalation, cross-device responsiveness, memory hygiene, multi-sensory game feel, cache busting).
  - Extracted detailed specifications into modular technical documentation:
    - `docs/spec/rigging-and-animation.md`: 62-bone armature hierarchy, bone constraints, neutral posture rules, 17-action animation catalog, and Blender export script.
    - `docs/spec/rendering-and-performance.md`: Anti-Z-fighting, shadow bias calibration, alpha sorting, viewport resize, mobile UI responsiveness, and GPU memory disposal.
    - `docs/spec/physics-and-world-building.md`: Collision registries, dynamic physics props, CC0 modular kits, instancing, and asset gap escalation protocol.
- **Central Hub, Mini-Game Lifecycle Framework & Step-Up Physics (`src/worlds/hubWorld.js`, `src/minigames/`, `src/player.js`)**:
  - Added **Central Hub** (`src/worlds/hubWorld.js`) as the default spawn atrium featuring a raised central dais, `prop_computer.gltf` Progress Kiosk, decorative `enemy_quadshell.gltf`, 6 color-coded portals (`Skybound`, `Catapult`, `The Vault`, `Overdrive`, `Deadeye`, `Rampage`) with motif props and `[T]` prompts, while preserving all 3 existing sandbox worlds in `#world-select`.
  - Built shared mini-game infrastructure (`src/minigames/manager.js`, `registry.js`, `progress.js`) and HUD modals (`#portal-modal`, `#kiosk-modal`, `#pause-modal`, `#result-modal`) with `localStorage` persistence.
  - Added `MAX_STEP_HEIGHT = 0.34` (~1/3 unit) and `cylinderColliders` support height resolution in `src/player.js` so Rave smoothly steps onto and off low platforms and circular daises without jumping.
- **Curated Asset Kits & Dependency Refactor (`assets/kits/`, `src/worlds/assetPaths.js`)**:
  - Copied 112 reusable `.glb`/`.gltf` assets (171 total files, ~68 MB) from gitignored `assets/external/` into a git-tracked, `snake_case` structure under `assets/kits/` (`scifi_architecture/`, `industrial/`, `scifi_props/`, `robots/`, `nature_ruins/`, `clutter/`, `textures/`, `licenses/`, and `PROVENANCE.md`) while keeping `assets/external/` intact.
  - Normalized all `.gltf` buffer `.bin` URIs and shared `../textures/` image URIs to eliminate `setResourcePath` `.bin` 404 failures, replaced 4 unoptimized ~95 MB meshes in `outpostWorld.js` with lightweight Quaternius equivalents, and centralized kit paths in `src/worlds/assetPaths.js`.
- **Wave 1 Mini-Game 01 — Skybound (`src/minigames/skyboundWorld.js`, `src/player.js`, `src/scene.js`, `src/audio.js`, `src/ui.js`)**:
  - Implemented the **Skybound** vertical parkour course featuring a safe practice deck, timed Start Gate, 5 sequential checkpoints, 2 upward launch pads (`launchPlayer`), 2 moving platforms with grounded player displacement carry, 2 optional advanced shortcuts, 6 collectible Sky Shards, a fall-out reset plane, `assets/kits/nature_ruins/` ruins props with tight colliders, and a Summit Finish Ring awarding the Skybound completion token.
  - Extended `src/player.js` (`baseFloorY` void support, `launchPlayer`), `src/scene.js` (`camera.far = 250`, `setAtmosphere` / `resetAtmosphere`, shadow frustum calibration), `src/audio.js` (`launch`, `checkpoint`, `fall` chimes), and `src/ui.js` (dynamic HUD stat labels).
- **Wave 1 Mini-Game 02 — Catapult (`src/minigames/catapultWorld.js`, `src/player.js`, `src/minigames/manager.js`, `src/audio.js`)**:
  - Implemented the **Catapult** 3D slingshot proving range featuring an orange industrial launch bay, 3 projectile dispenser types (fast Energy Orb, Heavy Impact Crate, AOE Blast Canister), 3 authored target layouts (_Open Proving Range_, _Elevated Towers_, _Armored Cover_) with 5 shots per layout, bullseye ring multiplier scoring (`100` / `200` / `350` pts + spare shot bonus), destructible crate/barrel stacks, swept segment collision checks preventing bounce double-scoring, and `setThrowObserver` / `locked` ammo hooks in `src/player.js`.
- **Wave 1 Mini-Game 03 — The Vault & Stuck Key Prevention (`src/minigames/vaultWorld.js`, `src/game.js`, `src/player.js`, `src/ui.js`, `src/audio.js`, `src/style.css`, `index.html`)**:
  - **Ghost Forward Walking / Stuck Keys Fix**: Added robust `window.blur`, `window.focus`, `document.visibilitychange`, and `pointercancel` listeners clearing active keys; prevented default on `AltLeft`/`AltRight` to avoid Windows browser focus hijacking; added self-healing guard in `readMovementInput()` clearing keys when focus is lost or modals are open; reset `moveVec`, `dashDir`, and `dodgeDir` in `resetPlayer()`.
  - **The Vault Escape Room**: Built the complete cyber-violet/cyan research security bunker world conforming to the unified mini-game lifecycle interface:
    - **Physical Puzzles**: Heavy physics crate simulation (`physicsCrates`) to weigh down the floor pressure plate (`button_floor_square.glb`), smoothly lowering the plate and deactivating the red laser security grid (`gate_lasers.glb`).
    - **Dual Aux Power Cells**: Cell Alpha (Cyan) on an elevated alcove reachable via parkour ramps and Cell Beta (Violet) in the armory room; cells can be picked up with `G` and docked into the wall sockets flanking the vault door via contextual `[T]` interaction or throwing/dropping near the socket.
    - **Security Clue & Keypad**: Side-room data terminal with interactable security log revealing override code `7492`; interactive cyberpunk Keypad modal (`#vault-keypad-modal`) supporting on-screen button clicks and desktop physical number keys, validating auxiliary power status before unlocking.
    - **Inner Sanctum & Core Token**: Unlocking triggers sliding blast doors (`door_metal.gltf`), particle steam and screen shake, opening the inner sanctum with a floating Golden Vault Core Token on a pedestal; stepping into the extraction ring awards the completion token and records best escape time.
  - **The Vault Gameplay Polish & Collision/Lighting Hardening (`src/minigames/vault/`, `index.html`)**:
    - **Visibility & Lighting**: Added 6 ceiling-mounted room point lights and lightened materials in `environment.js` so all chambers and corners are clearly visible without pitch-dark zones.
    - **Wall Height & Boundary Clamping**: Raised perimeter wall heights to 5.4m (with colliders reaching `maxY: 12.0m`) and restricted player/dynamic object clamping to the exact 3-room footprint in `world.js`, preventing mantling or jumping over walls into exterior voids.
    - **Ceilings & Camera Occlusion**: Added enclosed ceilings to all chambers, registered them in `cameraColliders`, and clamped `controls.maxDistance` to 7.5m inside The Vault, preventing camera clipping through walls or zooming out to peek into other rooms.
    - **Laser Barrier Hardening**: Added a solid structural doorway lintel/header above the laser gate (`y: 3.0–5.4m`, collider `maxY: 12.0m`), 7 dense horizontal beams with a semi-transparent energy barrier sheet, permanent colliders on emitter posts, and full-height knockback in `world.js`, preventing double-jumping over the lasers.
    - **Solid Colliders on Interactive Meshes**: Added tracked box colliders for the Clue Terminal console on the desk (PIN hint box), the Keypad Console (flush against wall, `maxY: 1.4m`), and the dual power socket wall mounts.
    - **Sanctum Extraction & Timer Stop**: Expanded podium extraction detection to a generous 2.5m radius and inner-sanctum footprint up to `y < 3.5m` (removing the restrictive `y < 0.6m` check that prevented triggering when jumping onto the 0.7m pedestal), added a `[T] Extract Golden Core Token` interaction prompt, and stopped the timer with victory chime and particle shockwave. Bumped cache buster to `?v=39`.
- **Wave 2 Mini-Game 04 — Overdrive (`src/minigames/overdrive/`, `src/minigames/registry.js`, `src/player/controller.js`, `src/game/input.js`, `src/game.js`, `index.html`)**:
  - Implemented the **Overdrive** 3-lane escape runner with a 780-unit green/orange industrial transit corridor, instanced tunnel ribs and lane dividers, pit gaps, low hazard barriers, tall cargo crates, overhead laser beams, speed boost pads, collectible energy tokens, and a pursuing laser wall with `enemy_eyedrone.gltf`.
  - Added `overrideLocomotion` and `updateCamera` hooks so Overdrive drives discrete single-lane switching (`A`/`D` or `Left`/`Right` + touch swipe), jump/double-jump (`Space`), roll (`X`/`S`/`ArrowDown`/`Alt` with temporary collision-height reduction to `0.72`m for passing under laser beams), substepped Z collision sweeps, 3-shield hit/invulnerability recovery, and a fixed chase camera. Bumped cache buster to `?v=40`.
- **Wave 2 Mini-Game 05 — Deadeye (`src/minigames/deadeye/`, `src/minigames/registry.js`, `src/audio.js`, `src/styles/aim.css`, `index.html`)**:
  - Implemented the **Deadeye** first-person stationary target gallery in a magenta/cyan simulation chamber with a firing bay, `prop_computer.gltf` console, articulated twin-barrel mounted energy emitter, static/moving rail/bonus targets (`enemy_eyedrone.gltf`), penalty decoys, and static/oscillating occluding barriers.
  - Added `[T]` turret mount interaction (`overrideLocomotion` + `updateCamera` FPS lock + Rave visibility toggle), pointer-lock and bounded drag/keyboard aiming, occluded raycasting, energy pulse beam tracers, muzzle flash, synthesized `laserFire`/`targetHit`/`decoyHit`/`ricochet` audio, `#deadeye-reticle` with hitmarker feedback, Overdrive-style animated 3-2-1-GO screen countdown overlay, large glowing arcade scoreboard (`#deadeye-score-hud`), neon green score additions (`+100`, `+150`, `+200`) and red deductions (`-75`), and a 45s / 20-shot round with accuracy tracking and 600-point win threshold. Bumped cache busters (`style.css?v=42`, `game.js?v=45`).
- **Wave 2 Mini-Game 06 — Rampage (`src/minigames/rampage/`, `src/minigames/registry.js`, `src/player/combat.js`, `src/player/controller.js`, `src/effects.js`, `src/audio.js`, `index.html`)**:
  - Implemented the **Rampage** timed demolition arena in an amber industrial recycling warehouse with perimeter walls, interior partition bulkheads (providing genuine wall-occlusion checks), elevated target racks, marked Slam Zones, and curated CC0 kit props (`crane.glb`, `robot_arm_a.glb`, `conveyor_long_sides.glb`, `prop_light_floor.gltf`).
  - Added 24 authored destructible targets across 4 classes (`fragile` crates for punches, `cluster` glass energy tanks for 360° spin kicks, `reinforced` 3-HP armored cores for 1-hit aerial ground slams with `+2.0s` timer bonuses, and `distant` elevated targets for thrown scrap cubes), plus heavy physics crates, capped pooling/lifetime debris chunks, combo multiplier (`1.5x`/`2.0x`/`3.0x`), and a 60s / 1,800-pt challenge (with early full-clear bonus).
  - Added `setCombatObserver` in `src/player/combat.js` (re-exported via `src/player.js`, cleared in `manager.js` and `rampage/world.js`) for animation-window attack hit detection with per-attack & per-target deduplication, a 3-2-1-GO countdown overlay (`COUNTDOWN_DURATION = 2.4s`), shared `shockwaveGeo` in `src/effects.js`, synthesized `shatter`/`armorHit` chimes in `src/audio.js`, and bumped cache buster (`game.js?v=47`).

---

The shared physics implementation lives in `src/physics/`. Existing callers can access it through `src/player.js`. Catapult loads its authored stages from `src/minigames/catapult/layouts.js`.

### Runtime module organization

The browser still boots through `src/game.js`. Input, camera follow, interaction prompts and world switching live in `src/game/`. The public API in `src/player.js` exposes movement, combat, carrying, aiming and animation from `src/player/`. HUD and dialog implementations live in `src/ui/`, and `src/style.css` loads the ordered CSS rules (including mobile viewport rules) from `src/styles/`.

Each active world and mini-game has a feature folder with a `world.js` entry. The previous world module paths re-export their original APIs. Skybound, Catapult, The Vault, Floor Is Lava, Gravity Ball, Factory Frenzy, The Labyrinth, and Bot Bash share resource/disposal helpers in `src/minigames/resources.js`. The Vault's HUD, atmosphere, modal input isolation, cell docking, and disposal flow were repaired alongside the restructuring, and automated verification lives in `tests/module-integrity.test.mjs` and `tests/e2e-browser.py`. The runtime specification in `docs/spec/runtime-architecture.md` lists where to edit each feature.

## 5. Character Rebuild Evolution & Superseded Milestones

> **Historical note:** The two prototype items below (`Swappable Facial Expressions` and `Locomotion SFX`) were subsequently delivered across the Rave Rebuild passes and Phase 3 audio work. Remaining polish items live in `docs/improvements.md` and `docs/fixes.md`.

1. **Swappable Facial Expressions**: Add a curved visor overlay quad parented to `Head` with a sprite sheet / UV offset shader (since the original `Rave_Rigged.glb` eyes/mouth were baked into `Image_0`).
2. **Procedural Animation & Locomotion Audio**: Add dynamic leaning/banking, head look-at toward nearby cores, and footstep/jump/dash SFX.

### Low-poly Rave prototype

The `/low-poly/` localhost route opens the Practice Arena with the low-poly variant using the shared Explorer controls and world menu.

The playtest GLB is 4.80 MB after re-encoding the base color at 1280 × 1280 and resizing the packed metallic and roughness map to 512 × 512. The 1024 × 1024 baked normal texture and original low-poly rig data carry over byte for byte.

`assets/models/Rave_LowPoly.glb` contains a 22,347-triangle rigged variant with the 17 original clip names and a 1024-pixel tangent-space normal bake. The head bone carries a Face node with independently transformable Eye.L, Eye.R and Mouth meshes above Visor_Display. The three-view Wave preview is in `assets/references/rave/Rave_LowPoly_Wave.jpg`.

### Articulated Rave rebuild

`assets/models/Rave_Rebuilt.glb` is the third character variant. Its 20,910 triangles form a new shell built around the existing armature, with closed armor pieces, overlapping joint bearings and individually articulated finger segments. Every triangle in the skinned armor follows one bone. Both eyes and the mouth are independently transformable children of the Face node on the head. The GLB includes 17 animation clips and uses flat materials for its first appearance pass.

Open `/rebuilt/` to try this model in the Practice Arena. Editable Blender milestones and verification renders live locally under `assets/blender/checkpoints/rave-rebuilt/`. Git ignores the checkpoint directory. A pose preview is available at `assets/references/rave/Rave_Rebuilt_Playtest.jpg`.

The armor palette pass concentrates yellow on the crown, ear guards, gauntlet faces, shin plates and boot accents. Charcoal covers the chest, hips, thighs and outer limb housings. The rebuilt GLB adds an eye-only Blink clip that loops roughly every 5.5 seconds alongside the 17 body clips. Editable and export-ready milestones are `04-colors-and-blink.blend` and `05-colors-and-blink-export.blend` in the ignored rebuild checkpoint directory.

The rebuilt playtest has a Visor tester with Neutral and 28 emoji-inspired expressions. Use the selector, Previous and Next buttons, or the automatic demo. View face opens a close-up and Neutral restores the model's original blink. Talking, exhausted, sleepy and singing animate the mouth. Expressions are drawn on the visor by the playtest and can run alongside body actions.

The rebuilt visor tester pairs Happy with Thumbs-up, Angry with Angry reaction, and Fight mode with a looping upper-body guard. Gesture previews yield during combat, jumping, carrying and other active body actions. The rebuilt first jab adds anticipation and retracts into guard before blending back to locomotion. The animation source is saved as `06-gesture-previews.blend` in the ignored rebuild checkpoint directory.

The hand-pose revision curls all four fingers toward each palm using mirrored local rotations, aligns the thumbs-up digit vertically, and spaces the Fight preview's fists apart. The source is `07-corrected-hand-poses.blend`. The history, accepted visor expressions and 40 gesture scenarios are in [Rave Rebuild](Rave%20Rebuild/README.md).

Gesture previews restore the underlying joint pose before the next animation update and when stopped or replaced. A movement input exits stationary looping stances (`FightPreview`, `TalkingPreview`). Gesture-owned visor expressions and camera framing reset when a preview ends, while separately selected faces and close-ups remain user-controlled.

An expanded gesture pass (`08-more-gestures.blend`, exported to `assets/models/Rave_Rebuilt.glb?v=6`) adds five more previews to `src/player/gesturePreview.js`: `InspectPreview` (`Puzzled`, `leftOnly`), `SurprisedPreview` (`Surprised`), `TalkingPreview` (`Talking`, seamless `loop`), `PointPreview` (`Determined`, `leftOnly`), and `SadPreview` (`Sad`). `leftOnly` gestures also exclude `EarFlap.L` so both ears remain symmetrical with the live pose.

The complete 40-scenario body-language first-draft pass (`09a-batch-a.blend` → `09-all-gestures.blend`, exported to `assets/models/Rave_Rebuilt.glb?v=7`, with `src/game.js?v=66`) adds the remaining 29 preview clips across two batches (`DoubleThumbsPreview`, `BeckonPreview`, `ThankYouPreview`, `EmbarrassedPreview`, `DabPreview`, `SingingPreview`, `SuspiciousPreview`, `ReadLabelPreview`, `IdeaPreview`, `CollectiblePreview`, `ScaredPreview`, `NearMissPreview`, `SlowClapPreview`, `BoredPreview`, `ExhaustedPreview`, `SleepyPreview`, `GuardWalkPreview`, `Punch2Preview`, `Punch3Preview`, `SwingMissPreview`, `BlockImpactPreview`, `SideSlipPreview`, `SideHitPreview`, `HardLandPreview`, `KnockdownRecoverPreview`, `StandDownPreview`, `SmallFistPumpPreview`, `HighFivePreview`, and `LoseRetryPreview` — bringing the `/rebuilt/` tester to 37 selectable previews while leaving the 17 MB main-game `Rave_Rigged.glb` untouched). `src/player/gesturePreview.js` and `src/player/visorTester.js` now support `fullBody` lower-body/pelvis pose playback (canceling on movement input and restoring all bone quaternions and `Root`/`Pelvis` positions cleanly back to `Idle` on finish/stop/replacement) and timed `faceSwitch` transitions (`NearMissPreview`, `SleepyPreview`, `StandDownPreview`, `LoseRetryPreview`), with `Pelvis` root-space grounding verified across all clips and tested in headless Chrome (`browser_check_all_gestures.py`).

The kicking and combat body-language pass (`10-combat-gestures.blend`, `scripts/build_combat_gestures.py`, exported to `assets/models/Rave_Rebuilt.glb?v=9`, with `src/game.js?v=68`) implements all 13 new kicking and combat actions (`FrontKickPreview`, `RoundhouseKickPreview`, `SideKickPreview`, `LowSweepPreview`, `FlyingKickPreview`, `FighterBouncePreview` loop, `BringItOnPreview`, `ParryPreview`, `BackstepEvadePreview` with `Surprised` → `Fight mode` `faceSwitch`, `GuardBreakPreview`, `SpinBackfistPreview`, `BattleCryPreview`, and `GloveTapPreview`), bringing the `/rebuilt/` gesture tester to 50 selectable previews while keeping the main-game `Rave_Rigged.glb` untouched. All 13 poses were verified in Blender (`Pelvis` root-space grounding and Cycles renders) and in headless Chrome (`browser_check_all_gestures.py`).
