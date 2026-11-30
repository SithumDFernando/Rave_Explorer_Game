# 14 — Gravity Golf

**Status:** Not selected — optional backlog  
**Estimated relative effort:** Low–medium  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

Physics mini-golf where Rave carries and throws the ball between shots.

## 2. Environment and level layout

Compact sci-fi miniature golf course with ramps, ledges, banks and a glowing destination cup.

## 3. Existing mechanics to reuse

Slingshot aim, grab, throw, trajectory preview and ramp/platform collisions.

## 4. MVP gameplay rules and progression

1. Pick up a dedicated ball at tee; throw toward a glowing cup zone. After settle, mark ball lie and allow next shot from there.
2. Restrict pickup/launch to a small radius of the recorded lie; carrying outside radius returns ball to lie, preventing walking it to the goal.
3. Count each released throw as a stroke; ball must enter cup sensor as a released object and settle or satisfy a low-speed capture condition.
4. Build three short holes with increasing obstacles; lowest total strokes wins. Out-of-bounds returns last lie with one penalty stroke; allow hole reset.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Ball, tee, cup/capture sensor, lie marker | Procedural sphere, ring and trigger |
| Required | Ramps, walls, platforms, obstacles | Existing arena geometry / modular space or nature platforms |
| Optional | Moving blockers, themed scenery, banks | Procedural or Kenney Nature/Industrial assets |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Reuse Catapult release/impact events; track ball state and settled position.
2. Implement lie restriction, cup capture and out-of-bounds recovery; cap settle wait.
3. Test each hole against real throw bounds and current bounce behavior, simplify if needed.

## 7. Acceptance tests

- [ ] Ball cannot be carried directly into cup; every release counted once.
- [ ] Out-of-bounds restores valid lie; all three holes can be completed.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Alternate ball properties, trick routes, par medals, terrain themes.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
