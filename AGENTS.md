# AGENTS.md — AI Agent Guidelines & Architecture Manual

This document establishes the binding rules, operational directives, design specifications, and architecture manual for all AI agents working on the **Rave Explorer** codebase.

---

## 1. Project Mission & Tech Stack

**Rave Explorer** is a 3D character pipeline and interactive browser adventure featuring **Rave**, a chibi humanoid mecha mascot robot, built for the **Robogames 2027** project.

- **3D Modeling & Rigging**: Blender 5.0 (automated via Blender Python `bpy` & Blender MCP Server on port `9876`).
- **Runtime Web Engine**: Three.js (v0.170.0 via browser ES module importmap in `index.html`).
- **Core Design Vision**: A central hub atrium connected to 6 distinct mini-game districts (see [Central Hub & Mini-game Design](docs/rave-explorer-design/README.md)).

---

## 2. Core Directives & Mandatory Agent Rules

These rules are non-negotiable. Every agent must adhere to them on every task.

### Rule 1: Mandatory Object Colliders & Physics Simulation
- **Universal Collision Mandate**: Always add object colliders and apply physical interactions to all solid world geometry, barriers, platforms, ramps, obstacles, and dynamic props unless explicitly instructed otherwise by the user.
- **No Ghost Meshes**: Never place visual-only solid geometry that the player or objects can pass through. Every solid mesh must be registered in the centralized collision system (`src/worlds/worldState.js`).
- **Dynamic Physics Props**: Movable objects (crates, throwable items, balls, debris) must simulate realistic Newtonian mechanics (gravity, velocity integration, ground penetration resolution, friction damping, restitution bounciness).
- *Deep Dive*: See [Physics, World Building & Asset Discipline](docs/physics-and-world-building.md).

### Rule 2: 3D Rendering Quality & Glitch Elimination
- **Zero Z-Fighting**: Maintain tight camera clip bounds (`camera.near = 0.1`, `camera.far = 250.0`). Never place two geometric planes at identical coordinates; offset decals by `0.005`–`0.01` units or use `polygonOffset`.
- **Shadow Quality**: Prevent shadow acne and detached shadows (peter-panning) by balancing directional light `shadow.bias = -0.0004` and `shadow.normalBias = 0.02`. Fit shadow camera frustums snugly around the active arena.
- **Transparency & Alpha Sorting**: Transparent surfaces must not glitch through each other. Use `alphaTest: 0.5` with `depthWrite: true` for cutout textures, `THREE.AdditiveBlending` with `depthWrite: false` for energy shields/thrusters, and explicit `renderOrder` for layered transparent materials.
- **Normal & Culling Integrity**: Verify outward-facing normals and CCW face winding. Avoid indiscriminate `THREE.DoubleSide` usage. Compute bounding spheres (`geometry.computeBoundingSphere()`) on modified geometries to prevent frustum pop-in.
- *Deep Dive*: See [3D Rendering, Performance & Responsiveness Guidelines](docs/rendering-and-performance.md).

### Rule 3: Reusable Assets & Modular Kit Discipline
- **Reuse Over Reinvention**: Always prefer reusable assets, shared geometries, shared materials, and modular CC0 kits over one-off primitives or duplicated mesh models.
- **Kit Hierarchy**: Prioritize standardized assets from `assets/kits/` (curated, git-tracked CC0/Standard subsets organized into `scifi_architecture/`, `industrial/`, `scifi_props/`, `robots/`, `nature_ruins/`, `clutter/`, referenced via `ASSET_KITS` in `src/worlds/assetPaths.js`; raw source packs remain archived in `assets/external/`).
- **Instancing & Texture Hygiene**: Clone preloaded models and share material instances across repeated props (e.g., crates, coins, pillars). Use `THREE.InstancedMesh` for repeated scene elements to minimize GPU draw calls.
- *Deep Dive*: See [Physics, World Building & Asset Discipline](docs/physics-and-world-building.md).

### Rule 4: Loosely Coupled, Modular Architecture
- **Separation of Concerns**: Keep modules strictly decoupled:
  - `src/scene.js`: Pure Three.js scene, camera, lighting, and renderer setup.
  - `src/game.js`: Game loop, input orchestration, and high-level coordinator.
  - `src/player.js`: Rave model, animation mixers, bone masking, locomotion/combat state machine, and physics controller.
  - `src/ui.js`: DOM HUD, dialogs, toasts, and mobile control overlays.
  - `src/audio.js`: Web Audio API synthesized sound generator.
  - `src/effects.js`: Particle bursts and shockwave visual effects.
  - `src/worlds/worldState.js`: Global collision, prop, and camera boundary registries.
  - `src/minigames/`: Self-contained mini-game modules governed by the lifecycle contract (`mount`, `start`, `update`, `finish`, `dispose`).
