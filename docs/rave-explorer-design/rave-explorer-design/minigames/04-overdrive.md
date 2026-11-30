# 04 — Overdrive

**Status:** Selected — proposed Wave 2  
**Estimated relative effort:** Medium  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

A finite three-lane escape runner inspired by Temple Run and Subway Surfers.

## 2. Environment and level layout

Green/orange industrial transit corridor, conveyor tunnels, rails and flashing hazard stripes. Fixed chase camera; an energy wall or drone silhouette adds urgency without combat AI.

## 3. Existing mechanics to reuse

Run cycle, jump/double jump, roll, dash, collectibles and existing collision; new mode overrides free locomotion.

## 4. MVP gameplay rules and progression

1. Enter via transit gate; show lane controls and countdown. Rave automatically runs forward; A/D or arrows switch between three lanes, Space jumps, X rolls.
2. Navigate authored barriers, gaps, low beams and lane-blocking crates. Roll-only beams require a verified temporary collision-height change; otherwise replace with a lane obstacle. No crouch.
3. Collect energy tokens on optional risky paths. Suggested prototype: three hits allowed, collision gives brief invulnerability and speed penalty; finish a 60–90 second course (tune after playtest).
4. Reach the exit or fail after hit limit; record completion, tokens and time/remaining health. Retry from start.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Track sections, floor, rails, tunnel walls, doors | Kenney Modular Space Kit; procedural straight track modules |
| Required | Crates, barriers, conveyor/piston obstacles | Existing Quaternius crates and Kenney Conveyor/Industrial `conveyor-stripe.glb`, `piston-round.glb` |
| Required | Lane markers, tokens, countdown and finish trigger | Procedural strips, emissive cores and HUD |
| Optional | Pursuing drone or energy wall, scenery | Existing `Enemy_EyeDrone.gltf` or procedural glowing plane |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Implement dedicated lane controller and fixed chase camera; use authored obstacle sequence first.
2. Smooth lateral lane changes; collision sweeps or substeps at high speed; prevent impossible combinations.
3. Test roll collider versus low beams; if not supported, use roll to pass a marked hazard only with explicit rules.
4. Pause automatic motion and timers together; restore free movement, orbit camera and key state on return.

## 7. Acceptance tests

- [ ] Course can be completed with keyboard; every pattern has a reachable path.
- [ ] Hits, gaps and tokens register once; lane switching cannot cross two lanes accidentally.
- [ ] Camera and auto-run stop on result/pause/exit; hub controls restored.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Seeded endless generation, speed ramps, curved junctions, ghost scores, alternate environments.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
