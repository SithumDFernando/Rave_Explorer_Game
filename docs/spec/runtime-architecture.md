# Rave Explorer — Runtime Architecture & Lifecycle Spec

This specification documents the browser runtime layout (`src/` and `tests/`), world and mini-game lifecycle contracts, preview entry points, and verification commands.

---

## 1. Web Runtime Module Map

```text
index.html                      # Importmap (Three.js v0.170.0), DOM HUD/modals, cache-busted module boot
low-poly/index.html             # Preview route loading Rave_LowPoly.glb in Practice Arena
rebuilt/index.html              # Preview route loading Rave_Rebuilt.glb with Visor & Gesture Tester
texture-test/index.html         # Preview route loading Rave_Rebuilt_TextureTest.glb
shape-test/index.html           # Preview route loading Rave_Rebuilt_ShapeTest.glb
src/
  game.js                       # Boot sequence, frame update loop, showcase & follow-camera coordination
  game/                         # input.js, interactions.js, cameraFollow.js, worldSwitch.js
  player.js                     # Public player API, physics constants, action triggers & state exports
  player/                       # model.js, rig.js, animation.js, clips.js, controller.js,
                                # locomotion.js, combat.js, emotes.js, carrying.js, slingshot.js,
                                # trajectory.js, gesturePreview.js, shapePreview.js, visorExpressions.js,
                                # visorTester.js, tuning.js, *State.js
  physics/                      # constants.js, collisions.js, dynamicProps.js
  scene.js                      # Pure Three.js scene, camera, lighting, renderer & atmosphere helpers
  audio.js, effects.js          # Web Audio API synthesis, pooled particle bursts & shockwaves
  ui.js, ui/                    # HUD, mainMenu.js, minigameDialogs.js, touchControls.js, vaultDialogs.js
  style.css, styles/            # Ordered CSS partials (base, hud, menu, controls, dialogs, touch, aim, vault, visor-tester)
  worlds/
    worldState.js               # Active world, colliders, cameraColliders, dynamic props & interactables
    assetPaths.js               # Centralized ASSET_KITS paths under ./assets/kits/
    hub/, arena/, scifi/, outpost/
                                # Each world.js owns its lifecycle and coordinates local modules
    *World.js, scifiPlayground.js
                                # Backwards-compatible re-exports of world modules
  minigames/
    manager.js                  # State machine: HUB -> READY -> PLAYING -> PAUSED -> RESULT -> HUB
    registry.js                 # Core 6 + Bonus Arcade metadata & lazy world factories
    progress.js                 # LocalStorage completion tokens & personal best persistence
    resources.js                # GLTF cache/loading helpers & tracked Three.js resource disposal
    skybound/, catapult/, vault/, overdrive/, deadeye/, rampage/
                                # Core 6 mini-game worlds
    gravityBall/, floorIsLava/, factoryFrenzy/, theLabyrinth/,
    ghostProtocol/, beatCircuit/, botBash/, gravityGolf/
                                # Bonus Arcade (optional) mini-game worlds
tests/
  module-integrity.test.mjs     # Static ESM graph, export, CSS, asset kit, config & doc path checks
  e2e-browser.py                # Headless Chromium E2E suite (worlds, player, mini-games, viewports, heap/FPS)
```

---

## 2. World & Mini-Game Lifecycle Contract

Every standalone world and mini-game module must preserve clean isolation when switching worlds:

1. **`mount(context)`**: Register geometry, colliders, dynamic props, interactables, and camera settings using the active `mountEpoch` guard so stale async GLB/glTF loads abort safely.
2. **`start()`**: Start timers, physics loops, and mode-specific input handlers.
3. **`update(dt)`**: Advance moving platforms, hazards, targets, and win/loss conditions using clamped frame deltas.
4. **`finish(result)`**: Emit terminal outcome and record completion tokens/bests via `src/minigames/progress.js` (storyline worlds may use dedicated progression state rather than mini-game tokens).
5. **`dispose()` / `unmount()`**:
   - Detach and dispose all owned/reparented Three.js meshes, geometries, materials, and textures.
   - Remove custom window/document listeners and clear timers or intervals.
   - Release pointer lock and restore third-person `OrbitControls`, `resetAtmosphere()`, and default locomotion/camera hooks.
   - Let `src/minigames/manager.js` and `src/game/worldSwitch.js` purge shared registries via `clearWorldArrays()` and `clearEffects()`.

---

## 3. Existing Prototype Baseline vs. Storyline Transition

The current default boot opens the Main Menu over the **Central Hub** (`src/worlds/hub/world.js`) wired to 6 core mini-game portals (`01` Skybound through `06` Rampage), 8 Bonus Arcade trials (`07` Gravity Ball through `14` Gravity Golf), **Practice Arena** (`arena`), and **Scrapyard Oasis** (`outpost`). Full specs live in [docs/rave-explorer-design/README.md](../rave-explorer-design/README.md).

As development transitions toward the facility campaign (`S01`–`S08` in [docs/narrative/README.md](../narrative/README.md)), new storyline sectors must be introduced incrementally (for example as opt-in world registrations under `src/worlds/` per [docs/narrative/production/world_architecture_v01/08_implementation_plan.md](../narrative/production/world_architecture_v01/08_implementation_plan.md)) without breaking existing baseline routes, player controllers, or mini-game lifecycles unless explicitly approved.

---

## 4. Verification Commands

Run both checks from the repository root after structural or runtime changes:

```bash
node --test tests/module-integrity.test.mjs
python tests/e2e-browser.py
```

For hardware GPU frame-time sampling in headless Chrome, set `RAVE_QA_HARDWARE=1`.
