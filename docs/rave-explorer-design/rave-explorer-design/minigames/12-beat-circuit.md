# 12 — Beat Circuit

**Status:** Not selected — optional backlog  
**Estimated relative effort:** Medium  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

Rhythm-based movement across illuminated floor pads.

## 2. Environment and level layout

Purple arcade dance grid, readable beat indicators and four directional pads; no new dance animations needed.

## 3. Existing mechanics to reuse

Movement, jump and interaction triggers; existing Web Audio API, new rhythm scheduler.

## 4. MVP gameplay rules and progression

1. Choose a short original or licensed beat pattern; provide visual countdown and four pads arranged near the player.
2. Step onto or press T at the indicated pad on beat (pick one input mode per chart; initial mode = step entry). Jump beats may be optional.
3. Suggested timing windows: perfect ±100 ms, good ±200 ms; award 100/50 points respectively and count one event per beat. Tune after latency testing.
4. Finish short chart, show accuracy and combo; provide visual-only timing aid.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Floor pads, direction icons, beat indicator, score UI | Procedural emissive tiles and HTML |
| Required | Short beat chart and timing track | Original Web Audio metronome / rhythm pattern, or properly licensed audio later |
| Optional | Stage lights, speaker props and decorative panels | Modular sci-fi assets / procedural lights |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Use AudioContext clock as master when available; schedule beat events and compare input time to target.
2. Ensure beat spacing is physically reachable with current movement; allow adjustable timing offset.
3. Pause chart and audio together; on focus loss pause/restart cleanly.

## 7. Acceptance tests

- [ ] Correct pad and timing score once; missed beats count once.
- [ ] No drift over a short chart; pause/resume and visual timing remain synchronized.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Multiple charts, difficulty settings, optional licensed songs, jump patterns.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
