# 08 · Smallest playable facility handoff

**Future work only.** The change should be removable by deleting one world registration, its modules and dedicated tests. No minigame registry entry, Hub portal, world menu card, save schema, player fork or Blender dependency.

## 1. Establish a baseline and register

- Read the current project instructions and record existing worktree changes. Run `node --test tests/module-integrity.test.mjs` and `python tests/e2e-browser.py` before and after. The browser suite serves the project and uses a Chromium-family browser with Python websocket support. Record any pre-existing failures separately.
- Create `src/worlds/facility/world.js` exporting createFacilityWorld. Keep layout constants in `src/worlds/facility/layout.js`, mesh/proxy construction in `src/worlds/facility/geometry.js` and the small door state machine in `src/worlds/facility/door.js`. No new framework. Follow `src/worlds/hub/world.js` for a persistent factory instance with fresh per-mount resources.
- In `src/game/worldSwitch.js` import the factory and add the facility key to worlds. Inject a recovery callback from this coordinator that clears input and calls resetPlayerToWorld for the active facility. Do not import worldSwitch from the world. `src/game.js` already validates urlWorld with Object.hasOwn, mounts before Rave loads and resets after load. Preserve normal Hub/menu boot, explicit world URLs, the arena model-playtest default and unknown-world fallback.
- Return id facility, name Facility, spawnPosition (0,0,1), spawnYaw Math.PI, baseFloorY −30, floorSurface metal, resetButtonLabel and mount(ui), update(dt, elapsed, raveObj, ui), reset(ui), unmount(). No overrideLocomotion. Increment the current `index.html` game.js query once for future script changes (observed v75). Leave model URLs alone.

## 2. Build the continuous route

Use [06](06_S01_S02_greybox_blueprint.md) as the single coordinate contract. Mount one group under scene. Share unit-box geometry and a small material set. Generate floor support, wall segments, opaque camera meshes, high screens and sealed background from the same dimensions. Preserve all four internal seams. Register immediately, before the first playable frame. Use `src/scene.js` atmosphere helpers and local emissive cues. No external loads required.

Keep default follow. Validate the reset boom at the south wall and the turns at both zoom extremes. If the 1.2 minimum clips, use the world's updateCamera hook to invoke updateFollowCamera once, then shorten against the nearest opaque center/corner hit with near-plane clearance and return true. Avoid raycasting from inside a wall after target lag. Re-anchor to the live player when necessary. The main-menu showcase bypasses that hook in `src/game.js`. If the menu test fails, apply an optional world-specific clearance pass after showcase positioning, leaving other worlds unchanged. Check camera recovery after moving back into open space.

## 3. One interaction and three door states

Register one record in interactables from `src/worlds/worldState.js`. Supply id, THREE.Vector3 position, radius, getLabel and onInteract. `src/game/interactions.js` chooses nearest by 3D distance and checks membership on trigger. No line-of-sight filter is supplied. Keep the trigger entirely accessible from S01 and recheck current range, mounted state and closed state on use. Remove the record by identity once accepted, restore exactly once on explicit reset.

`src/game/input.js` maps KeyT and touch interact to triggerNearestInteractable. `src/ui/touchControls.js` falls back to sandbox with Use. Reuse that layout initially to retain existing actions. `src/ui/hud.js` converts the leading [T] into Use on touch. Use ui.setStats with empty carriedLabel and coresLabel and one objective. Avoid the Sci-Fi terminal modal and global toggle. Use playUiCue from `src/audio.js` with an indicator change and a restrained existing burst from `src/effects.js` at the console. Confirm a single cue per accepted action.

| State | Visual and physical contract |
|---|---|
| Closed | t = 0, leaves meet, opening blocker registered once, console available |
| Opening | Advance t = min(1, t + dt/0.9). Fraction f = t²(3−2t). Set each absolute X to ±(0.75 + 1.60f). Update mesh matrices for camera. Keep full blocker until both inner edges clear jambs. Ignore repeated input. |
| Open | At clearance remove only the owned blocker by identity, guarding against index −1. Finish travel to t = 1. Keep jambs, leaves in pockets and free return passage. No automatic close. |