- **No Circular or Tight Bindings**: Systems should interact through state registries, lifecycle callbacks, or events rather than direct hardcoded cross-dependencies.

### Rule 5: Accurate & Realistic Humanoid Biomechanics
- **Human Kinematics**: Rave is a bipedal mascot with natural humanoid movement. Never introduce inverted, comedic, or broken limb motions.
- **Opposing Limb Swings**: When `Thigh.L` swings forward, `UpperArm.L` must swing backward and `UpperArm.R` must swing forward.
- **Hinge Constraints**: Elbows only flex forward (around local `X`). Knees (`Shin`) only bend backward (around local `X`).
- **Neutral Anatomical Posture**: Forearms twisted ~35° inward and hands ~40° inward so palms face thighs in neutral stance. Fingers remain naturally relaxed and slightly curled.
- **Isolated Emotes**: Gestures like `Wave` must only animate the designated arm; pelvis, hips, and legs must remain motionless on the floor.
- **Hands and Weight**: Curl fingers toward the palm on each side using the rig's local bend axes. Keep a visible thumb silhouette for thumbs-up gestures and check finger, wrist, and forearm clearance throughout the motion. For full-body gestures, place weight over the supporting foot and keep the stance balanced through anticipation, contact, and recovery.
- **Animation Layer Cleanup**: Start each gesture from the live locomotion or idle pose. Explicitly restore every joint or temporary state the gesture owns on completion, cancellation, replacement, and reset. A gesture that uses one hand must inherit the other hand from the live pose.
- **Gesture Priority**: Give gameplay actions priority over previews. Define how each gesture starts, loops, exits, and yields to movement, jumping, carrying, or combat. Release stationary preview stances on movement input and restore any expression or camera framing owned by the preview.
- **Transition Verification**: Test each gesture in isolation and immediately after a pose with different joint ownership. Check both sides on entry and exit, then verify cancellation through movement, combat, and the explicit stop control in the playtest.
- *Deep Dive*: See [Rigging & Animation Technical Specification](docs/rigging-and-animation.md).

### Rule 6: Proactive Escalation for Missing Assets, Animations & Tooling
- **Speak Up Early**: If completing a feature or mini-game requires:
  - 3D models, props, or texture maps not available in the project,
  - Animation actions or keyframes that cannot be cleanly achieved with the current rig,
  - Blender add-ons, extensions, or capabilities that require manual installation or configuration,
- **Action**: Immediately flag the gap to the user in chat. Detail the exact specifications needed (poly count, bone targets, format, or extension name) and propose clean fallback options rather than silently hacking a broken workaround.

### Rule 7: Responsive Design & Cross-Device UI/UX
- **Aspect Ratio Agility**: The 3D viewport and HUD must adapt seamlessly to ultrawide screens, standard 16:9 displays, square viewports, and mobile aspect ratios upon window resize (`camera.aspect` and `camera.updateProjectionMatrix()`).
- **DPR Capping**: Clamp device pixel ratio (`Math.min(window.devicePixelRatio, 2.0)`) to protect mobile and laptop GPUs from fill-rate exhaustion.
- **Fluid UI Scaling**: Use `clamp()`, `rem`, and safe area insets (`env(safe-area-inset-*)`) in CSS for all cyber HUD elements.
- **Input Parity & Pointer Lock Hygiene**: Desktop keys (`WASD`, `Space`, `Shift`, `F`, `G`, `Q`, `B`) must have mobile touch equivalents. Pointer lock in first-person modes must be cleanly released on menu pause or world exit.
- *Deep Dive*: See [3D Rendering, Performance & Responsiveness Guidelines](docs/rendering-and-performance.md).

### Rule 8: WebGL Memory Hygiene & Lifecycle Discipline (Zero-Leak Rule)
- **Lifecycle Cleanup**: When switching worlds or exiting a mini-game, every component must cleanly dispose of its assets (`geometry.dispose()`, `material.dispose()`).
- **Listener Hygiene**: Remove all window/document event listeners, cancel active `requestAnimationFrame` IDs, and clear intervals or timers on world unmount.
- **Collider Purging**: Unregister transient colliders and clear dynamic prop arrays (`clearWorldArrays()`) to prevent ghost collisions in subsequent worlds.
- **World Asset Isolation**: Assets spawned or reparented by a mini-game (including thrown props, balls, crates, projectiles, and async-loaded models) must never leak into the Hub or another mini-game on exit. Every mini-game `dispose()` must detach and dispose all owned/reparented objects from `scene`, guard async loads with `mountEpoch`, and `manager.js` must purge shared world arrays (`clearWorldArrays()`) and transient VFX (`clearEffects()`) on exit.

