# S01 — Activation chamber and corridor

**Status:** First proposed production sector; detailed layout, art and puzzle unapproved. **Production state:** not inspected or built as part of this package.

## Narrative role

Rave wakes following an unexplained signal. The player knows nothing of his prior history or why this place is abandoned. The facility reacts with surprise. By the exit, Rave can move and interact, has opened a local barrier and wants to discover where he is. Emotional sequence: intimate confusion → curiosity → first escape → awe at S02. No explanation of the original incident or shared brain yet.

The historical prologue is a separate cinematic preceding this area; see [story architecture](../01_story_architecture.md). Do not require it to be finished before the chamber is playable.

## Visual identity

Proposed: a compact diagnostic/activation room, graphite structural frames, pale worn equipment panels, restrained cyan instrument displays and dim amber standby lights. Darkness establishes intimacy but floor, door and interactables must read from the actual game camera. Use a large activation pod/cradle as the hero object. Wall-mounted services, cables, vents and a boot terminal should imply a real purpose. Avoid oversized random machinery and gratuitous destruction. The pod may be a service/decommissioning cradle or activation device; exact historical function remains open.

## Layout and traversal — first greybox hypothesis

```text
[Activation cradle / starting point]
                |
        [Clear movement space]
          /             \
 [Service console]   [Optional detail]
                |
         [Locked exit door]
                |
       [Short service corridor]
                |
        [S02 first atrium vista]
```

This is a relationship sketch, not a measured floor plan. Keep initial room small enough to understand without a map. Establish floor height, actual Rave dimensions, camera distance, door clearance and jump/step limits by inspecting the current game. Camera should not collide with pod or ceiling during movement. Corridor should withhold atrium until the threshold; don't model exterior views. Reserve the connection boundary and door family for reuse in S02.

## Gameplay and challenges

**Minimum proposal:** walk/look, approach a console, restore local access and open the door. A single simple power or access interaction is enough; optional movable power cell if existing object mechanics work. Player should learn through contextual prompts, not a menu of tasks. No mandatory combat, multi-lock puzzle or timing pressure. If the power object is dropped, recovery/reset must be possible. Door stays open after success or provides a reliable reopen path. Test a checkpoint before/after the first exit using existing systems if available.

Potential reuse: escape-room interaction or throwing/pickup mechanics only after audit. Use simple placeholders first; don't transplant an entire minigame or introduce new physics without need.

## NPCs and dialogue

No physical major NPC required. Automatic announcement, unknown voice and Rave reaction. Draft beats:

| ID | Trigger | Speaker / intent | Priority |
|---|---|---|---|
| S01-D01 | Wake cinematic | Automated system identifies unauthorized activation | Essential |
| S01-D02 | Recognition | System reports RAVE and candidate decommissioned status | Essential if prior-life version retained |
| S01-D03 | Pause | Unknown voice: “That is not possible.” | Essential intent; identity OPEN |
| S01-D04 | Near console / after delay | Contextual hint for access restoration | Optional/repeatable |
| S01-D05 | Door opens | Mechanical response or nonverbal Rave reaction | Optional |

Use the handoff announcement in [story architecture](../01_story_architecture.md) as a draft. Don't finalize voice assignment, memory loss or external signal origin. Provide subtitles and replay/skip as appropriate. No new human rig required.

## Environmental storytelling

Neutral clues: standby status, dust, unoccupied work area, inconsistent power, old service labels. Optional status terminal can imply Rave should not be awake, but final wording must await history choice. Do not show casualties, confirmed evacuation, neural diagrams or a date. Reserve one screen as a replaceable story surface.

## Asset needs

| Priority | Candidate ID | Asset | Scope |
|---|---|---|---|
| P0 | KIT-WALL-01 / KIT-FLOOR-01 / KIT-CEIL-01 | Modular wall, floor, ceiling | Shared kit |
| P0 | KIT-DOOR-01 | Frame, moving panel, neutral status indicator | Shared interactive |
| P0 | KIT-LIGHT-01 | Fixture / emissive strip | Shared |
| P0 | S01-POD-01 | Activation cradle, supports, cables | Unique hero |
| P0 | KIT-CONSOLE-01 | Console with replaceable display | Shared interactive |
| P1 | KIT-UTILITY-01 | Conduits, vent, junction boxes | Shared set dressing |
| P1 | S01-POWER-01 | Socket and cell if chosen | Conditional interaction |
| P1 | KIT-SIGN-01 | Neutral service/access decals | Shared |

IDs are planned references, not existing filenames. Reuse any compatible current assets after audit. See [manifest](../production/asset_manifest.md).

## Concept image pack (not generated)

- S01-V01 hero anchor: wide interior from near exit, pod and console clear, enclosed room, actual Rave reference for scale if provided.
- S01-V02 reverse: same room from beside pod toward exit; exact door, wall bay, console and ceiling positions preserved.
- S01-V03 side: camera rotated approximately 90°; preserve the same room and objects, no new openings.
- S01-V04 pod detail: same pod geometry and materials, reveal mounting and cable paths; no new design.
- S01-V05 corridor/threshold: continuity with locked door design and glimpse of internal atrium, no outside view.
- S01-V06 optional plan: greybox-derived overhead/floor plan, not a guessed AI layout. Generate after geometry exists.

Approve V01 before requesting other views; reject inconsistent layouts. Record camera direction, dimensions only after blockout, and key landmark locks. See [image workflow](../art_direction/image_generation_workflow.md).

## Build and validation

P0: repo inspection → Rave scale/camera test → rough room/corridor with door proxy → one hero image and corrected alternate views → approved greybox → modular kit/pod → local door interaction → game-view lighting/feedback. Greybox can start before images settle. Preserve existing scene and minigames. Prefer a separate test route/scene in existing conventions. Basic sound: hum, relay, servo, door movement; silence before announcement. Test movement, camera clipping, route readability, door recovery, subtitles, frame time and asset loading. First-time player can escape without external instructions. S01 target ~8 min is illustrative; do not pad it. Stretch: custom wake animation, cinematic boot display, optional terminal.

## Open items

Pod function, dimensions, style, unknown voice identity, boot wording, precise puzzle and corridor connection. Next action: inspect repo and approve first anchor + scale greybox; not full implementation of all sectors.
