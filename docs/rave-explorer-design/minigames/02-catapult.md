# 02 — Catapult

**Status:** Selected — proposed Wave 1  
**Estimated relative effort:** Low–medium for targets; higher for full physics stacking  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

Angry Birds-inspired 3D projectile challenges.

## 2. Environment and level layout

Orange industrial proving yard with marked launch bays, elevated targets and safe boundaries; keep a clear view of the arc.

## 3. Existing mechanics to reuse

G grab, right-mouse drag slingshot with frozen camera, pitch scroll, trajectory beads, impact reticle, light/heavy projectile velocities and existing crate bounce/impulse.

## 4. MVP gameplay rules and progression

1. Pick a projectile from a dispenser and stand in a launch bay. Face the target, drag right mouse, adjust pitch and release to throw; retain front-180-degree constraint.
2. Hit marked targets in three authored layouts: open target, elevated target, target behind cover. A target awards points only on a valid projectile impact; optional knock-off platforms add variety.
3. Prototype rule: five throws per layout, hit all mandatory targets to clear; canceled drags do not consume a throw. Finish after the last projectile settles or a bounded timeout.
4. Record score, hits and throws used; reset projectile/target states between layouts.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Throwable light cubes and heavy crates | Existing procedural mini-cubes and `Prop_Crate.gltf` / `Prop_Crate_Large.gltf` if present |
| Required | Targets, hoops, barriers, launch bay, dispenser | Procedural rings, plates, boxes, signage and trigger volumes |
| Required | Floor, ramps, walls, outdoor props | Existing arena, Kenney modular space / outpost assets |
| Optional | Towers, breakable blocks, reactive containers | Procedural blocks; use simple scripted toppling first; full rigid-body solver only if needed |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Reuse the current trajectory and collision model rather than implementing a second throw controller.
2. Expose one validated projectile-hit event with object IDs, relative speed and target; prevent duplicate scoring on bounce.
3. Build three target layouts and finite ammunition; provide safe pickup/spawn and recovery for missed projectiles.
4. Test arc preview against actual impacts. If tower stacking is unstable, keep authored knock-off targets instead of promising physical destruction.

## 7. Acceptance tests

- [ ] Each layout can be cleared within the attempt limit with current throw controls.
- [ ] Preview respects obstacles; canceled aim is free; a single target cannot score repeatedly.
- [ ] Retry restores all targets/projectiles and clears carried/airborne objects.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Destructible towers, chain reactions, bouncing projectiles, trick-shot medals, limited projectile types.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