### Rule 9: Multi-Sensory Game Feel & Polish
- **Juice Everything**: Every physical action, impact, jump, combat combo strike, and collectible pickup must trigger synchronized multi-sensory feedback:
  - **Audio**: Synthesized Web Audio API sound (chime, strike thump, thruster sweep, or click). Must unlock audio context gracefully on first user interaction.
  - **VFX**: Particle bursts, shockwave rings, or floating sparks.
  - **Feel**: Camera shake on heavy ground slams and explosions; brief hit-stop pause on heavy strikes.

### Rule 10: Strict Path Conventions & Version Cache-Busting
- **Documentation Paths**: In all markdown and documentation files, always use relative paths from the repository root (e.g., `docs/worksummary.md`, `assets/models/Rave_Rigged.glb`). Never use machine-specific absolute filesystem paths (`C:\...`, `/Users/...`) or `file:///` URLs.
- **Web Asset Paths**: In client scripts, always reference assets via `./assets/...`.
- **Cache Busting**: Increment version query parameters whenever updating scripts or models:
  - `<script type="module" src="./src/game.js?v=N"></script>` in `index.html`.
  - `'./assets/models/Rave_Rigged.glb?v=N'` in `src/player/model.js`.

---

## 3. Core Design Specifications & Mini-Game Roadmap

Rave Explorer features a **Central Hub** and a roster of **6 selected mini-games**:

```text
                     [01. SKYBOUND]           [02. CATAPULT]
                       (Sky-Blue)               (Orange)
                           \                       /
                            \                     /
     [03. THE VAULT] ------- [ CENTRAL ATRIUM ] ------- [04. OVERDRIVE]
        (Violet)             [ Spawn / Kiosk  ]            (Green)
                            /                     \
                           /                       \
                     [05. DEADEYE]            [06. RAMPAGE]
                       (Crimson)                 (Yellow)
```

### Mini-game Roster & Documentation Links

| ID | Mini-game | Genre / Mechanics | Spec Document |
| :--- | :--- | :--- | :--- |
| **01** | **Skybound** | Vertical parkour, moving platforms, launch pads | [Skybound Spec](docs/rave-explorer-design/minigames/01-skybound.md) |
| **02** | **Catapult** | Slingshot trajectory physics, target destructibles | [Catapult Spec](docs/rave-explorer-design/minigames/02-catapult.md) |
| **03** | **The Vault** | Escape room, pressure plates, laser grids, crates | [The Vault Spec](docs/rave-explorer-design/minigames/03-the-vault.md) |
| **04** | **Overdrive** | High-speed 3-lane runner, obstacle dodge & slide | [Overdrive Spec](docs/rave-explorer-design/minigames/04-overdrive.md) |
| **05** | **Deadeye** | First-person target gallery, reticle free-aiming | [Deadeye Spec](docs/rave-explorer-design/minigames/05-deadeye.md) |
| **06** | **Rampage** | Environmental destruction, combat combo attacks | [Rampage Spec](docs/rave-explorer-design/minigames/06-rampage.md) |

For complete layout details, rules, and backlog ideas, see [Central Hub & Mini-game Design Overview](docs/rave-explorer-design/README.md) and the [Phased Implementation Plan](docs/rave-explorer-design/implementation-plan.md).

### Mini-Game Standard Lifecycle Contract

All mini-games must conform to the unified lifecycle interface:

1. `mount(context)`: Register world colliders, props, and camera mode using active `mountEpoch`.
2. `start()`: Begin active timers, physics loops, and mini-game-specific input bindings.
3. `update(dt)`: Step world-specific physics/moving platforms, evaluate win/loss conditions.
4. `finish(result)`: Emit terminal result and award completion tokens via `progress.js`.
5. `dispose()`: Release all event listeners, unregister colliders, detach held objects, unlock pointer, and restore default third-person camera & OrbitControls.

---

## 4. Web Runtime Module Map

