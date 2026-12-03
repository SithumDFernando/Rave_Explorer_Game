# Rave’s next transformation — armor and proportions

**Status — playable candidate.** The original `assets/models/Rave_Rigged.glb` is the shape reference and the full-body `assets/models/Rave_Rebuilt_TextureTest.glb` is the previous playable baseline. Open `/shape-test/` for `assets/models/Rave_Rebuilt_ShapeTest.glb` in the Practice Arena.

## Sculpted candidate review

Checkpoints live locally under `assets/blender/checkpoints/rave-rebuilt/milestones/`. Use `25-recessed-helmet.blend` to edit individual pieces or `28-shape-texture.blend` for the combined textured model.

| Checkpoint | Work saved |
| --- | --- |
| 22 — Sculpted thorax | Replaced the old breastplate and shoulder studies with a deeper shell, angled rails, collar slot, vent, triangular light, rear service cover, yellow yokes and round shoulder caps. |
| 23 — Waist and rear pelvis | Ribbed flexible connector, tapered cradle, paired glute shells, rear keel, angled guards, thigh sockets and tapered thighs. |
| 24 — Articulated lower body | Shaped calf housings, paired knee bearings, front and rear plates, broad outsole, sloped instep, toe stabilizers and a deeper heel. |
| 25 — Recessed helmet | Lowered dome beneath the cross, stepped front and rear crests, circular hub, continuous beveled visor surround, lower latch and rear frame. |
| 26–28 — Export preparation | Combined rigid armor, unwrapped the new UV atlas and packed the baked finish into Blender. |

Checkpoints 29–32 replace the raised rear visor-like border with a shallow curved service cover, stepped corners, a crest socket and three cooling slots. Use `29-curved-rear-helmet.blend` for editable pieces and `32-rear-helmet-texture.blend` for the revised baked model.

Matched horizontal sections in millimeters use the method below.

| Section | Original | Previous rebuild | Shape test |
| --- | ---: | ---: | ---: |
| Chest depth at 700 | 336 | 212 | 345 |
| Hip width at 490 | 288 | 344 | 286 |
| Hip width at 460 | 323 | 364 | 312 |
| Waist width at 580 | 198 | 184 | 168 |
| Knee width at 260 | 202 | 128 | 190 |
| Calf width × depth at 200 | 199 × 269 | 146 × 155 | 194 × 249 |
| Boot width × depth at 40 | 254 × 425 | 190 × 270 | 249 × 427 |

The 4,861,488-byte GLB includes a 1536 × 1536 base-color map and a 512 × 512 packed occlusion, roughness and metallic map. The pair occupies 578,814 bytes. Checkpoint `34-surface-and-cavity-bake.blend` reduces noisy chipping, adds rear-helmet scuffs and bakes short-range occlusion between rigid surfaces that move together. The preview uses standard external world lighting and shadows without per-character environment reflections. The rig, inverse bind matrices and all 10,856 sampled channels match the released rebuild.

The preview raises the visual root by the amount the lowest boot vertex would penetrate the support plane. This correction lives in `src/player/shapePreview.js` and applies after gesture mixing. Other viewers using the GLB directly may show sole penetration.

The browser smoke check exercised 29 face choices, started and stopped all 50 gestures, checked the idle and walking soles, and verified mobile panel bounds. The Blender motion sweep found foot and shin intersections in the inherited Side Kick preview. The larger boots overlap on 14 of 34 sampled frames versus 10 on the earlier model. The kick needs a separate leg-path correction. Full obstacle and stair clearance remains to be reviewed. The waist is deliberately slimmer than the reference and the boots sit straighter in Idle.

Local comparison sheets in `assets/blender/checkpoints/rave-rebuilt/renders/` include `Rave-shape-review.jpg` (textured front and rear) and `Rave-clay-review.jpg` (four neutral-gray views).

## Original modeling brief

The first review should show a deep, layered chest over a short mechanical waist, a tapered pelvic guard, and substantial lower legs supported by long heels. The face should sit inside a clearly readable protective frame. Check these shapes in neutral gray before spending time on the final paint.

## Evidence and measurement method

I compared the GLBs in their exported rest poses, including front, rear and crown projections. I intersected mesh edges with horizontal planes at identical heights in both files. The table uses millimeters, rounded to the nearest millimeter, with the Blender origin as the datum. Blender Z is height, X is lateral, and negative Y points forward. The GLB equivalent is Y up and positive Z forward. Positive front and rear distances below measure outward from the origin.

