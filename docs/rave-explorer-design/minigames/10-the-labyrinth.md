# 10 — The Labyrinth

**Status:** Not selected — optional backlog  
**Estimated relative effort:** Low–medium  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

Find a route through a maze with interactive shortcuts.

## 2. Environment and level layout

Teal modular maze with distinctive landmarks, a visible exit gate and safe overhead space.

## 3. Existing mechanics to reuse

Free movement, T switches/doors, wall collision, camera wall clamping and collectible system.

## 4. MVP gameplay rules and progression

1. Enter a small authored maze; find two access tokens and reach the exit.
2. Operate switches to open shortcuts or change one wall segment; avoid permanently blocking return paths.
3. Record completion time, tokens and optional hint use. First run has no time pressure.
4. Offer reset or hint map if lost; use visible landmarks instead of identical corridors.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Wall sections, floor, junction markers, gates | Existing modular space kit or procedural boxes |
| Required | Tokens, switches, exit sensor, clue signs | Existing cores, `lever-single.glb`, doors; procedural UI |
| Optional | Rotating walls, overhead map, decorative landmarks | Procedural pivots and map; Kenney props |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Author small maze graph and validate all required tokens reachable.
2. Use wall/door collider updates; rotating walls need safe sweep and cannot trap player.
3. Track token pickups and exit eligibility, provide hint/reset.

## 7. Acceptance tests

- [ ] Maze is solvable from spawn; no wall clipping or camera loss.
- [ ] Door state matches visual; no irreversible dead ends; reset restores layout.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Seeded maze generation, moving walls, timed route, hidden rooms.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
