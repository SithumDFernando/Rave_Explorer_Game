# Worldbuilding pipeline — from concept to playable scene

**Status:** Proposed workflow to adapt to the actual repo. No new implementation or code has been inspected here.

## 0. Baseline and inspect

Use Codex in the local repository to identify existing agent instructions, current branch/status, build/run scripts, engine, scene loading, assets, Rave model/rig/animations, movement/camera/collision, interaction system, minigame registry, progression and saves. Establish a reproducible local launch and a baseline test before modifying anything. Preserve user changes. Record measured Rave bounds/units and target hardware. Check actual Blender export/import conventions. Do not guess paths or replace the game.

## 1. Bound one sector

Read current sector, shared story and visual rules. Separate immutable constraints from testable proposals and blocked lore. Select one playable objective, one hero landmark, one visual target and clear entry/exit interfaces. Record acceptance criteria. S01 and S02 first vista are the first suggested slice.

## 2. Concept + spatial blockout loop

Generate master/sector anchors, then build a simple scale-aware blockout (or rough blockout first if easier). Review movement, camera, sightlines and route in game. Derive multi-view references from approved anchor plus blockout renders, correct discrepancies. Lock the shape/placement before detailed modeling. Do not force a generated image's impossible layout into the game. See [image workflow](../art_direction/image_generation_workflow.md).

## 3. Modular kit and hero assets

Prefer reusable walls, panels, floors, doors, rails, columns, ceilings, light fixtures, consoles and signage. Identify unique hero assets separately. Inspect existing assets and license before authoring duplicates. Define shared scale, pivot, grid, UV/material and naming conventions based on existing project; document measured values after tests. Model in bounded batches, keep source files/versioned backups, use references for visual targets, and review each batch with actual renders. Use separate animated parts for doors/mechanisms if needed. Keep collisions simple and separate from render detail where supported.

## 4. Blender-to-game handoff

Use the current engine's verified asset pipeline (GLB/glTF is a candidate from prior project context, not an imposed new format). Validate scale/axes, pivot, materials/textures, dependencies, animations if any, and exported model in actual game camera. Record triangle/material/texture sizes from actual assets. Preserve editable source and reproducible exports. Reuse materials and repeated meshes; profile before setting numeric budgets. Agent should not claim optimization, collision or correct visuals without inspection/testing.

## 5. Integrate smallest interaction

Use existing controls, interaction and loading architecture if viable. Add route/access state, feedback, safe recovery and checkpoint where needed. Keep old minigame routes working until explicit replacement approval. Test one meaningful mechanic at a time; add NPC/dialogue placeholders and replaceable story surfaces. No mandatory runtime AI or voice API. Keep text/subtitle fallback.

## 6. Review in-game and iterate

Run local game; capture actual views, test camera, collisions, navigation, progression and performance; compare to accepted anchor. Test a new player without coaching. Fix blockers before adding more sectors. Update active sector status, asset manifest, decision log and relevant shared docs. Commit only after reviewing changes under existing repo conventions. Use one agent on an overlapping scene/asset at a time.

## Definition of done for the first slice

A player can launch the existing game, control the rebuilt Rave, wake in S01, perform a clear interaction, leave the chamber and experience the S02 vista, with stable movement/camera/collisions and no regression of baseline game routes. Art language feels coherent; concept references and real scene views are recorded. Placeholder narrative/audio is allowed. This is not full story completion.

## Ready-to-paste first Codex task (read-only)

```text
Read the narrative folder README, overview, story architecture, visual world rules, S01 and S02 briefs, and production/build_order.md. Inspect my existing local Rave Explorer repository read-only. Do not edit source, assets, Blender scenes, or delete/replace minigames. Preserve uncommitted work.
Report actual engine/build/run workflow, scene structure, existing Rave model/rig/animation files, controls/camera/collisions, interaction and loading architecture, minigame registry, progression/checkpoints, asset/export conventions and existing agent rules. Distinguish verified facts from assumptions. Identify the smallest isolated S01 room/corridor/S02 vista slice that can reuse the current systems. List the files likely affected, what can be reused, and blockers. Do not implement yet; return a concise proposed first build and test plan.
```
