# AGENTS.md — AI Agent Guidelines & Architecture Manual

This document establishes the binding rules, operational directives, and documentation map for all AI agents working on the **Rave Explorer** codebase.

---

## 1. Project Mission & Tech Stack

**Rave Explorer** is a 3D character pipeline and interactive browser adventure featuring **Rave**, a chibi humanoid mecha mascot robot, built for the **Robogames 2027** project.

- **3D Modeling & Rigging**: Blender 5.0 (automated via Blender Python `bpy` & Blender MCP Server on port `9876`).
- **Runtime Web Engine**: Three.js (`v0.170.0` via browser ES module importmap in `index.html`).
- **Current Direction (Storyline Transition)**: Transitioning from the existing Central Hub and mini-games prototype (`docs/rave-explorer-design/`) into a connected, story-driven third-person sci-fi adventure across an abandoned robotics research facility (`docs/narrative/`). New facility work begins with an isolated `S01` Activation Chamber → `S02` Central Atrium vertical slice (`docs/narrative/production/world_architecture_v01/README.md`) while preserving existing Hub, Practice Arena, Scrapyard Oasis, and mini-game routes unless explicitly replaced.
- **Storyline Guardrails**: Respect `AGREED` vs. `PROPOSED` / `OPEN` statuses in `docs/narrative/README.md`. Preserve the current character model (`assets/models/Rave_Rebuilt_V1.glb`) and baseline worlds, avoid inventing unapproved lore or early exterior spoilers, and treat concept art as visual intent rather than exact geometry or dimensions.

---

## 2. Core Directives & Mandatory Agent Rules

These rules are non-negotiable. Every agent must adhere to them on every task.

### Rule 1: Mandatory Object Colliders & Physics Simulation
- **Universal Collision Mandate**: Always add object colliders and apply physical interactions to all solid world geometry, barriers, platforms, ramps, obstacles, and dynamic props unless explicitly instructed otherwise by the user.
- **No Ghost Meshes**: Never place visual-only solid geometry that the player or objects can pass through. Every solid mesh must be registered in the centralized collision system (`src/worlds/worldState.js`).
- **Dynamic Physics Props**: Movable objects (crates, throwable items, balls, debris) must simulate realistic Newtonian mechanics (gravity, velocity integration, ground penetration resolution, friction damping, restitution bounciness).
- *Deep Dive*: See [Physics, World Building & Asset Discipline](docs/spec/physics-and-world-building.md).

### Rule 2: 3D Rendering Quality & Glitch Elimination
- **Zero Z-Fighting**: Maintain tight camera clip bounds (`camera.near = 0.1`, `camera.far = 250.0`). Never place two geometric planes at identical coordinates; offset decals by `0.005`–`0.01` units or use `polygonOffset`.
- **Shadow Quality**: Prevent shadow acne and detached shadows (peter-panning) by balancing directional light `shadow.bias = -0.0004` and `shadow.normalBias = 0.02`. Fit shadow camera frustums snugly around the active arena.
- **Transparency & Alpha Sorting**: Transparent surfaces must not glitch through each other. Use `alphaTest: 0.5` with `depthWrite: true` for cutout textures, `THREE.AdditiveBlending` with `depthWrite: false` for energy shields/thrusters, and explicit `renderOrder` for layered transparent materials.
- **Normal & Culling Integrity**: Verify outward-facing normals and CCW face winding. Avoid indiscriminate `THREE.DoubleSide` usage. Compute bounding spheres (`geometry.computeBoundingSphere()`) on modified geometries to prevent frustum pop-in.
- *Deep Dive*: See [3D Rendering, Performance & Responsiveness Guidelines](docs/spec/rendering-and-performance.md).

