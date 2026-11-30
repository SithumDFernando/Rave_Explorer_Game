# 01 — Skybound

**Status:** Selected — proposed Wave 1  
**Estimated relative effort:** Low–medium  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

A vertical parkour course through floating ruins and mechanical platforms.

## 2. Environment and level layout

Sky-blue accents, open sky, floating stone or metal terraces, a visible summit. Use a safe introductory platform, then a vertical route with clear landing surfaces.

## 3. Existing mechanics to reuse

Walk/run, jump/double jump, dash, mantle (verify), third-person camera, current floor/ramp collision and energy-core feedback.

## 4. MVP gameplay rules and progression

1. Enter a practice deck with a safe jump and dash tutorial; start the timed course at a marked gate.
2. Cross static gaps, climb terraces, then traverse one moving platform section. Touch checkpoints in order; falling respawns at the latest checkpoint.
3. Reach the summit finish gate after all checkpoints. Record active completion time, falls and optional collectibles; allow immediate retry. No mandatory crouch.
4. Beginner route: wide platforms and frequent checkpoints. Advanced route: tighter gaps and alternate shortcuts, calibrated using measured movement reach.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Static decks, ramps, pillars, bridges, decorative ruins | Existing Kenney Nature Kit (`bridge_wood.glb`, `bridge_stone.glb`, `platform_*`, `statue_obelisk.glb`); existing arena geometry |
| Required | Moving platform, rails, checkpoint, finish gate, fall plane | Procedural boxes, emissive rings, signs, collision volumes |
| Optional | Trees, clouds, laser gates, disappearing tiles | Kenney Nature Kit; procedural sky/fog and hazard meshes |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Greybox a 5–8 checkpoint course; measure jump/dash reach before placing gaps.
2. Add checkpoint triggers, kill plane and timer; respawn with zero vertical velocity and safe facing.
3. For moving platforms, apply platform displacement to grounded player and update support/collision volumes; test edges and ceiling interactions.
4. Decorate only after course is completable; avoid camera obstruction.

## 7. Acceptance tests

- [ ] Complete the course using existing movement; no unavoidable jumps or crouch requirements.
- [ ] Falls restore latest checkpoint, not the whole course; timer and retry behave consistently.
- [ ] Moving platform does not slide out under an idle grounded Rave or leave stale colliders.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Multiple routes, rotating platforms, disappearing tiles, ghost replay, optional speed medals.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
