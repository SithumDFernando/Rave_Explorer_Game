# Rave Explorer | Narrative & world production

**Starter draft v0.3 — 3 December 2026.** Drop this entire `narrative/` folder into your existing repository (preferably under `docs/`, or at root if that fits the repo). This is design context, not a claim that any new feature has been implemented.

## Start here

1. [Overview](00_overview.md) — project purpose, current state and boundaries.
2. [Story architecture](01_story_architecture.md) — the campaign spine and spoiler rules.
3. [Facility history](02_facility_history.md), [characters](03_characters_and_npcs.md), [visual world rules](04_visual_world_rules.md) and [gameplay progression](05_gameplay_progression.md) — shared sources of truth.
4. [Open questions](06_open_questions.md) — unresolved decisions and what can proceed anyway.
5. [Sector S01](sectors/S01_activation_chamber.md) and [S02](sectors/S02_central_atrium.md) — first playable world slice. S03–S08 are starter briefs, not a locked map.
6. [Build order](production/build_order.md), [worldbuilding pipeline](production/worldbuilding_pipeline.md), [asset manifest](production/asset_manifest.md) and [image generation workflow](art_direction/image_generation_workflow.md) — actual production process.

## Status language

- **AGREED:** explicitly accepted by creator; preserve unless creator changes it.
- **PROPOSED:** a design draft; may be tested in reversible prototypes, not treated as canon.
- **OPEN:** no decision yet; do not quietly invent an answer.
- **DEFERRED:** not needed for current build.
- **REPORTED:** creator reports it exists; inspect repo before claiming verification.
- **VERIFIED:** reserved for inspected/tested evidence, not a design opinion.

## For Codex and other agents

Read this README, overview, story architecture, visual rules, and the active sector brief; consult other files when needed. Inspect existing repo structure, Rave model/rig, movement, scene loading, minigame registry and conventions before editing. Respect existing agent instructions and uncommitted work. Do not replace the current game or rebuild Rave merely to fit this document. Use one agent at a time on overlapping assets or scenes. Keep new work isolated and reversible until tested. Never claim concept imagery establishes exact dimensions or collision geometry.

Only the creator approves canon, major visual decisions and destructive changes. A draft is not a blanket implementation instruction. Prefer actual playable scenes to more speculative docs. Update the active sector and relevant shared file when a choice is accepted; avoid copying global lore into every sector. Preserve the official branding/public-release boundaries in the overview.

## Provenance and precedence

Based on `RAVE_NARRATIVE_HANDOFF_V0_2.md` and `RAVE_CREATIVE_DEVELOPMENT_DISCUSSION_MAP.md` (both dated 3 Dec 2026), the N01–N03 brainstorming and the creator's latest instruction to start world production with story refinement in parallel. The newest instruction supersedes the earlier requirement to settle every narrative decision before building sectors. The explicit WARDEN/ECHO origin remains unchanged. This package replaces neither the original historical discussion record nor actual repository evidence. New visual/pipeline suggestions are labeled proposed. No source code or scene files were inspected or modified.
