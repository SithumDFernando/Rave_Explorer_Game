# 09 — Factory Frenzy

**Status:** Not selected — optional backlog  
**Estimated relative effort:** Low–medium  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

Sort factory packages into matching destinations under time pressure.

## 2. Environment and level layout

Bright industrial logistics hall with conveyors, color/icon-coded bins, switches and animated machinery.

## 3. Existing mechanics to reuse

Existing conveyor animation, grab/carry, T interact, outpost levers/buttons and props.

## 4. MVP gameplay rules and progression

1. Packages arrive on one conveyor; grab one at a time and place it in the matching bin using contextual T.
2. Use both shape and color labels. Correct delivery scores, wrong bin rejects or deducts points; missed package exits safely.
3. Suggested round: 60 seconds, increasing arrival rate; one point per correct delivery; report accuracy and misses.
4. Conveyor lever may pause belt for practice only or limited strategic use; no mandatory throwing.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Conveyor, lever, floor button, factory floor | Existing `conveyor-stripe.glb`, `lever-single.glb`, `button-floor-square.glb` |
| Required | Packages, bins, symbols, spawn/exit sensors | Existing crates or procedural cubes, labeled bins |
| Optional | Robot arm, piston, crane | Existing `robot-arm-a.glb`, `piston-round.glb`, `crane.glb` |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Use moving package state and unregister belt movement when grabbed.
2. Reuse Vault placement action and match destination by package ID/type.
3. Cap in-flight packages, recycle on exit; spawn from deterministic timer.

## 7. Acceptance tests

- [ ] Packages cannot score twice or become stuck to the belt while carried.
- [ ] All bins recognizable; spawn rate fair; pause/reset clears queue.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Multiple belts, fragile packages, sequence orders, timed switches.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
