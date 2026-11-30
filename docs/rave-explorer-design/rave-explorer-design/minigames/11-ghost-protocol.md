# 11 — Ghost Protocol

**Status:** Not selected — optional backlog  
**Estimated relative effort:** Medium  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

Stealth retrieval around security scanners, without combat.

## 2. Environment and level layout

Dark blue warehouse with scanner beams, patrol lanes, hiding cover and extraction zone. No crouch-dependent design.

## 3. Existing mechanics to reuse

Existing EyeDrone waypoint patrol and spotlight, walking/running, carrying, dash, doors and colliders.

## 4. MVP gameplay rules and progression

1. Observe patrol from safe spawn; retrieve one or two marked energy cells and bring them to extraction.
2. Avoid scanner cones and fixed camera zones using cover and timing. Detection meter fills only with line of sight; brief exposure warns before alarm.
3. On full detection, return to checkpoint or restart room (prototype choice: restart with all items restored). Do not require combat or crouch.
4. Record successful extraction, elapsed time and alerts.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Warehouse walls, crates, cover and doors | Existing modular space / Quaternius crates and doors |
| Required | Patrol drone, scanner cones and pickup tokens | Existing `Enemy_EyeDrone.gltf`; procedural cones and existing cores |
| Optional | Fixed cameras, alarm panels and terminal override | Procedural camera model; existing `Prop_Computer.gltf` |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Extend existing waypoint patrol with angle/range and occlusion raycast against walls.
2. Keep visual cone consistent with actual detection; use hysteresis and a warning meter.
3. Handle carried-object reset and extraction objective; avoid stealth assumptions from no crouch.

## 7. Acceptance tests

- [ ] Cover genuinely blocks detection; visible scanner matches gameplay.
- [ ] Every patrol layout has a safe route; alarm resets objective and held objects.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Multiple patrols, distraction throws, optional door overrides, route medals.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