The blocker represents the entire opening while obstructed. Do not add a second stationary box or a camera mesh across the open gap. Player physics runs before world.update in `src/game.js`, so a newly cleared passage is usable on the next physics tick. Keep access local. Update the objective to “Reach the overlook” then “Atrium reached” once grounded inside the endpoint. No result modal, rewards or persistence.

## 4. Reset, recovery and exit

- Before load, tolerate null raveObj. Skip state advancement during the main menu if the interaction should freeze. The existing loop suppresses input but still calls ordinary world updates. Use dt, never a separate timer.
- Explicit Reset already calls resetPlayer, world.reset and resetPlayerToWorld in the coordinator. Close and re-arm once, clear endpoint and prompt, restore the start objective and remove transient feedback. Do not remount or append duplicate colliders. On accidental fall or escape use the injected recovery only, leaving access intact. Guard repeated recovery and stale callbacks.
- On unmount invalidate mounted and epoch, detach the group, dispose owned geometry/materials/textures/instance data, release independent camera proxies and null references. Restore atmosphere and any camera settings, hide prompt and facility HUD state. The switcher already invokes clearWorldArrays, clearEffects and clearInputKeys before mounting the next world. Avoid global clears from late callbacks. Do not add another animation loop, listener, pointer lock or interval.
- If later adding async assets, guard success and failure with mountEpoch. Dispose stale owned results and leave the solid fallback usable on failure. Document the implemented change in `docs/worksummary.md` only in the future implementation task if permitted.

## 5. Acceptance matrix

Extend `tests/e2e-browser.py` using its existing browser evaluation and switchWorld pattern. Exercise actual keys and touch events as well as direct state inspection. Use recorded positions and screenshots instead of a pass based solely on a loaded canvas.

| Check | Pass condition |
|---|---|
| Boot | Plain URL shows Hub/menu. Explicit facility loads matching Rave and spawn with no menu. Arena, Sci-Fi, Outpost, model previews and invalid-world fallback behave as before. |
| Closed | Remote T/Use has no effect. Walking, dashing, rolling and jumping into the seam never cross it. No prompt through a wall. |
| Activate | Keyboard T and a separate touch Use run each open once. Hold, spam, walk away, reset mid-slide and resume from menu. Check blocker count, midpoint positions, final opening and camera ray passage. |
| Traverse | Walk the full route without teleport, jumping or another input objective. Reverse across seams. Trigger endpoint once, leave and return. Confirm same mount and no progress writes. |
| Containment | Try props, corners, rail ends, diagonal dash, airborne mantle and low frame rate. Force an out-of-bounds position. Verify one safe reset, preserved access, stable camera and no stuck input. |
| Visual | Capture spawn, activation, bends, threshold, endpoint and reverse. No exterior, early tower, coplanar flicker, missing faces, shadow artifacts, glass sorting errors or near-plane leaks. Landmark remains readable against fog. |
| Responsive | Resize live to 1920×1080, 2560×1080, 900×900 and 390×844, then landscape touch. Projection and HUD update, stick and Use remain usable, orbit and menu resume work. |
| Lifecycle | Repeat facility → Hub → facility at least five times, including exit mid-slide. Compare same-world registry counts, prompts, scene children, controls, atmosphere, timers, listeners and renderer memory after warmup. No duplicate cues or rising retained resources. |
| Regression | Run existing minigame enter/retry/exit and progress assertions. Compare storage before and after facility-only play. Report errors, network failures, browser limitations and unrun checks explicitly. |

**Stop at the overlook.** Do not build the lower court as gameplay, add a checkpoint system, author dialogue or turn the proposal into final art.