| Cross-section | Original | Rebuild | Implication |
| --- | ---: | ---: | --- |
| Chest at 640 mm, front / rear | 139 / 142 | 106 / 84 | Give the lower ribs and rear casing depth. |
| Chest at 700 mm, front / rear | 166 / 170 | 112 / 100 | Add about 54 mm in front and 70 mm behind at this level. |
| Chest at 740 mm, front / rear | 158 / 162 | 110 / 99 | Roll the upper faces back toward the collar. |
| Abdomen at 580 mm, width × depth | 198 × 212 | 184 × 150 | Recess and darken the link visually. The original has a deeper core. |
| Abdomen at 550 mm, width × depth | 216 × 208 | 193 × 156 | Preserve adequate overlap through torso bends. |
| Hips at 490 mm, total width | 288 | 344 | Bring the outer edges in by about 28 mm per side here. |
| Hips at 460 mm, total width | 323 | 364 | Taper the center guard independently of the thigh shells. |
| One leg at 260 mm, width × depth | 202 × 169 | 128 × 146 | Add most of the knee width at the side bearings. |
| One leg at 200 mm, width × depth | 199 × 269 | 146 × 155 | Flare the calf and start the boot transition higher. |
| One leg at 140 mm, width × depth | 222 × 373 | 138 × 140 | This section includes the instep and heel. |
| One boot at 40 mm, width × depth | 254 × 425 | 190 × 270 | Add approximately 53 mm at the toe and 102 mm at the heel. |
| Center front at 870 mm, chin | 270 | 215 | Advance the chin and blend into the corner posts. |
| Center front at 1,040 mm, glass | 239 | 235 | Keep the current screen surface as the expression anchor. |
| Center front at 1,180 mm, brow | 271 | 261 | The brow already projects. Increase its step and edge definition. |
| Center front at 1,220 mm, crest | 291 | 247 | Give the forehead block its own profile. |
| Crown at 1,300 mm, width × depth | 219 × 221 | 277 × 318 | Lower the surrounding quadrants to reveal the cross. |

Chest sections use the central 280 mm strip to exclude the arms. Head readings use the frontmost surface within 35 mm of the midline. Hips include adjoining thigh geometry. Leg sections use the positive-X half. These are outer envelopes at a given height, so several moving pieces can contribute. The original sole reaches about 31 mm below the origin and the rebuild about 18 mm below. Compare a second set of views aligned at floor contact before setting final boot heights.

## Review of Gemini’s analysis

| Finding | Decision |
| --- | --- |
| Chest depth should double | Revise. At 700 mm the measured depth grows from 212 to 336 mm, about 1.58×. A bone’s full bounding box can include geometry from other heights or stray weights. Using 272 mm as the sternum projection would overshoot the sampled front by 106 mm. |
| Yellow shoulder bridges, paired sloping ribs and rear housing | Adopt the shapes. Use the references to judge paint. The rear mass reads as an integrated shell. A separate backpack, working thrusters and extra glowing strips are interpretations. |
| Narrow the waist and shrink the pelvis to 187 mm | Separate the abdominal link, central pelvic component and complete hip silhouette. The link is already slim. About 190 mm is a plausible trial width for the central housing alone. |
| Increase leg width by 1.5× | Appropriate around the knee. The width ratio at 200 mm is about 1.36×, and the boot at 40 mm is about 1.34×. Use changing sections along the leg. |
| Advance the whole display frame by 25–35 mm | Use different offsets for the brow, crest, sides and chin. A uniform offset would exaggerate the brow and leave the chin shallow. |
| Raised cross and hub | Confirmed in plan view. The two helmets already peak within about 2 mm of one another. Create relief by reshaping the broad upper dome around the hub. |
| Flat shading and paint suppression | Inspect exported normals, bevels and lighting separately. GLB stores triangle normals and material assignments. A Blender smooth-face count depends on import settings. The current paint mask covers selected torso, pelvis, upper-arm and thigh regions. Clavicles are outside that mask. Use explicit panel assignments for new yellow parts. |

## Build sequence

### 1. Establish a reproducible comparison

