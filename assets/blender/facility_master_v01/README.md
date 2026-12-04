# Rave Explorer | Full facility greybox V01

## Full assembly export and character scale review

[Full facility GLB](facility_master.glb) contains 447 meshes and embedded textures. [Export validation](export_validation.json) records the round-trip checks against 441 collision volumes. [Character scale scene](facility_scale_review.blend) imports the existing Rave asset at its original scale. [Doorway scale render](rave_scale_review.png) compares the character with the 3 × 4 m doorway.

Rave measures approximately 1.35 m high in the imported rest pose. Open `?world=facility-master` from the local game server to play the full review route. Use **T** or tap **Use** at the S01 console and on the lift. The first lift ride stops at the checkpoint, and the second reaches the garden deck. Follow the amber floor markers to the S08 overlook.

For a local playtest, start `python -m http.server 8000 --bind 127.0.0.1` from the repository root, then open the full facility route at port 8000. See the detailed [activation chamber](facility-detail-activation.png), [atrium overlook](facility-detail-atrium.png), and [lower court](facility-detail-court.png) with Rave in the browser.

The browser adds the detailed S01–S02 architecture from `src/worlds/facilityMaster/detail.js`. This keeps the GLB suitable for reviewing the complete massing in Blender.

The S03–S04 browser details come from `src/worlds/facilityMaster/industry.js`. See Rave in the [industrial hall](facility-detail-industry.png), [security transit tunnel](facility-detail-transit.png), and [cargo lift](facility-detail-lift.png). The lift's **Use** prompt names the stop it will travel to next.

Rebuild the export and scale review with Blender in background mode using `assets/blender/facility_master_v01/export_review.py`. This script reads the existing master scene and writes its outputs inside this directory.

This Blender assembly follows the [S01–S08 master plan](../../../docs/narrative/production/world_architecture_v01/10_master_facility_plan_S01_S08.md). The full facility lives in this directory. Project Aurora has its own prototype and references.

- [Blender scene](facility_master_greybox.blend) with sector collections, review cameras, packed textures, and passive collision bodies. Enable the **Roofs** collection for the enclosed scene. Use Material Preview to see the tile, painted panel, and brushed metal textures.
- [Cutaway](facility_cutaway.png) and [textured S01 trial render](s01_bay_review.png). The cutaway uses solid viewport colors to make the route easier to read.
- [S01 bay and door GLB](s01_bay_and_door.glb) with embedded textures, a threshold-centered origin, and separate 1.6 m sliding leaf animations. The clear opening is 3 m wide by 4 m high.
- [Collision boxes](collision_boxes.json) use game-space meters and the `worldState.js` box fields. Blender coordinates are `(x, −z, y)`. Door bounds describe the closed state and include travel offsets. The lift starts at −8 m and includes stops at 0 m and +8 m. Register these volumes when integrating with the browser world.

The S01–S02 layout follows the browser slice. The next sectors use draft placements for the industrial equipment, lift, lab partitions, core ascent, and exterior terrain. The freight boundary is open for reviewing the full route in Blender. The S01 door is closed at frame 1 and open at frame 36. The lift reaches its intermediate stop at frame 120 and the upper landing at frame 220.

Rebuild in a fresh Blender 5.0 background process from the repository root.

```text
blender --background --factory-startup --python-exit-code 1 --python assets/blender/facility_master_v01/build_facility.py
```
