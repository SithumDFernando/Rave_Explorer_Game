# AGENTS.md — AI Agent Guidelines & Architecture Manual

This document provides instructions, technical specifications, and architectural rules for AI agents operating on the **Rave Explorer** codebase.

---

## 1. Project Mission & Overview

**Rave Explorer** is a 3D character pipeline and interactive web game prototype featuring **Rave**, a chibi humanoid mecha mascot robot, built for the **Robogames 2027** project.

### Core Architecture

- **3D Modeling & Rigging Engine**: Blender 5.0 (automated via Blender Python `bpy` & Blender MCP Server on port `9876`).
- **Runtime Web Engine**: Three.js (v0.170.0 via browser ES module importmap in `index.html`).
- **Master Files**:
  - `assets/blender/rave_v0.blend`: Source mesh, materials, 62-bone armature (`Rave_Rig`), and animation actions.
  - `assets/models/Rave_Rigged.glb`: Optimized glTF 2.0 binary asset with skinning and baked animation clips.
  - `src/game.js`: Input orchestrator, main `animate()` loop, camera follow, and world lifecycle management.
  - `src/player.js`: Rave model loading, animation mixers, upper-body mask, locomotion/combat state machine, dynamic object carry/slingshot throwing, and collision resolution.
  - `src/ui.js`: Cyberpunk HUD updates, diagnostics modals, toast notifications, world switcher dropdown, and interaction buttons.
  - `src/worlds/worldState.js`: Centralized registry for active colliders, dynamic physics props, interactables, and camera boundary limits.
  - `src/worlds/arenaWorld.js`: Circular platforming arena with ramps, perimeter pillars, floating pads, and Energy Core deposit beacon.
  - `src/worlds/scifiPlayground.js`: Modular Kenney sci-fi interior with interactive sliding blast doors, diagnostics computer terminal, QuadShell NPC, and patrolling drone.
  - `src/worlds/outpostWorld.js`: Open-air Scrapyard Oasis valley with animated conveyors, interactive campfire, floor surge button, and simulation props.
  - `src/scene.js`: Three.js scene, camera, renderer, OrbitControls, and lighting.
  - `src/audio.js`: Web Audio API synthesized sound generator for pickups, deposits, combat strikes, and slingshot throws.
  - `src/effects.js`: Particle burst system and shockwave rings.

---

## 2. Directory Structure & Asset Conventions

Agents must respect the following directory organization:

```text
Rave_explorer/
├── index.html                  # HTML entry point, HUD markup, importmap
├── README.md                   # Human-facing project overview and quickstart
├── AGENTS.md                   # AI agent rules, specs, and operation guidelines
├── .gitignore                  # Git ignore rules (*.blend1, node_modules/, etc.)
├── src/
│   ├── style.css               # Cyberpunk HUD styling, overlay, buttons, modals
│   ├── scene.js                # Three.js scene, camera, renderer, OrbitControls, lighting
│   ├── audio.js                # Web Audio API synthesized chimes (pickup, deposit, combat, etc.)
│   ├── arena.js                # Legacy arena geometry exports (preserved for standalone tests)
│   ├── effects.js              # Particle burst system and shockwave rings
│   ├── ui.js                   # HUD management, modal dialogs, toasts, world switcher
│   ├── player.js               # Rave model load, mixers, upper-body mask, state machine, slingshot, physics
│   ├── game.js                 # Input orchestrator, camera follow, main animate() loop (entry point)
│   └── worlds/
│       ├── worldState.js       # Collider registry, dynamic prop tracking, clearWorldArrays
│       ├── arenaWorld.js       # Arena Prototype (platforms, ramps, beacon, cores)
│       ├── scifiPlayground.js  # Sci-Fi Playground (Kenney interior, blast doors, terminal, NPCs)
│       └── outpostWorld.js     # Scrapyard Oasis (nature, conveyors, campfire, surge button)
├── assets/
│   ├── blender/
│   │   └── rave_v0.blend       # Master Blender 5.0 source file
│   ├── models/
│   │   └── Rave_Rigged.glb     # Primary glTF 2.0 export with 17 baked animations
│   ├── raw/
│   │   └── Rave_T_Pose.glb     # Original Meshy AI T-pose model before rigging
│   ├── external/               # CC0 1.0 modular kits (Kenney Space/Nature/Conveyor, Quaternius)
│   └── references/             # Concept art, reference sheets, and design iterations
└── docs/
    ├── improvements.md         # Planned game feel & combat enhancement roadmap
    ├── worksummary.md          # Technical changelog, bone hierarchy & export history
    └── rave-explorer-design/   # Central Hub & 6 Mini-game design specs and roadmap
        ├── README.md           # Hub layout, selected roster, and core rules
        ├── implementation-plan.md # Phased implementation plan, asset audit & roadmap
        └── minigames/          # Detailed individual mini-game design specifications
```

