# Rave Rebuild

The Rave Rebuild is the playable reconstruction of Rave, the Robogames 2027 mascot. The working goal is a recognizable, articulated character with clean joints, independent visor expressions, and a browser-friendly download.

## Transformation

| Stage | Asset | Result |
| --- | --- | --- |
| Original rig | `assets/models/Rave_Rigged.glb` | 130,076 triangles, 17.88 MB and 17 body clips. This is the reference for Rave’s silhouette, coloring and motion. |
| Low-poly prototype | `assets/models/Rave_LowPoly.glb` | 22,347 triangles and 4.80 MB after texture optimization. It introduced independent eyes and mouth and retained the original surface detail through a normal bake. Some inherited gaps and Wave artifacts remained. |
| Articulated rebuild | `assets/models/Rave_Rebuilt.glb` | New closed armor pieces, overlapping joint bearings, articulated fingers, an editable Face hierarchy and the existing skeleton. Development and review take place in the Practice Arena through `/rebuilt/`. |
| Full-body texture test | `assets/models/Rave_Rebuilt_TextureTest.glb` | A separate 4.95 MB export with the same 20,990 triangles and 68 clips. Open `/texture-test/` to review the full-body finish. |
| Sculpted armor | `assets/models/Rave_Rebuilt_ShapeTest.glb` | Separate 4.86 MB candidate with 27,634 triangles and 68 clips. Open `/shape-test/` for the new proportions and weathering. |
| Main game release (V1) | `assets/models/Rave_Rebuilt_V1.glb` | Duplicate of `Rave_Rebuilt_ShapeTest.glb` wired as the default main-game character in `src/player/model.js` (with boot grounding in `src/game.js`). |

## Current status

The latest candidate uses the layered torso, ribbed waist, compact pelvic cradle, separate rear hip shells, enlarged greaves and boots, continuous visor surround and framed rear helmet. See the [shape review and measurements](shape-transformation.md#sculpted-candidate-review) for checkpoint locations, checks and outstanding work.

- The rebuilt character is playable through the existing Explorer controls. The model retains the 17 body clips, while the rebuilt version of the first jab adds anticipation, retraction, and a blend back from guard. Collision and hit timing still follow the game’s combat logic.
- The full-body pass covers 20,375 triangles across the helmet, torso, back, arms, hands, hips, legs, boots and rubber joints. Charcoal covers the larger torso and upper-arm surfaces, with yellow accents on the shoulders, gauntlets, shins and boots. The visor and emissive indicators retain their dedicated materials.
- The test GLB embeds a 1280 × 1280 base-color atlas and a 512 × 512 metallic/roughness atlas (413,400 bytes combined). The export uses normalized 16-bit UVs, shares rigid skin weights, and packs the original animation samples together to stay below 5 MB.
- The full-body UV and packed-material checkpoints are `assets/blender/checkpoints/rave-rebuilt/milestones/13-full-body-uv.blend` and `assets/blender/checkpoints/rave-rebuilt/milestones/14-full-body-texture.blend`. The earlier helmet and gauntlet test is archived at `assets/blender/checkpoints/rave-rebuilt/exports/Rave_Rebuilt.helmet-and-gauntlet.glb`.
- The visor expression set is approved and finalized for the tester. Its Neutral mode uses the exported blink. The other faces are browser overlays attached to the head, including the silent talking loop.
- The gesture tester now includes all 50 first-draft body-language previews covering the full 53-scenario catalog (alongside the existing `Wave`, `Punch_1`, and `Victory` gameplay clips), spanning social gestures, reactions, mood/idle loops, combat/traversal reactions, full-body weight-shifted poses, and 13 kicking/combat actions (`fullBody`, `Pelvis` root-space grounding, and timed `faceSwitch` transitions in `src/player/gesturePreview.js`).
- Editable Blender milestones live under `assets/blender/checkpoints/rave-rebuilt/`. The folder is Git-ignored. `04-colors-and-blink.blend` has editable armor parts, `06-gesture-previews.blend` captures the initial gesture pass, `07-corrected-hand-poses.blend` has the revised finger and guard poses, `08-more-gestures.blend` adds five expanded gesture previews, `09a-batch-a.blend` / `09-all-gestures.blend` add all 29 remaining first-draft body-language animations, and `10-combat-gestures.blend` adds all 13 kicking and combat body-language actions.

See [Facial expressions and body language](expressions-and-body-language.md) for the implemented set, gesture scenarios and remaining motion work.

The [armor and proportions transformation plan](shape-transformation.md) compares the original and textured GLBs, records measured cross-sections and lays out the next modeling and playtest passes.