### Rule 3: Reusable Assets & Modular Kit Discipline
- **Reuse Over Reinvention**: Always prefer reusable assets, shared geometries, shared materials, and modular CC0 kits over one-off primitives or duplicated mesh models.
- **Kit Hierarchy**: Prioritize standardized assets from `assets/kits/` (curated, git-tracked CC0/Standard subsets organized into `scifi_architecture/`, `industrial/`, `scifi_props/`, `robots/`, `nature_ruins/`, `clutter/`, referenced via `ASSET_KITS` in `src/worlds/assetPaths.js`; raw source packs remain archived in `assets/external/`). Note: 40 Kenney `.glb` files in `scifi_architecture/` and `industrial/` declare an unresolved `Textures/colormap.png` reference; inspect or resolve before relying on them in storyline sectors.
- **Instancing & Texture Hygiene**: Clone preloaded models and share material instances across repeated props (e.g., crates, coins, pillars). Use `THREE.InstancedMesh` for repeated scene elements to minimize GPU draw calls.
- *Deep Dive*: See [Physics, World Building & Asset Discipline](docs/spec/physics-and-world-building.md).

### Rule 4: Loosely Coupled, Modular Architecture
- **Separation of Concerns**: Keep runtime modules decoupled across `src/scene.js`, `src/game.js` (`src/game/`), `src/player.js` (`src/player/`), `src/physics/`, `src/ui.js` (`src/ui/`), `src/audio.js`, `src/effects.js`, `src/worlds/worldState.js`, standalone world folders under `src/worlds/`, and mini-game modules under `src/minigames/` governed by the lifecycle contract (`mount`, `start`, `update`, `finish`, `dispose`).
- **No Circular or Tight Bindings**: Systems should interact through state registries, lifecycle callbacks, or events rather than direct hardcoded cross-dependencies.
- *Deep Dive*: See [Runtime Architecture & Lifecycle Spec](docs/spec/runtime-architecture.md).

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
- *Deep Dive*: See [Rigging & Animation Technical Specification](docs/spec/rigging-and-animation.md).

### Rule 6: Proactive Escalation for Missing Assets, Animations & Tooling
- **Speak Up Early**: If completing a feature, sector, or mini-game requires:
  - 3D models, props, or texture maps not available in the project,
  - Animation actions or keyframes that cannot be cleanly achieved with the current rig,
  - Blender add-ons, extensions, or capabilities that require manual installation or configuration,
- **Action**: Immediately flag the gap to the user in chat. Detail the exact specifications needed (poly count, bone targets, format, or extension name) and propose clean fallback options rather than silently hacking a broken workaround.

### Rule 7: Responsive Design & Cross-Device UI/UX
- **Aspect Ratio Agility**: The 3D viewport and HUD must adapt seamlessly to ultrawide screens, standard 16:9 displays, square viewports, and mobile aspect ratios upon window resize (`camera.aspect` and `camera.updateProjectionMatrix()`).
- **DPR Capping**: Clamp device pixel ratio (`Math.min(window.devicePixelRatio, 2.0)`) to protect mobile and laptop GPUs from fill-rate exhaustion.
- **Fluid UI Scaling**: Use `clamp()`, `rem`, and safe area insets (`env(safe-area-inset-*)`) in CSS for all cyber HUD elements.
- **Input Parity & Pointer Lock Hygiene**: Desktop keys (`WASD`, `Space`, `Shift`, `F`, `G`, `Q`, `B`) must have mobile touch equivalents. Pointer lock in first-person modes must be cleanly released on menu pause or world exit.
- *Deep Dive*: See [3D Rendering, Performance & Responsiveness Guidelines](docs/spec/rendering-and-performance.md).

### Rule 8: WebGL Memory Hygiene & Lifecycle Discipline (Zero-Leak Rule)
- **Lifecycle Cleanup**: When switching worlds or exiting a mini-game, every component must cleanly dispose of its assets (`geometry.dispose()`, `material.dispose()`).
- **Listener Hygiene**: Remove all window/document event listeners, cancel active `requestAnimationFrame` IDs, and clear intervals or timers on world unmount.
- **Collider Purging**: Unregister transient colliders and clear dynamic prop arrays (`clearWorldArrays()`) to prevent ghost collisions in subsequent worlds.
- **World Asset Isolation**: Assets spawned or reparented by a world or mini-game (including thrown props, balls, crates, projectiles, and async-loaded models) must never leak into the Hub or subsequent worlds on exit. Every `dispose()` / `unmount()` must detach and dispose all owned/reparented objects from `scene`, guard async loads with `mountEpoch`, and world transitions must purge shared world arrays (`clearWorldArrays()`) and transient VFX (`clearEffects()`).

