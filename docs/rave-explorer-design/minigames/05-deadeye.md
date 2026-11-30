# 05 — Deadeye

**Status:** Selected — proposed Wave 2  
**Estimated relative effort:** Low–medium  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

A first-person stationary energy target gallery.

## 2. Environment and level layout

Magenta/cyan simulation chamber with a console, range lanes and glowing target panels. Mounted emitter, not a new handheld weapon or character rig.

## 3. Existing mechanics to reuse

Existing scene/camera/renderer, terminal interaction and effects; first-person aiming, raycast targets and input context are new.

## 4. MVP gameplay rules and progression

1. Approach a console and press T to enter station. Switch to first-person camera at the mounted emitter, hide Rave if needed, show crosshair and instructions; start on user confirmation.
2. Aim with mouse (pointer lock or bounded drag fallback) and left click to fire a simulated energy pulse. Targets appear at different positions or move along simple paths.
3. Suggested first round: 45 seconds, 20 shots; normal target = 100, moving target = 150, miss = 0; count each target only once and report accuracy.
4. Finish on timer or ammunition exhaustion; Escape exits aim/pause safely, result offers retry or hub.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Range room, floor, walls, console | Existing modular space / Quaternius `Prop_Computer.gltf` |
| Required | Emitter, circular targets, moving target rails, crosshair | Procedural shapes, emissive materials, HTML overlay |
| Required | Occluding barriers, pulse and impact effects | Procedural; reuse existing particle system |
| Optional | Floating drone target | Existing `Enemy_EyeDrone.gltf` or primitive disk; no enemy AI required |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Add exclusive aim input mode; disable player punches/throw/orbit during gallery. Request pointer lock only after a user gesture; handle browser denial and loss.
2. Raycast from camera through crosshair against registered targets and occluders; no scoring through walls.
3. Spawn deterministic target patterns, cooldown, shots and hit/miss stats; reuse effects for visible feedback.
4. Restore camera transform, controls, player visibility, mouse listeners and pointer-lock state on every exit.

## 7. Acceptance tests

- [ ] Aim and fire at static/moving targets; occlusion and score are correct.
- [ ] No melee attack or orbit triggers while shooting; miss and ammo stats correct.
- [ ] Escape/focus loss/lock denial are recoverable and hub camera is restored.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Precision rounds, target color rules, combo multiplier, moving platform gallery, limited energy recharge.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