```text
src/
  game.js                   # Boot and frame update order
  game/                     # Input, interaction prompts, camera follow, world switching
  player.js                 # Public player functions, constants and live state exports
  player/
    model.js, rig.js        # GLB loading, skeleton, sockets and mixer setup
    animation.js, clips.js  # Blending, procedural poses and upper-body masking
    controller.js           # Reset, frame simulation and movement integration
    locomotion.js           # Jump, dash, roll, mantle and launch actions
    combat.js, emotes.js    # Attacks, guard, wave and victory
    carrying.js             # Grab, place, throw and notify the active game
    slingshot.js            # Aim and launch velocity
    trajectory.js           # Arc collision prediction and preview
    tuning.js, *State.js    # Action constants and shared live state
  physics/                  # Physics constants, collision resolution and dynamic props
  scene.js, audio.js, effects.js
  ui.js                     # Public HUD and dialog API
  ui/                       # HUD, terminal, mini-game dialogs and Vault keypad
  style.css, styles/        # Stylesheet entry and ordered CSS sections
  worlds/
    worldState.js           # Active world, colliders, props and interaction registries
    assetPaths.js           # Curated asset kit paths
    hub/, arena/, scifi/, outpost/
                            # Each world.js owns its lifecycle and coordinates local modules
  minigames/
    manager.js, registry.js, progress.js
    resources.js            # GLTF loading and tracked Three.js resources for Skybound/Catapult
    skybound/               # Course layout, geometry, platforms and checkpoints
    catapult/               # Layouts, yard, projectiles, targets and scoring
    vault/                  # Environment, HUD, power cells, security mechanisms and escape rules
  arena.js                  # Earlier standalone arena implementation
tests/
  module-integrity.test.mjs # Static ESM graph, public exports, CSS, asset & doc checks
  e2e-browser.py            # Headless browser E2E suite (worlds, player, mini-games, viewports)
```

---

## 5. Specialized Technical Documentation Reference

Detailed technical deep dives have been separated into dedicated documentation files to maintain focus and depth:

- [Rigging & Animation Technical Specification](docs/rigging-and-animation.md): 62-bone armature hierarchy, bone constraints, neutral posture rules, 17-animation catalog, and Blender export script.
- [3D Rendering, Performance & Responsiveness Guidelines](docs/rendering-and-performance.md): Anti-Z-fighting, shadow bias calibration, alpha sorting, viewport resize, mobile UI responsiveness, and GPU memory disposal.
- [Physics, World Building & Asset Discipline](docs/physics-and-world-building.md): Collision registries, dynamic physics props, CC0 modular kits, instancing, and asset gap escalation protocol.
- [Central Hub & Mini-game Design Overview](docs/rave-explorer-design/README.md): Hub layout, district visual language, and 14 mini-game design specifications.
- [Phased Implementation Plan](docs/rave-explorer-design/implementation-plan.md): Step-by-step development waves, asset audits, and risk mitigation strategies.
- [Project Tasklist & TODO](docs/rave-explorer-design/tasklist.md): Active progress tracker and milestone checklist for hub and mini-game delivery.
- [Work Summary & Changelog](docs/worksummary.md): Technical changelog, bone hierarchy reference, and Blender export history.
- [Future Improvements & Roadmap](docs/improvements.md): Dynamic visor face emotes, synthesized robotic audio, and game feel enhancements.

---

## 6. Agent Pre-Flight Verification Checklist

Before reporting completion on any task, every agent must execute the following checks:

1. [ ] **Colliders & Physics Check**: Verify that all newly added objects, platforms, and props have active colliders in `worldState.js` and do not allow player or prop pass-through.
2. [ ] **3D Rendering Check**: Verify in the browser that there is no Z-fighting, shadow acne, inverted normals, or alpha sorting glitching on new meshes and materials.
3. [ ] **Asset Reusability Check**: Ensure new assets utilize modular kits from `assets/kits/` (via `ASSET_KITS`) or shared material/geometry instances instead of redundant duplicate meshes.
4. [ ] **Decoupled Architecture Check**: Ensure new features cleanly integrate through registries, lifecycle hooks, or managers without tightly coupling modules.
5. [ ] **Human Biomechanics Check**: If animations or poses were modified, visually verify in Blender via `look` (front, side, three-quarter) that limbs swing oppositely, elbows flex forward, knees bend backward, and palms face inward.
6. [ ] **Asset Gap Escalation**: If any needed asset, animation, or Blender extension was missing, verify it was clearly communicated to the user with actionable requirements.
7. [ ] **Responsiveness Check**: Verify that resizing the browser window cleanly updates camera projection and that HUD elements remain legible and positioned properly across aspect ratios.
8. [ ] **Lifecycle & Memory Hygiene Check**: When adding or modifying worlds/mini-games, verify clean enter/exit/retry cycles with no leaked DOM listeners, timers, colliders, or undisposed geometries/materials.
9. [ ] **Path & Cache Busting Check**: Verify all documentation links use repository-relative paths (`docs/...`, `assets/...`) and that asset/script URLs have updated version queries (`?v=N`).
10. [ ] **Documentation Sync**: Update [docs/worksummary.md](docs/worksummary.md) or relevant design specs when new systems or animations are delivered.
