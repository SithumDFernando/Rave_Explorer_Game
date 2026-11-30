# 08 — Floor Is Lava

**Status:** Not selected — optional backlog  
**Estimated relative effort:** Low  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

Survive a rapidly disappearing platform arena.

## 2. Environment and level layout

Glowing hazardous floor beneath colored hexagonal or square tiles; safe start ring and readable warning states.

## 3. Existing mechanics to reuse

Jump/double jump, dash, run, support height and fall/reset logic.

## 4. MVP gameplay rules and progression

1. Start on a safe platform; after countdown, tiles warn with flash/icon before disappearing.
2. Jump between remaining safe tiles; hazard floor ends run. Use authored disappearing sequence at first, ensure reachable safe route.
3. Record survival time; first clear target can be 45 seconds after tuning; ramp tempo in optional endless mode.
4. Restore all tiles on retry; give short grace period at start.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Tile grid, supports, hazard floor | Procedural boxes/hex prisms and emissive plane |
| Required | Warning indicators and survival HUD | Procedural materials + HTML |
| Optional | Arena walls, pillars, moving islands | Existing arena / modular space assets |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Reuse Skybound fall logic; each tile has safe/warning/gone state.
2. Remove support collider when tile disappears and restore on reset; do not remove shared material.
3. Use deterministic schedule and verify reachable paths at each transition.

## 7. Acceptance tests

- [ ] Tiles warn before disappearing; physics matches visuals; no invisible support.
- [ ] Timer pauses correctly; full grid resets; failure occurs once.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Randomized solvable sequences, disappearing tiles on touch, moving platforms, survival medals.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
