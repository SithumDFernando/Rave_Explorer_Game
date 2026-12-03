# S02 — Central atrium and maintenance

**Status:** Second proposed production sector. First vista belongs to initial slice; full atrium gameplay and NPCs later. **Production state:** not inspected or built as part of this package.

## Narrative role

Rave exits the intimate chamber and discovers that it is only a tiny room in a vast complex. Awe precedes unease: human spaces are empty, some machines persist, routes are restricted. Candidate encounters introduce PATCH's warmth, ECHO's assistance and WARDEN's containment. Player starts forming a plausible but incomplete failure narrative; no shared-brain reveal. By exit, Rave has a reason and a way to reach the next accessible service/industrial area.

## Visual identity

Monumental enclosed interior, pale panels and structural columns, deep vertical layers, graphite railings, bridges and filtered daylight. A once welcoming research concourse now quiet and partially operational. Use light from obscured skylights, indirect fixtures or internal shafts; no view of full exterior or identifiable outside landscape. Contrast with S01's tight dark mechanical character, while retaining the same door, panel, signage and material family. Proposed hero landmark: large suspended ring/bridge structure or monumental central structural spine; choose one in anchor exploration rather than combining all.

## Layout and traversal — hypothesis

```text
S01 corridor → entry balcony / first vista
                        |
                  main safe route
                        |
       maintenance alcove — atrium floor / bridge
                        |
              controlled service exit → S03
```

This sketch is conceptual. Reserve accessible route and implied inaccessible depth separately. Use distant geometry and inaccessible walkways for scale rather than building every floor. Atrium may become a revisitable hub later but return paths are unapproved. Determine actual traversable heights and camera framing from inspected Rave movement. Do not create an obligatory long jump on the first vista path. Guardrails should communicate playable boundaries; ensure falls have safe recovery. Connect S01 threshold using consistent frame, floor datum and corridor axis.

## Gameplay and challenges

Minimum initial slice: reach vista, walk a readable route to one interactable, gain access to a short service passage or conclude at a clearly marked test boundary. Later candidates: restore a route/elevator, move an object, use natural parkour to bypass a damaged walkway. Reuse Skybound traversal only after audit. No arbitrary collectible requirement, no need to finish full hub now. Reward is an opened route and discovery, not a score. Provide alternative or hint if the first challenge proves frustrating.

## NPCs and dialogue

| ID | Trigger | Speaker / draft intent | Priority |
|---|---|---|---|
| S02-D01 | Entry vista | Rave silent reaction; give scale room to breathe | Essential emotional beat |
| S02-D02 | Maintenance alcove | PATCH: “Oh! A functioning robot! With both arms!” | Candidate introduction |
| S02-D03 | Terminal | ECHO offers useful navigation; withholds deeper motives | Candidate |
| S02-D04 | Locked route | WARDEN announces containment for protection | Candidate |
| S02-D05 | After route opens | Short guidance toward next sector | Candidate |

PATCH almost-recognition only if prior life is selected. ECHO and WARDEN's exact control permissions and motives open. For first playable slice, use interaction placeholder and subtitle; no obligation to model PATCH or record all lines yet. Shared characters in [NPC file](../03_characters_and_npcs.md).

## Environmental storytelling

Neutral human-scale reception/maintenance objects, empty benches, signs of old productive use, dormant robots and one functioning device. A blocked route and contradictory system responses support mystery. Optional neutral terminal can mention inconsistent access state. No definitive casualties, evacuation fate, date or AXIOM topology. Avoid random ruined debris everywhere. If vegetation is used here, keep limited so S05 retains emotional distinction.

## Asset needs

| Priority | Candidate ID | Asset | Scope |
|---|---|---|---|
| P0 | KIT-WALL-01 / KIT-FLOOR-01 / KIT-DOOR-01 | Adapt S01 modules to atrium | Reuse |
| P0 | KIT-COLUMN-01 | Repeating monumental structural bay | Shared |
| P0 | KIT-WALKWAY-01 / KIT-RAIL-01 | Bridge, balcony and rails | Shared |
| P0 | S02-LANDMARK-01 | One approved focal structure | Unique |
| P0 | KIT-LIGHT-02 | Large indirect/skylight treatment | Shared |
| P1 | KIT-STAIR-01 / KIT-ELEV-01 | Vertical connection as needed | Conditional |
| P1 | KIT-CONSOLE-01 / KIT-SIGN-01 | Access/wayfinding | Reuse |
| P1 | S02-MAINT-01 | Repair bench, tools and modules | Unique/kit combination |
| Later | NPC-PATCH-01 | PATCH model and interaction | Character design pending |

## Concept image pack (not generated)

- S02-V01 hero: entry balcony view into the atrium, clear scale, one main landmark, playable route readable, no exterior reveal.
- S02-V02 floor view: look back toward the entry balcony, preserve exact bay rhythm, bridge, landmark and opening arrangement.
- S02-V03 cross-atrium view: show vertical relationships and opposite wall; preserve placement, light direction and materials.
- S02-V04 threshold continuity: view from atrium toward S01 corridor; same frame/floor datum/door design.
- S02-V05 landmark and modular bay detail: isolate design for Blender, not a redesigned atrium.
- S02-V06 maintenance alcove: only after placement fixed, use same wall/panel language.
- S02-V07 greybox overview: actual Blender or engine top/axonometric view for spatial truth, not freehand generative geometry.

Approve V01, check continuity with S01, then produce other angles using anchor + greybox. No all-sector concept generation before kit proof.

## Build and validation

Minimum first slice: S01-to-S02 transition, playable balcony/floor patch, visible monumental landmark and one clear interaction. Establish large-space camera, lighting, collision and loading before expanding. Use repeated geometry/instancing where supported; distant architecture can be simplified. Validate Rave scale, route legibility, rails/fall recovery, visibility, load and performance on target machine. Natural sound absent or filtered; spacious reverb, distant machinery and quiet contrast with S01. Later add PATCH, ECHO and WARDEN encounter logic, vertical challenge and real S03 gate once story decisions support them. Full S02 illustrative target ~14 minutes, not a requirement for slice.

## Open items

Landmark form, atrium structure, connected floor levels, role as return hub, NPC entry points, progression puzzle, lighting source. Next action after S01 anchor/greybox: approve first vista and shared kit consistency.