> [!IMPORTANT]
> **Path Conventions Rule**:
>
> 1. **Documentation Paths**: In all documentation and markdown files, always use relative paths from the repository root (e.g. `docs/worksummary.md`, `assets/models/Rave_Rigged.glb`). Never use machine-specific absolute filesystem paths (`C:\...`, `/Users/...`) or `file:///` URLs.
> 2. **Asset Path Rule**: In client scripts, always reference 3D models via `./assets/models/Rave_Rigged.glb`.

---

## 3. Blender Environment & Rigging Architecture

### Blender MCP Integration

Blender runs on port `9876`. When using `execute_blender_code`:

1. Always import necessary modules (`import bpy, mathutils, math`).
2. Do not hardcode localized shader node names; look up nodes by type:
   ```python
   principled = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
   ```
3. Use `look` tool with `mode='angles'` or `mode='frames'` to visually verify any posing, rigging, or animation modifications.

### Armature Specification (`Rave_Rig`)

- **Total Bones**: 62 (54 deform bones + 8 non-deform IK/pole helpers).
- **Coordinate Space**:
  - Grounded at `Z = 0.0`.
  - Facing `-Y` in Blender (translates to `+Z` in Three.js).
- **Core Skeleton**:
  - `Root` → `Pelvis` → `Spine` → `Chest` → `Neck` → `Head`.
- **Ear Flaps (`EarFlap.L`, `EarFlap.R`)**:
  - Constrained via `SingleAxis_Pitch` (`LIMIT_ROTATION` in `LOCAL` space; `Y=0, Z=0`, free `X`).
  - Rest pose baked with a **30° backwards** rotation into both mesh and armature.
- **Arms & Hands**:
  - Hierarchy: `Clavicle` → `UpperArm` → `Forearm` → `Hand` → Fingers (Phalanges 1–3 for `Thumb`, `Index`, `Middle`, `Ring`, `Pinky`).
  - **Natural Human Posture Rule**:
    - Elbows flex **forward** (around local `X`).
    - Palms face **inward** toward the thighs in neutral stance (`Forearm` twisted ~35° inward, `Hand` twisted ~40° inward along the length axis).
    - Fingers have natural relaxed curvature (not splayed flat).
- **Legs & Feet**:
  - Hierarchy: `Thigh` → `Shin` → `Foot` → `Toe`.
- **IK Controls (`use_deform = False`)**:
  - `IK_Hand.L/R`, `Pole_Elbow.L/R`, `IK_Foot.L/R`, `Pole_Knee.L/R`.
  - Used for pose alignment or inverse kinematics, but muted (`influence = 0.0`) during pure FK locomotion animation.

---

## 4. Animation Pipeline & Humanoid Biomechanics Rules

> [!CAUTION]
> **STRICT PROHIBITION: No Inverted or Goofy Limb Motions**
> Rave is a **humanoid** robot and must exhibit realistic human biomechanics. Agents must NEVER create unnatural, broken, or reversed limb motions.

