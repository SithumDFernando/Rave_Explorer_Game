# 05 — Gameplay progression

**Status:** Integration proposals only; current repository mechanics unverified.

## Design contract

One expanding physical world, not a disconnected arcade selection. Progress by opening routes, restoring local systems, manipulating objects, recovering evidence and gaining permissions. Avoid an arbitrary six-token collection. A sector's narrative purpose should justify its mechanics. Keep existing minigames accessible for testing until the creator approves integration/removal; don't delete systems simply because a candidate is marked cut.

## Progression map and duration hypothesis

| Sector | Entry/exit intent | Proposed minutes |
|---|---|---:|
| S01 | Wake → understand local controls → open chamber | 8 |
| S02 | Discover scale → reach next access route | 14 |
| S03 + S04 | Traverse functioning machinery / security → access quieter area | 20 total |
| S05 | Reflection and clue → reach restricted research | 12 |
| S06 | Evidence → identity revelation → core route | 16 |
| S07 | Resolve final containment barrier | 15 |
| S08 | Exterior and credits | 5 |
| Total | Planning hypothesis, not measured | 90 |

These follow the handoff's illustrative pacing. Under two hours is the actual limit, including typical retries; playtest new players, cut repetition. S03/S04 can merge. A physically connected path is preferred; scene-loading decisions depend on the existing engine.

## Existing mechanics — candidates for audit

| Reported/discussed mechanic | Treatment | Possible world use |
|---|---|---|
| Parkour / Skybound | Keep candidate | S02 vertical traversal |
| Escape room / The Vault | Keep/reshape | S01 local access; S06 research evidence |
| Runner / Overdrive | Keep candidate | S04 transit pursuit or failing passage |
| Floor Is Lava | Keep candidate | S03 hazardous machinery floors |
| Beat Circuit | Reuse timing, not standalone rhythm | S03 timing cues; no mandatory music rhythm |
| Surveillance maze | Keep candidate | S04 evade cameras/light drones and retrieve access |
| Aim/throw / Catapult | Reuse | S03 remote switch or power-cell placement |
| Shooting / Deadeye | Optional/review tone | S04 defense system; exact controls unverified |
| Destruction / Rampage | Reuse selectively | S03 break obstructing machinery |
| Nine-hole pop-up bash | Archive/cut candidate | Timing logic only if useful |
| Golf-style throw | Merge/cut duplicate | Distinct object puzzle only if justified |
| Basketball / Gravity Ball | Optional/cut duplicate | No mandatory sports challenge |
| Sorting | Archive candidate | Reuse only if compelling |
| Any other current game | OPEN | Audit actual registry; no claim list equals 14 |

## Audit before integration

For each actual game record scene/entrypoint, controls, reusable mechanic, dependencies, current quality, known bugs, asset compatibility, and integration/cut decision. Do not infer filenames. Preserve baseline launch, controls, camera and save behavior; regression-test when adding world routes. No need to integrate all games.

## Playability rules

Teach through first safe use; telegraph hazards; allow recovery/checkpoint after failure; avoid permanent softlocks. Keep critical clues reliable even with optional dialogue skipped. Use subtitles, contextual hints, clear interaction feedback and readable paths. Build the smallest useful challenge per slice, then expand only after testing. Save/checkpoint architecture and mobile targets remain open pending repo inspection.
