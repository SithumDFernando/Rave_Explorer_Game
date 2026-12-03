# 05 · From a tested bay to a runtime kit

**Future production proposal** — No Blender scene, model or manifest is changed by this plan. The smallest browser build uses shared Three.js primitives. Author finished pieces only after the [first walk](06_S01_S02_greybox_blueprint.md) passes.

## Source organization and assembly

1. In a future approved production area, separate a shared kit library, an S01/S02 assembly file, and one file per hero. Suggested paths include `assets/narrative/production/blender/kit/facility_kit_v001.blend` and `assets/narrative/production/blender/layout/S01_S02_v001.blend`. Link collection instances into the layout. Keep a read-only character reference, review cameras and guide rulers excluded from exports. Never edit or export Rave from the environment file.
2. Use collections GUIDE, KIT, HERO, COLLISION, CAMERA_PROXY, REVIEW and EXPORT. Name objects by stable identity and role, for example `KIT_DOOR_01__Frame`, `KIT_DOOR_01__Leaf_L`, `COL_BOX__Jamb_L`, `CAM__Leaf_L`, `SOCKET__Use`. Store semantic ID and variant separately from Blender's numeric suffix. Give each exported asset one unit-scale root.
3. Work in meters at unit scale 1. Convert game (x,y,z) to Blender (x,−z,y) for scene placement. Use standard glTF Y-up conversion once. Mark a +Z game-facing arrow and a 4-unit ruler. Validate both after reimport. Snap 4/2/0.25 as in [02](02_architectural_dimensions.md), rotating in quarter turns. Apply scale before evaluating bounds. Avoid negative-scale mirroring.
4. Put deck origin at a marked top corner, wall at lower left on its finished face seen from the room, post at foot center, stair/ramp at lower entry center. Door parent is threshold center. Child sliders use centers with explicit closed offsets and local translation axes. Hinges pivot at the actual pin. Store the console socket independently of the imported pivot.
5. Generate straight bays, returns, trim, louvers, utility bends and proxy metadata from the same parameters. Run Blender Python through MCP only in the intended future production file. Rebuild into a dedicated generated collection, never globally clear a scene. Review hero silhouettes, handles, maintenance access, material breakup and wear manually.

## Materials and export gate

Use shared slots for graphite frame, pale paint, brushed metal, floor, standby, active display and glass. Keep one trim sheet and a small sign atlas where practical. Treat base color and emitted color as color data, packed roughness/metalness and normals as data. Trial 1K trims first. Increase only after inspecting game-camera texel density. Preserve source UVs for reused kit textures. Vary instance color or decals before duplicating materials. Offset decals 0.005–0.01 or use polygon offset.

Export selected render collections as self-contained GLB by family. Keep moving leaves as named rigid nodes, exclude construction rigs, reference cameras, lights and proxy render geometry. Export proxy data alongside the asset from evaluated transforms. Reimport to a clean review scene and load in Three.js. Check unit ruler, pivots, child names, normals, winding, material assignments, seams at a 90° corner and door travel at closed, half and open. Recompute bounding volumes after geometry changes. Use opaque surfaces where possible, alpha-tested cutouts with depth writes and a single ordered transparent pane where necessary. Check both sides of glazing without making the entire kit double-sided.

## Proposed manifest entry

Illustrative fields for a future file. No such shipped asset is assumed.

```json
{
  "id": "KIT-DOOR-01",
  "revision": 1,
  "status": "planned",
  "source": "assets/narrative/production/blender/kit/facility_kit_v001.blend",
  "runtime": "./assets/models/facility/kit_door_01.glb?v=1",
  "units": "m",
  "origin": "threshold-center",
  "clearOpeningXY": [3, 4],
  "leafNodes": ["KIT_DOOR_01__Leaf_L", "KIT_DOOR_01__Leaf_R"],
  "closedCenterX": [-0.75, 0.75],
  "travelX": [-1.6, 1.6],
  "blocker": {"min": [-1.5, 0, -0.1], "max": [1.5, 4, 0.1]},
  "cameraNodes": ["KIT_DOOR_01__Leaf_L", "KIT_DOOR_01__Leaf_R"],
  "licenseReview": "pending"
}
```

Add source pack, notices, author, hashes, texture dependencies, material slots, local bounds, socket transforms and approved reference revision before release. Increment the changed asset query on export and the script entry query on code changes. Keep the registry in `src/worlds/assetPaths.js` for curated assets. No Rave version change for world-only work.

## Runtime ownership

- Use a single mounted group. Map local proxies into world coordinates after transforms. Register axis-aligned boxes as minX/maxX, minY/maxY, minZ/maxZ plus surface. Use the existing cylinder and Z-ramp formats where appropriate. Split concave shapes and openings. Merge contiguous coplanar solid runs only if gaps remain correct. Use simplified opaque mesh targets for camera raycasting. Update leaf matrices before ray tests and gate passage by measured inner edges.
- Follow `src/worlds/hub/world.js` for mounted and mountEpoch. `src/minigames/resources.js` provides loadGLTF and disposeObjectTree. Cache promises per mount and clone static instances from one load. Ignore stale completion and release exclusively owned late results. Never dispose a shared map still used by another owner. Keep a single disposal owner per resource, including unparented templates, failed partial assemblies and camera-only meshes.
- Instance repeated opaque bays by geometry, material and spatial region. Keep independent collision records and camera targets. Keep interactive leaves separate. Update instance bounds after placing transforms. Use low-detail distant silhouettes with no small shadow casters. Retain 0.1/250 clipping, DPR cap 2 and scene shadow bias settings. Use `setAtmosphere` and restore via `resetAtmosphere` on exit when starting from defaults.

## Profile before setting budgets

Compare the same camera path in Hub, primitive facility and dressed facility on a target laptop and phone. Record hardware, browser, viewport, DPR, cold/warm load bytes and timings, first usable frame, median and p95 frame times, draw calls, triangles, geometry and texture counts from renderer.info, and camera-ray cost. Repeat with shadows, glass and distant tiers independently disabled. Log mount/exit cycles after warmup and wait for late loads. Investigate sustained growth against baseline, not a single cached allocation. Choose budgets and texture sizes from those results. No performance results are claimed here.