### Mandatory Biomechanical Rules for Agents:

1. **Locomotion Phase Alignment (Opposing Limb Swing)**:
   - When the **Left Leg** drives forward (`Thigh.L` rotates forward), the **Left Arm** MUST swing **backward**, and the **Right Arm** MUST swing **forward**.
   - NEVER swing the arm and leg of the same side forward simultaneously (amphibian/trotting error).
   - NEVER flip limb directions so arms or legs move backward relative to the locomotion vector.
2. **Elbow & Knee Hinges (Unidirectional Flexion)**:
   - **Elbows**: Only flex **forward** relative to the torso (bend around local `X`). Elbows must NEVER bend backward, outward like wings, or hyper-extend.
   - **Knees (`Shin`)**: Only bend **backward** on flexion. Knees must NEVER bend forward (no bird/flamingo legs).
3. **Forearm Pronation & Palm Orientation**:
   - In standing, walk, and run poses, palms must face **inward toward the thighs** (neutral anatomical position), NEVER outward or backward.
   - Maintain the ~35° forearm twist and ~40° hand twist along the bone length axis.
   - Fingers must remain naturally relaxed and slightly curled, never flattened stiffly like paddles or contorted into erratic rotations.
4. **Isolated Emotes & Clean Isolation**:
   - Emotes like `Wave` must ONLY animate the intended limb (left arm + hand).
   - Pelvis, legs, and unassociated limbs must remain grounded and motionless. Zero leg movement during wave.
   - Torso and head can only have subtle, natural balance compensation (no violent twisting).

---

## 5. Animation Catalog (24 fps)

| Action Name          | Frame Range        | Behavior / Dynamics                                                                                        |
| :------------------- | :----------------- | :--------------------------------------------------------------------------------------------------------- |
| `Idle`               | 1–61 (2.5 s loop)  | Neutral standing, inward palms, relaxed curled fingers, subtle breathing, head look, soft ear twitch       |
| `Walk`               | 1–25 (1.0 s loop)  | Natural stride (2.5 m/s), opposing forward/back arm swing, forward elbow flexion, knee lift, heel-toe roll |
| `Run`                | 1–17 (0.67 s loop) | High-speed forward sprint (4.6 m/s), forward bent elbows, lead knee drive, double pelvis bounce            |
| `Jump_Start`         | 1–7 (0.25 s)       | Compression anticipation into explosive upward launch                                                      |
| `Jump_Air`           | 1–17 (0.67 s loop) | Mid-air tuck pose with high front knee, fluttering ear flaps                                               |
| `Jump_Land`          | 1–9 (0.33 s)       | Ground impact squash absorption and recovery                                                               |
| `Dash`               | 1–13 (0.50 s)      | Forward horizontal burst (8.5 m/s), arms pinned to hips, aerodynamic ears                                  |
| `Wave`               | 1–49 (2.0 s)       | Isolated emote: left arm raises and waves; lower body, hips, and torso stay still                          |
| `Victory`            | 1–49 (2.0 s)       | Celebratory anticipation crouch into joyful hop, dual-arm fist pump, and perked ear flaps                  |
| `Punch_1`            | 1–11 (0.42 s)      | Fast Left Jab with torso twist and pronated fist (upper-body masked)                                       |
| `Punch_2`            | 1–13 (0.50 s)      | Hard Right Cross with counter-twist and left guard (upper-body masked)                                     |
| `Punch_3`            | 1–17 (0.67 s)      | Heavy Upward Shoryuken / Uppercut finisher (upper-body masked)                                             |
| `Spin_Kick`          | 1–19 (0.75 s)      | Full-body 360° spinning roundhouse leg sweep with radial knockback                                         |
| `Ground_Slam_Dive`   | 1–9 (0.33 s loop)  | Aerodynamic downward dive with fists aimed at the floor                                                    |
| `Ground_Slam_Impact` | 1–13 (0.50 s)      | Deep superhero crouch smashing both fists into the floor with recovery                                     |
| `Guard`              | 1–13 (0.50 s loop) | Crossed-forearm defensive guard projecting a hexagonal cyan shield (upper-body masked)                     |
| `Frontflip`          | 1–15 (0.58 s)      | Tucked 360° forward somersault for acrobatic double jump with cyan thruster ring                           |

