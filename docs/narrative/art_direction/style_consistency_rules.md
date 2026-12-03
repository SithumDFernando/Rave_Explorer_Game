# Style consistency and reference locks

**Status:** Draft review checklist. All visual locks below are unset until creator approval.

## Master visual lock record

| Field | Current record |
|---|---|
| Master style ID / version | OPEN |
| Approved anchor path | OPEN |
| Actual Rave model reference / scale | REPORTED rebuilt; inspect and measure |
| Structural profile / bay rhythm | OPEN |
| Wall/floor/ceiling panel language | OPEN |
| Door/console/light family | OPEN |
| Shared materials and wear | Proposed in visual rules; approval pending |
| Signage font/pictograms/IDs | OPEN |
| Lighting and emissive policy | Proposed; validate readability |
| Renderer and target performance | Inspect repo and profile |

## Per-sector lock record (copy into active sector)

- Sector / anchor image ID / approved version:
- Greybox version / units / coordinate convention:
- Entrance and exit IDs, positions and heights:
- Room boundaries, level relationships, structural bays:
- Landmark IDs, positions, orientation, silhouette:
- Camera ID, transform, FOV/focal length (from actual greybox when available):
- Light sources and direction; materials and wear zones:
- Allowed variations vs forbidden changes:
- Creator approval date; reference links:

## Review before accepting a generated view

- [ ] Same room, same openings, same relative landmark locations and floor levels.
- [ ] Same repeated architecture, fixtures, panel breaks and material family.
- [ ] Rave scale and human/service scale plausible against measured blockout.
- [ ] Lighting direction and damage/vegetation state consistent unless explicitly varied.
- [ ] Camera view can plausibly be achieved from the same geometry.
- [ ] Playable routes and interactions readable; no hidden mandatory clue in decoration.
- [ ] No unapproved lore, exterior reveal, official branding or character redesign.
- [ ] Accepted view has ID, prompt, sources and status in index.

If consistency cannot be achieved, prioritize the approved plan/greybox and anchor, discard the conflicting image, or intentionally revise the design with creator approval. Geometry truth comes from measured models and scene layouts, not generated perspective images. Actual Blender renders become the multi-view reference after construction.
