# 07 — Gravity Ball

**Status:** Not selected — optional backlog  
**Estimated relative effort:** Low  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

Robot basketball with precision throws and trick-shot hoops.

## 2. Environment and level layout

Neon sports court with marked shooting zones and elevated baskets.

## 3. Existing mechanics to reuse

Current grab/slingshot/trajectory, dynamic object physics, arena collision.

## 4. MVP gameplay rules and progression

1. Pick up an energy ball and throw from marked zones toward a hoop. Start with three stationary hoops at different heights.
2. Score only when a released ball crosses the hoop plane in the intended downward direction and within the aperture; one score per throw.
3. Suggested round: ten shots; near hoop 1 point, far hoop 2, trick hoop 3. Return/spawn ball after settle or timeout.
4. Finish with score; use target threshold only after tuning.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Court floor, walls, shooting markers | Procedural or existing arena floor |
| Required | Ball, hoop ring, backboard, ball dispenser | Procedural sphere, torus, box; collision and score sensor |
| Optional | Moving hoop, spectator stands, score display | Procedural / modular sci-fi props |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Reuse Catapult throw event; add sphere radius and hoop-plane crossing test.
2. Verify trajectory with rim/backboard collisions; allow ball recovery on miss.
3. Score once per release, manage finite attempts and reset.

## 7. Acceptance tests

- [ ] Valid downward crossing scores; side hits do not; missed ball is recoverable.
- [ ] All hoops reachable within actual launch bounds; retry resets attempts.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Moving baskets, combo rounds, bounce shots, cooperative modes much later.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