### Export Rules (Crucial!)

To prevent NLA track bleed where one animation corrupts another (e.g., walk legs bleeding into wave):

1. **Always export with `export_animation_mode='ACTIONS'`**:
   ```python
   bpy.ops.export_scene.gltf(
       filepath=out_glb,
       export_format='GLB',
       use_selection=False,
       export_cameras=False,
       export_lights=False,
       export_skins=True,
       export_def_bones=True,
       export_animations=True,
       export_animation_mode='ACTIONS',
       export_anim_slide_to_zero=True,
       export_bake_animation=True,
   )
   ```
2. Keep NLA tracks muted when evaluating single actions in Blender.
3. Save the Blender file (`bpy.ops.wm.save_mainfile()`) after any animation updates.

---

## 6. Web Runtime Architecture (`src/`)

### Module Map

| File                            | Responsibility                                                                                                             |
| :------------------------------ | :------------------------------------------------------------------------------------------------------------------------- |
| `src/game.js`                   | Main entry point, animation loop, camera follow, input handling, and world lifecycle                                       |
| `src/player.js`                 | Rave model loading, animation mixers, upper-body bone mask, locomotion/combat state machine, slingshot aiming, physics     |
| `src/ui.js`                     | DOM UI management, HUD updates, modal dialogs, toasts, world switcher dropdown, mobile controls                            |
| `src/minigames/manager.js`      | Mini-game lifecycle manager (`READY -> PLAYING -> PAUSED -> RESULT -> RETRY/HUB`), input isolation, and resource tracking |
| `src/minigames/registry.js`     | Mini-game metadata registry, rule definitions, and world factory mappings                                                  |
| `src/minigames/progress.js`     | Local storage persistence for completion tokens, personal best times, and high scores                                     |
| `src/worlds/worldState.js`      | Shared world collider registry, dynamic prop tracking (`physicsCrates`, `throwableCubes`), and camera raycast boundaries   |
| `src/worlds/hubWorld.js`        | Central Hub atrium with 6 color-coded portals, `T` prompt triggers, progress kiosk, and spawn points                        |
| `src/worlds/arenaWorld.js`      | Circular platforming arena with ramps, pillars, floating pads, and Central Deposit Beacon                                  |
| `src/worlds/scifiPlayground.js` | Modular Kenney sci-fi interior with interactive sliding blast doors, diagnostics terminal, QuadShell NPC, and patrol drone |
| `src/worlds/outpostWorld.js`    | Open-air Scrapyard Oasis valley with animated conveyors, interactive campfire, floor surge button, and simulator props     |
| `src/scene.js`                  | Scene, camera, renderer, OrbitControls, lighting, resize handler                                                           |
| `src/audio.js`                  | Web Audio API synthesized sound generator (`ensureAudio`, `playChime`)                                                     |
| `src/effects.js`                | Particle bursts (`spawnBurst`), shockwave rings (`spawnShockwave`), `updateEffects`                                        |

### Mini-game Isolation & Lifecycle Contract

When creating or modifying mini-game worlds:

1. **Strict Lifecycle Contract**: All mini-game instances must conform to the standard lifecycle:
   - `mount(context)`: Register world colliders, props, and camera mode using active `mountEpoch`.
   - `start()`: Begin active timers, physics triggers, and player input contexts.
   - `update(dt)`: Step world-specific physics/moving platforms, check win/loss boundaries.
   - `finish(result)`: Emit terminal result and award tokens via `progress.js`.
   - `dispose()`: Release all event listeners, unregister colliders, detach held objects, reset pointer lock, and restore default third-person camera & OrbitControls.