### Rule 9: Multi-Sensory Game Feel & Polish
- **Juice Everything**: Every physical action, impact, jump, combat combo strike, and collectible pickup must trigger synchronized multi-sensory feedback:
  - **Audio**: Synthesized Web Audio API sound (chime, strike thump, thruster sweep, or click). Must unlock audio context gracefully on first user interaction.
  - **VFX**: Particle bursts, shockwave rings, or floating sparks.
  - **Feel**: Camera shake on heavy ground slams and explosions; brief hit-stop pause on heavy strikes.

### Rule 10: Strict Path Conventions & Version Cache-Busting
- **Documentation Paths**: In all markdown and documentation files, always use relative paths from the repository root (e.g., `docs/worksummary.md`, `assets/models/Rave_Rebuilt_V1.glb`). Never use machine-specific absolute filesystem paths (`C:\...`, `/Users/...`) or `file:///` URLs.
- **Web Asset Paths**: In client scripts, always reference assets via `./assets/...`.
- **Cache Busting**: Increment version query parameters whenever updating scripts or models:
  - `<script type="module" src="./src/game.js?v=N"></script>` in `index.html`.
  - `'./assets/models/Rave_Rebuilt_V1.glb?v=N'` in `src/player/model.js`.

---

## 3. Specifications & Documentation Reference

For full architecture and context without duplicating detail here, consult:

- **Technical Specs (`docs/spec/`)**:
  - [Rigging & Animation Technical Specification](docs/spec/rigging-and-animation.md)
  - [3D Rendering, Performance & Responsiveness Guidelines](docs/spec/rendering-and-performance.md)
  - [Physics, World Building & Asset Discipline](docs/spec/physics-and-world-building.md)
  - [Runtime Architecture & Lifecycle Spec](docs/spec/runtime-architecture.md) (module map, lifecycle contract, preview routes, test commands)
- **Storyline & World Production (`docs/narrative/`)**:
  - [Narrative & World Production Overview](docs/narrative/README.md) & [Project Overview](docs/narrative/00_overview.md)
  - [Facility Architecture V01 (S01–S02 Blueprint)](docs/narrative/production/world_architecture_v01/README.md)
- **Baseline Design, Character & Tracking**:
  - [Documentation Directory](docs/README.md) | [Assets Directory](assets/README.md)
  - [Central Hub & Mini-game Design](docs/rave-explorer-design/README.md) | [Rave Rebuild](docs/Rave%20Rebuild/README.md)
  - [Work Summary & Changelog](docs/worksummary.md) | [Open Fixes](docs/fixes.md) | [Future Improvements](docs/improvements.md)

---

## 4. Agent Pre-Flight Verification Checklist

Before reporting completion on any task, verify:

1. [ ] **Colliders & Physics**: All new solid geometry, platforms, and props have active colliders in `worldState.js` with no pass-through.
2. [ ] **3D Rendering**: No Z-fighting, shadow acne, inverted normals, or alpha sorting glitches in the browser.
3. [ ] **Asset Reusability**: New assets reuse modular kits from `assets/kits/` (`ASSET_KITS`) or shared geometries/materials/instancing.
4. [ ] **Decoupled Architecture**: New features integrate cleanly via registries, lifecycle hooks, or managers without tight cross-module bindings.
5. [ ] **Human Biomechanics**: Modified animations/poses verified in Blender via `look` (opposing limb swings, forward elbows, backward knees, inward palms).
6. [ ] **Asset Gap Escalation**: Any missing asset, animation, or Blender capability clearly escalated to the user.
7. [ ] **Responsiveness**: Browser resize updates camera projection and HUD stays legible across desktop and mobile viewports.
8. [ ] **Lifecycle & Memory Hygiene**: Clean enter/exit/retry cycles with zero leaked DOM listeners, timers, colliders, or undisposed geometries/materials.
9. [ ] **Path & Cache Busting**: Docs use repo-relative paths and modified script/model URLs bump `?v=N`.
10. [ ] **Documentation & Tests**: Run `node --test tests/module-integrity.test.mjs` (and `python tests/e2e-browser.py` for runtime changes) and sync [docs/worksummary.md](docs/worksummary.md) when systems change.
