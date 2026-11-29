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
  - `src/game.js`: Entry module — HUD, game state, input, main `animate()` loop.
  - `src/player.js`: Rave model loading, animation mixers, upper-body mask, physics, locomotion state machine, and all combat/emote triggers.
  - `src/arena.js`: Floor, grid, pillars, beacon, platforms, ramps, physics crates, and energy core definitions.
  - `src/scene.js`: Three.js scene, camera, renderer, orbit controls, and lighting.
  - `src/audio.js`: Web Audio API synthesized chimes for all game events.
  - `src/effects.js`: Particle burst system and shockwave rings.

---

## 2. Directory Structure & Asset Conventions

Agents must respect the following directory organization:

```text
Rave_explorer/
├── index.html                  # HTML entry point, HUD markup, importmap
├── Rave_Rigged.glb             # Root hardlink fallback pointing to assets/models/Rave_Rigged.glb
├── README.md                   # Human-facing project overview and quickstart
├── AGENTS.md                   # AI agent rules, specs, and operation guidelines
├── .gitignore                  # Git ignore rules (*.blend1, node_modules/, etc.)
├── src/
│   ├── style.css               # Cyberpunk HUD styling, overlay, buttons
│   ├── scene.js                # Three.js scene, camera, renderer, OrbitControls, lighting
│   ├── audio.js                # Web Audio API synthesized chimes (pickup, deposit, combat, etc.)
│   ├── arena.js                # Floor, grid, pillars, beacon, platforms, ramps, cores, physics crates
│   ├── effects.js              # Particle burst system and shockwave rings
│   ├── player.js               # Rave model load, mixers, upper-body mask, state machine, physics, triggers
│   └── game.js                 # HUD, game state, input, main animate() loop (entry point)
├── assets/
│   ├── blender/
│   │   └── rave_v0.blend       # Master Blender 5.0 source file
│   ├── models/
│   │   └── Rave_Rigged.glb     # Primary glTF 2.0 export with baked animations
│   ├── raw/
│   │   └── Rave_T_Pose.glb     # Original Meshy AI T-pose model before rigging
│   └── references/             # Concept art, reference sheets, and design iterations
└── docs/
    └── worksummary.md          # Technical changelog, bone hierarchy & export history
```

> [!IMPORTANT]
> **Path Conventions Rule**:
>
> 1. **Documentation Paths**: In all documentation and markdown files, always use relative paths from the repository root (e.g. `docs/worksummary.md`, `assets/models/Rave_Rigged.glb`). Never use machine-specific absolute filesystem paths (`C:\...`, `/Users/...`) or `file:///` URLs.
> 2. **Asset Path Rule**: In client scripts, always reference 3D models via `./assets/models/Rave_Rigged.glb`. A filesystem link exists at the root `Rave_Rigged.glb` as a backwards-compatibility fallback for cached browsers.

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

| Action Name  | Frame Range   | Behavior / Dynamics                                                                 |
| :----------- | :------------ | :---------------------------------------------------------------------------------- |
| `Idle`       | 1–61 (2.5 s)  | Neutral standing, inward palms, subtle breathing, head look, soft ear twitch        |
| `Walk`       | 1–25 (1.0 s)  | Natural stride (2.5 m/s), opposing forward/back arm swing, knee lift, heel-toe roll |
| `Run`        | 1–17 (0.67 s) | High-speed forward sprint (4.6 m/s), forward bent elbows, double pelvis bounce      |
| `Jump_Start` | 1–7 (0.25 s)  | Compression anticipation into explosive upward launch                               |
| `Jump_Air`   | 1–17 (0.67 s) | Mid-air tuck pose with high front knee, fluttering ear flaps                        |
| `Jump_Land`  | 1–9 (0.33 s)  | Ground impact squash absorption and recovery                                        |
| `Dash`       | 1–13 (0.50 s) | Forward horizontal burst (8.5 m/s), arms pinned to hips, aerodynamic ears           |
| `Wave`       | 1–49 (2.0 s)  | Isolated emote: left arm raises and waves; lower body, hips, and torso stay still   |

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

| File | Responsibility |
|:--|:--|
| `src/scene.js` | Scene, camera, renderer, OrbitControls, lighting, resize handler |
| `src/audio.js` | Web Audio API synthesized chimes (`ensureAudio`, `playChime`) |
| `src/arena.js` | Floor, grid, pillars, beacon, platforms, ramps, physics crates, energy cores |
| `src/effects.js` | Particle bursts (`spawnBurst`), shockwave rings (`spawnShockwave`), `updateEffects` |
| `src/player.js` | Rave model load, animation mixers, upper-body mask, locomotion state machine, collision, physics, all triggers |
| `src/game.js` | HUD update, game state, input (keyboard + mouse), main `animate()` loop — **entry point** |

### Locomotion State Machine

- **State variables**: `isGrounded`, `isDashing`, `isLanding`, `isWaving`, `velocityY` (all in `src/player.js`).
- **Transitions**:
  - Grounded: `Idle` ↔ `Walk` ↔ `Run` (toggled via `Shift`).
  - Jump triggered: `Jump_Start` (one-shot) → `Jump_Air` (looping while airborne) → `Jump_Land` (on touchdown) → `Idle` or locomotion.
  - Dash triggered: `Dash` (one-shot, overrides movement for 0.36 s at 8.5 m/s with 0.75 s cooldown).
  - Emote (`Wave`): Only allowable when `isGrounded` and not dashing.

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
6. [ ] **Documentation Sync**: Update [docs/worksummary.md](docs/worksummary.md) whenever new animations, bones, or game features are added.