2. **Input Isolation**: Dedicated input modes (e.g., lane runner in Overdrive, first-person pointer-lock aiming in Deadeye) must strictly release their hooks and restore default WASD + OrbitControls when exiting back to the hub.
3. **No Cross-World Leaks**: Never retain stale colliders, event listeners, or reparented props across world transitions.

### Locomotion & Combat State Machine

- **State variables**: `isGrounded`, `isDashing`, `isDodging`, `isMantling`, `isLanding`, `isWaving`, `isCelebrating`, `isPunching`, `comboStep`, `isSpinKicking`, `isGroundSlamming`, `isSlamImpacting`, `isGuarding`, `isSlingshotAiming`, `heldObject`, `velocityY`.
- **Transitions & Capabilities**:
  - **Locomotion**: `Idle` ↔ `Walk` ↔ `Run` (toggled via `Shift`).
  - **Jumping & Vaulting**: Grounded `Space` triggers `Jump_Start` → `Jump_Air` → `Jump_Land`. Airborne `Space` triggers `Frontflip` double jump (+5.8 m/s). Approaching a chest-high ledge with `Space` triggers smooth `Mantle` vault.
  - **Acrobatics & Dash**: `Q` triggers high-speed forward `Dash` (8.5 m/s). `Alt` / `X` triggers tactical `Dodge_Roll` (7.2 m/s forward 360° somersault with dust burst).
  - **Upper-Body Mecha Combat**: `F` / `Left-Click` triggers chained 3-hit combo (`Punch_1` → `Punch_2` → `Punch_3`) layered via upper-body bone masking. `Shift+F` / `V` triggers full-body `Spin_Kick`. Airborne `C` / `F` triggers `Ground_Slam_Dive` → `Ground_Slam_Impact` with camera shake and radial shockwave. Hold `B` / `Right-Click` triggers `Guard` with hexagonal energy barrier.
  - **Dynamic Manipulation & Slingshot**: `G` picks up light mini-cubes (`Hand.R`) or heavy crates (`Chest`). Holding & dragging `Right-Click` while carrying freezes camera orbit to pull back an Angry Birds-style 3D slingshot with tension band, 40-point ballistic collision arc, and landing reticle. Releasing throws along the aim vector.

### Browser Caching Mitigation

Modern browsers aggressively cache `.glb` assets and `.js` modules. When modifying assets or client logic:

1. Increment the version parameter on the entry script: `<script type="module" src="./src/game.js?v=N"></script>` in `index.html`.
2. Increment the asset URL parameter: `'./assets/models/Rave_Rigged.glb?v=N'` in `src/player.js`.

---

## 7. Agent Verification Checklist

Before reporting completion to the user, every agent must execute the following checks:

1. [ ] **Human Biomechanics Check**: Visually verify in Blender via `look` (in front, side, and three-quarter angles) that limbs do not move backward, elbows do not bend backward/outward, knees only bend backward, and palms face inward toward the thighs.
2. [ ] **Blender Verification**: If `assets/blender/rave_v0.blend` was modified, ensure it was saved and renders cleanly without mesh tear or bone distortion.
3. [ ] **GLB Integrity**: Inspect exported `.glb` using Python struct parsing to verify all animation clips and channel counts are present.
4. [ ] **Zero Bleed Verification**: Ensure one animation does not bleed tracks into another (e.g. verify legs remain strictly stationary during `Wave`).
5. [ ] **HTTP Reachability**: Verify that the local dev server serves the model (`curl.exe -I http://localhost:8080/assets/models/Rave_Rigged.glb` returns `HTTP 200 OK`).
6. [ ] **Mini-game Lifecycle & Leak Verification**: When modifying or creating worlds/mini-games, verify clean enter/exit/retry cycles with no leaked DOM listeners, colliders, held objects, or stuck camera/input modes.
7. [ ] **Documentation Sync**: Update [docs/worksummary.md](docs/worksummary.md) whenever new animations, bones, or game features are added.