- Start from the rig and actions in `assets/blender/checkpoints/rave-rebuilt/milestones/14-full-body-texture.blend`. Use the earlier separate armor objects as modeling references. Verify that the current hands, face hierarchy and action slots survive any part transfer.
- Save a new numbered checkpoint for each accepted stage under `assets/blender/checkpoints/rave-rebuilt/milestones/`. Keep comparison renders and temporary exports in the adjacent ignored folders.
- Align the rig origins in rest pose. Lock orthographic front, side, rear, top and three-quarter cameras. Capture a gray material pass, a lit color pass and a floor-aligned Idle pose. Use the same camera scale for both characters.
- Compare the projected outlines against `assets/references/rave/symmetrical front facing.png` and `assets/references/rave/Rave in T-Pose.png`. Use `assets/references/rave/Waving Weathered Mecha Robot.png` for folded-arm clearance and the relative prominence of paint and metal.

### 2. Chest, collar and shoulder bridges — first review

1. Reprofile the closed breastplate on `Chest`. Build a shallow collar shelf, a forward trapezoidal sternum pod, and an undercut returning to the abdominal connector. Follow the three chest sections above. Keep the broadest projection close to the badge height.
2. Sink a smaller triangle into a machined surround. Place a short amber collar inset above it. Run two angled side rails down toward the lower lip and cut a shadowed horizontal vent under the badge. Keep the existing chest signal as the main light source.
3. Build rounded lower side housings that tuck under the rails. Wrap the rear shell around a stepped central service cover, leaving recesses behind the shoulder blades. Check the side silhouette for balanced front and rear mass.
4. Give each clavicle a yellow curved bridge between the collar and shoulder cap. Add a dark pad above and a cutaway beneath. Let the bridge follow `Clavicle.L/R`, the round outer cap and recessed bearing follow `UpperArm.L/R`, and the sternum follow `Chest`. Keep a visible narrow yellow sleeve between shoulder and elbow where the reference shows it.
5. Check the chin against the collar during downward head movement. Check the forearms against the deeper sternum in guard, crossed-arm poses and carrying. Inspect the carried-object socket and first-person visibility before moving any attachment points.

**Accept when** the sloping rails and folded lower lip read in a gray three-quarter view, yellow shows between each shoulder and the chest in Idle, and raised arms clear the bridges during Wave and Victory.

**First blockout.** The local checkpoint `assets/blender/checkpoints/rave-rebuilt/milestones/15-chest-and-shoulder-blockout.blend` adds depth to the existing chest and back shell and adds yellow armor bridges weighted to the clavicles. Side rails, vents, a separate rear cover, bridge weathering and animated clearance review remain part of the next pass. The front and rear Idle comparison is in `assets/blender/checkpoints/rave-rebuilt/renders/chest-blockout-review.jpg`.

### 3. Waist, pelvis and upper thighs

1. Replace the bright uninterrupted middle band with dark, overlapping bellows on `Spine`. Let the lower ribs hide part of the connector. Check the front and side together before changing its width.
2. Replace the broad horizontal hip shelf with a narrow, vertically beveled center wedge on `Pelvis`. Start with a roughly 100 mm visible center face inside a 185–210 mm housing. Angle paired yellow hip guards up and outward, then return them around the back.
3. Shape the upper thigh shells inward toward the sockets and flare them toward the knees. Preserve the joint centers for the first pass. Use overlapping dark socket cups to cover the gap at full flexion. Recheck total width at both hip stations.

**Accept when** the silhouette narrows below the chest and opens again toward the knees, the hip guards clear a raised thigh, and the waist stays closed in a crouch, high kick and torso twist.

**Torso checkpoint.** `assets/blender/checkpoints/rave-rebuilt/milestones/16-layered-chest-and-pelvis.blend` adds the stepped breastplate, inset amber rails, lower vent, paired rib housings and rear service panel. It also darkens the waist and narrows the pelvis shell while keeping the joint centers. The hip guards and new torso pieces are separate, rig-weighted parts for further edits. The new panels use solid preview materials until the UV and weathering pass.

### 4. Knees, calves, boots and ground contact

