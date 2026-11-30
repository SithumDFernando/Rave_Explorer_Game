# 13 — Bot Bash

**Status:** Not selected — optional backlog  
**Estimated relative effort:** Low–medium  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

Whack-a-mole style moving target game for Rave’s combat moves.

## 2. Environment and level layout

Colorful test floor with marked target sockets in a compact grid, clear space for ground slam.

## 3. Existing mechanics to reuse

Punch, spin kick, ground slam, movement, shockwave and particle effects; no new fighting opponent.

## 4. MVP gameplay rules and progression

1. Targets pop up at marked locations, telegraph before activation, then retract.
2. Strike active target with any allowed hit; optional heavy target requires slam. Targets are stationary machines, not opponents.
3. Suggested round: 45 seconds, 100 per hit, missed target earns zero; avoid negative scores for prototype. Keep travel distances fair.
4. Finish with score and accuracy; retry resets pattern.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Target sockets, pop-up heads, floor grid | Procedural cylinders/boxes and emissive indicators |
| Required | Hit effects, activation warning, score HUD | Reuse existing VFX and procedural UI |
| Optional | Decorative robot heads and machinery | Quaternius robot assets if licensing and mesh suitability verified |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Use timed target state machine: hidden, warning, active, hit, retract.
2. Reuse Rampage attack event; define target damage volume and activate only while raised.
3. Prevent repeated hit scores per activation; choose fair spawn pattern based on movement.

## 7. Acceptance tests

- [ ] Hidden targets cannot score; one hit per active target; telegraph readable.
- [ ] Round ends cleanly and reset clears timers and target state.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Simultaneous targets for spin kick, slam clusters, escalating speed, combo rounds.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
