# 03 — The Vault

**Status:** Selected — proposed Wave 1  
**Estimated relative effort:** Medium  
**Design state:** Proposed; not implemented or runtime-verified.  
**Parent:** [Central Hub & Mini-game Design](../README.md)

## 1. Concept

A compact physical escape room using clues, power cells and machinery.

## 2. Environment and level layout

Violet/cyan research lab with an exit vault, two connected rooms and visible machinery. Keep paths readable and clues near relevant props.

## 3. Existing mechanics to reuse

T interaction, G carrying, existing mechanical door/collider toggles, terminal modal, floor buttons, chests and crate collision.

## 4. MVP gameplay rules and progression

1. Inspect the locked exit and terminal; discover that power and an access code are missing.
2. Find two marked energy cells, carry them to matching sockets and press contextual T to place them. Restore the circuit; labels/icons complement colors.
3. Move a heavy crate onto a pressure plate to open the side chamber. Retrieve a clue from a chest using T; combine it with a visible terminal clue to enter the code.
4. Open the exit once all conditions are met. No timer pressure for first play; record elapsed time and hints as optional stats. Allow reset and staged hints.

All numeric limits and scores are proposed starting points, not calibrated difficulty. Use the shared hub result/retry/return flow.

## 5. Asset requirements

| Priority | Asset | Suggested source / creation method |
|---|---|---|
| Required | Rooms, corridor, door frame and door leaves | Kenney Modular Space `room-large.glb`, `corridor.glb`; Quaternius `Door_Frame_Square.gltf`, `Door_Metal.gltf` |
| Required | Terminal, chest, lockers, shelves, heavy crate | Existing `Prop_Computer.gltf`, `Prop_Chest.gltf`, `Prop_Locker.gltf`, `Prop_Shelves_WideShort.gltf`, `Prop_Crate_Large.gltf` |
| Required | Energy cells, sockets, plate, keypad UI and clue labels | Procedural geometry and HTML; reuse `button-floor-square.glb` if present |
| Optional | Rotatable mirror, laser emitter/receiver, assembly pieces | Procedural; optional separate puzzle |

Reuse the shared Rave GLB, HUD, basic lighting and collision proxies. Check actual asset inventory and pack license; filenames refer to the supplied work summary, not a verified local inventory. Procedural items need no external download.

## 6. Implementation sequence

1. Model puzzle as explicit state: sockets filled, plate pressed, code accepted, exit unlocked. Derive door state; avoid arbitrary interaction order softlocks.
2. Implement controlled T place/drop near a compatible socket or plate, with collision-safe placement and recover/reset if a piece is lost.
3. Use plate occupancy and matching IDs; wrong objects cannot satisfy sockets. Prevent a closing door trapping Rave.
4. Add accessible clue UI and hint progression; verify every solution from fresh reset.

## 7. Acceptance tests

- [ ] A new player can solve with environmental clues; no guessing-only passcode.
- [ ] Wrong objects and wrong codes give feedback; required objects cannot be permanently lost.
- [ ] Exit opens only when all conditions hold; retry resets locks, props and hints.
- [ ] Enter from hub, complete/fail, retry and return; no leaked objects, listeners, colliders or camera/input state.

## 8. Optional extensions (not MVP)

- Laser reflection, 3D mechanical jigsaw, rotating circuit pieces, alternate solutions, more rooms.

## 9. Scope guard

No Pico, story, voice or live AI work is required. Do not introduce new character rigs or an unrelated framework for this mini-game. Keep optional features deferred until the smallest playable version passes the acceptance tests.