1. Retain the knee hinge and build out the sides with stepped dark housings and circular hubs. Give the front greave a raised yellow center and chamfered returns. Wrap a separate yellow plate around the rear calf. Keep the back of the knee open for flexion.
2. Use the 260, 200 and 140 mm sections to transition from the knee to the ankle. Divide the lower volume between the moving shin and the boot cowl. Inspect the overlap as the ankle rotates.
3. Block out a sloping yellow instep, raised charcoal toe box with an inset rim, side stabilizers, an outer ankle bearing and a deep rear heel. Start near a 250 × 410 mm footprint and approach the reference where gait permits. Put the heel and cowl on `Foot.L/R`. Verify actual toe motion and weights before assigning any new toe plate to `Toe.L/R`.
4. Check both boots through passing steps, pivot turns, crouching, jumps, landings and kicks. Inspect toe-to-floor and heel-to-floor distance through the complete stride. Test stair edges, ramps, narrow platforms and the gameplay collision radius. Reduce hidden inner flares first if feet intersect.

**Accept when** the rear view shows a planted heel and a layered calf, both feet clear each other, and the existing contact timing still feels grounded.

**Lower-leg checkpoint.** `assets/blender/checkpoints/rave-rebuilt/milestones/17-knees-calves-and-boots.blend` layers raised front greaves, rear calf plates and external bearings over wider shin shells. The enlarged boots add instep cowls, toe bumpers, lateral stabilizers and deeper heels. The new boot parts follow the Foot bones. The new panels use solid preview materials pending the texture pass. The matched Idle render is saved under `assets/blender/checkpoints/rave-rebuilt/renders/legs-transformation-review.jpg`.

### 5. Crown, visor casing and back of head

1. Preserve the ear assemblies as alignment landmarks. Rebuild the top into four gently curved armor quadrants. Run a raised longitudinal rail from a stepped forehead block to a rear block and a transverse rail toward each ear. Seat a circular cap at their intersection with an annular groove and narrow bevel. Match the apex height and the smaller 1,300 mm section together.
2. Keep the display curve and native eyes and mouth anchored to the approved face. Form a continuous protective surround with a short upper hood, chamfered corner posts, an angled steel inner return and a projecting lower sill. Bring the chin forward more than the brow. Give the central latch a recessed horizontal indicator.
3. Frame the back panel with a stepped rim, softened corners and a lower latch. Check the rear silhouette from the normal follow camera, where players spend most of their time.
4. Smooth continuous glass and dome surfaces selectively. Split normals at panel breaks and retain thin highlights on real beveled edges. Check that the frame reads under the dark Practice Arena lighting. If glass geometry changes, update the profile in `src/player/visorTester.js` and the native face geometry together.

**Accept when** the cross and hub are visible from above in gray, the display sits behind the rim from both oblique angles, and all 29 expressions including Blink in Neutral and the animated talking mouth stay clear of the frame.

**Crown checkpoint.** `assets/blender/checkpoints/rave-rebuilt/milestones/18-helmet-crown.blend` adds the raised longitudinal and transverse rails and a circular steel-rimmed hub. All crest parts follow the Head bone. The visor casing and rear panel are the next helmet steps. The top and three-quarter Idle comparison is saved under `assets/blender/checkpoints/rave-rebuilt/renders/crown-transformation-review.jpg`.

### 6. Finish, export and release gate

- Mark each panel by finish before joining armor. Protect the shoulder bridges, hip inserts and rear greaves from broad color masks. Repack UVs, bake the base color and metallic/roughness maps, and reserve the strongest wear for exposed edges. Use shared materials across repeated parts.
- The baseline is 4,952,828 bytes, leaving **47,172 bytes** below 5,000,000. Measure a geometry-only candidate early. Reclaim space from hidden faces only where the shell stays closed, redundant edge loops and atlas encoding. Record actual triangle count, vertex count, draw calls and bytes after export. Flag a budget overrun before reducing visible detail or dropping any clips.
- Verify joint names, inverse binds, attachment hierarchy, all 68 clip names, durations and sampled channels against the baseline. Check rigid ownership on added components and inspect for isolated moving vertices, exposed interiors, inverted normals, flickering seams and texture bleed.
- Test the candidate in the arena at gameplay distance and in close-up on desktop and mobile. Exercise all 50 gesture previews. Include Fight stance → Thumbs-up, Angry → Thumbs-up, movement cancellation, combat interruption and Stop. Check the 29 face choices and the return to Neutral.
- Record matched views, measurement deltas, remaining clipping and the browser download size in this folder. Review the candidate with the user before any main-game promotion.
