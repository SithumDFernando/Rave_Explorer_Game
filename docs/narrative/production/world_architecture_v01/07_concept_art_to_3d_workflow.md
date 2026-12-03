# 07 · Keep the room fixed while exploring the art

**Handoff boundary** — The parallel concept session owns its files. This workflow can start with the measured plan alone. Later accept supplied references read-only by path and revision. No image, approval, visual lock or usage right is assumed. Follow `docs/narrative/art_direction/image_generation_workflow.md`, `docs/narrative/art_direction/style_consistency_rules.md` and `docs/narrative/art_direction/concept_reference_index.md`.

## Review sequence

1. **Select an anchor.** Ask the art owner to nominate one S01-V01 and one S02-V01. Record draft or approved status, owner, version, rights, inputs and prompt lineage. Extract silhouette, panel rhythm, material swatches, wear, light direction and one memorable feature per room. Separate observations from guesses about hidden geometry. If candidates disagree, retain the greybox and compare the alternatives on one bay.
2. **Build the spatial reference.** Recreate the tested numeric layout in Blender with an unmodified scale reference. Mark finished faces, door center, two corridor returns, balcony datum and tower axis. Generate plan and section orthographically from geometry. A generated overhead illustration cannot override these measurements.
3. **Match cameras.** Save a review camera for each view. Log game-space eye, target, vertical FOV, aspect, crop, exposure, door state and layout revision. Match verticals and vanishing lines by adjusting lens and camera before touching walls. For a perspective render with horizontal sensor fit use horizontal FOV = 2 atan(aspect × tan(vertical FOV / 2)). Compare against the real game capture at the same aspect. Render clay, material ID, depth and a clean beauty pass.
4. **Refine a view.** Supply the approved style anchor plus the exact clay view to a later authorized image edit. Mask only finishes or a specific component. Preserve frame edges, occlusion, aperture count, scale witness and shadow direction. Request blank sign faces. Reject invented exits, shifted floor levels, altered Rave, natural horizon or story text. Save any derivatives separately under a new revision.
5. **Cross-check views.** Move the actual Blender camera for every alternate. Overlay output on the clay silhouette at partial opacity. Compare door corners, post spacing, horizon, bridge crossing and tower collar across at least opposing views. If they disagree, regenerate from corrected geometry or discard the image. Do not average contradictory dimensions.
6. **Extract parts.** Crop useful motifs as reference cards with ID, front/side evidence, unknown back faces, required clearances, material slots, reuse candidate and owner. Derive width from the bay, not pixel ratios. For example, a ribbed doorway becomes two jamb inserts, one header and a service strip around the unchanged 3 × 4 aperture. Fit existing leaf geometry first. Do not project baked shadows or generated lettering into final albedo.
7. **Model and integrate.** Parameterize repeated parts, manually resolve fabrication seams and hero forms, then review a single assembled corner with Rave. Run the export gate in [05](05_blender_production_pipeline.md). Replace one proxy family at a time, retain gameplay anchors, compare fixed browser captures and rerun collision, camera, lifecycle and performance tests. Roll back that family if readability suffers.

## Camera sheet for the first review

Candidate coordinates are game-space eye → aim. Architectural cameras may differ from the player camera. Keep both labeled.

| Reference | Shot and purpose |
|---|---|
| S01-V01 | (0,2.2,−5.4) → (2,1.2,1). Look back from exit toward cradle. Do not move the console just to fit a hero shot. |
| S01-V02 | (0,3,5.4) → (0,0.8,1). Actual reset framing toward the door. |
| S01-V03 / V04 | West wall toward cradle, then a separate detail of its boot support and cable connection. |
| S01-V05 / V06 | (10,2,−16) → (10,1.6,−24) for threshold, then measured plan. |
| S02-V01 | (10,3,−20.6) → (10,0.8,−25) for normal follow at endpoint, plus a labeled upward look to examine height. |
| S02-V02 / V03 | Lower court looking back to balcony and lateral view across tower. Production cameras only. |
| S02-V04 / V05 | Reverse toward corridor and close view of a repeated structural bay. |
| S02-V06 / V07 | Defer repair alcove until placed. Generate overview directly from the tested geometry. |

**Decision record** — For each accepted revision keep reference ID, camera ID, blockout revision, fixed landmarks, accepted finish changes, rejected inventions, unresolved surfaces and browser comparison. A style approval authorizes no story change. Keep any future S08 production views outside the opening reference set.
