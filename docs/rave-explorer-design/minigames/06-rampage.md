# 06 — Rampage

**Status:** Selected — Wave 2 (Implemented)  
**Estimated relative effort:** Low–medium  
**Design state:** Implemented and runtime-verified (`src/minigames/rampage/`).  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

Timed destruction of environmental props instead of fighting a boss.

## 2. Environment and level layout

Amber industrial recycling warehouse with scattered crates, clusters of targets, marked slam zones and clear walkways.

## 3. Existing mechanics to reuse

Punch combo, spin kick, ground slam, dash, grab/throw, crate impulses, shockwaves and particles; weak combat animation is a known limitation.

## 4. MVP gameplay rules and progression

1. Enter warehouse, inspect target types and start a 60-second demolition round (tune duration).
2. Break fragile crates with punches, clustered targets with spin kick, reinforced marked targets with ground slam; throw objects at distant targets. Dash and movement connect zones.
3. Suggested score: fragile 100, heavy 250, distant 200; each destructible scores only once. Use optional short combo multiplier only after hit detection is dependable.
4. Reach a modest score target to clear or simply finish with score; initial threshold should follow playtests. Show breakdown by object type, allow retry.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Warehouse walls, flooring, platforms, shelves | Existing modular sci-fi assets and `Prop_Shelves_WideShort.gltf` |
| Required | Crates, barrels, reinforced target shells, throwable cubes | Existing `Prop_Crate.gltf`, `Prop_Crate_Large.gltf`, `Prop_Barrel1.gltf`; procedural reinforced variants |
| Required | Damage markers, hit flash, debris, score popup | Procedural VFX; reuse shockwave/particle code |
| Optional | Scrap piles, robot arm, conveyor scenery | Existing Kenney Conveyor/Industrial assets |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Use explicit attack-hit event and target health; hit windows match animation timing, not every frame.
2. Provide exaggerated readable impact flash, knockback, particles and score popup. Use hide/swap debris rather than costly mesh fracture.
3. Track destroyed IDs and prevent double counting from simultaneous attacks/throws; cap debris lifetime and collision count.
4. Test slam and throw as primary satisfying interactions; if punch feedback remains poor, make punch-only targets optional.

## 7. Acceptance tests

- [x] All required target classes can be destroyed with available moves; ground slam and throw feel readable.
- [x] One target scores once; attacks cannot affect objects outside range through walls.
- [x] Timer, debris, score and target state reset; no opponent required.
- [x] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Chain reactions, damage combo, destructible tower crossover, randomized warehouse layouts.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
