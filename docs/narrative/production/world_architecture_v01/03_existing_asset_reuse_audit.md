# 03 · Reuse decisions before modeling

**Scope** — Local file and dependency inspection, selected vertex bounds and source usage. No loader, lighting or animation test has been run. The classifications are proposals for this facility. “As supplied” permits placement, grounding and a separate collision wrapper. It does not promise style approval. See the [complete file ledger](03a_kit_inventory.md).

## A blocking dependency for some kit choices

Of 112 curated GLB/glTF models inspected, 25 architecture and 15 industrial GLBs reference `Textures/colormap.png` relative to their own directory. Neither `assets/kits/scifi_architecture/Textures/colormap.png` nor `assets/kits/industrial/Textures/colormap.png` was present. For example, `corridor.glb` declares an image URI despite being binary. This is a static dependency finding, not a measured browser failure. Do not rely on these appearances. Later, match each original pack's exact licensed palette to its UVs, validate case-sensitive requests and colors or author a replacement material in a separate derivative. Do not substitute an arbitrary atlas. The initial slice needs no external model downloads.

## Shortlist by use

| Disposition | Existing file or planned ID | Recommendation |
|---|---|---|
| As supplied | `assets/kits/scifi_props/prop_computer.gltf` | First dress-pass console. Use the existing silhouette, attach a separate prompt anchor and status strip. |
| As supplied | `assets/kits/scifi_props/prop_locker.gltf`, `assets/kits/scifi_props/prop_shelves_wide_short.gltf` | Inset service storage away from jump routes. Place against a solid wall. |
| As supplied | `assets/kits/clutter/plant_small.glb`, `assets/kits/industrial/bollard_steel.glb` | Later garden bench or freight buffer. Keep props fixed and register solids. |
| Modify finish or fit | `assets/kits/scifi_architecture/door_frame_square.gltf` and `assets/kits/scifi_architecture/door_metal.gltf` | Trial as a pair. Check aperture, pocket travel and edge pivots before building a bespoke door. Never scale just the leaf to fit a mismatched opening. |
| Modify finish or fit | `assets/kits/scifi_architecture/platform_metal.gltf`, `assets/kits/scifi_architecture/platform_stairs_2.gltf` | Floor skin on a thick slab or paired stair strips. Replace underlying top face to prevent fighting. Verify tread count. |
| Modify finish or fit | `assets/kits/scifi_props/prop_light_wide.gltf`, `assets/kits/scifi_props/prop_fan_small.gltf` | Recess fixture in ceiling, match emission and trim. Inspect fan skin before duplication or freezing. |
| Modify finish or fit | `assets/kits/industrial/conveyor_long_sides.glb`, `assets/kits/industrial/robot_arm_a.glb`, `assets/kits/industrial/piston_square.glb` | Later S03 line behind guards. Resolve palette first. Any active movement requires its own physical review. |
| Modify finish or fit | `assets/kits/nature_ruins/tree_oak.glb` | Test as a distant S05 canopy with interior lighting and appropriate planter scale. |
| Greybox only | `assets/kits/scifi_architecture/room_large.glb`, `assets/kits/scifi_architecture/corridor.glb`, `assets/kits/scifi_architecture/corridor_corner.glb` | Scale references. Fixed openings, palette dependency and shell collision make shared boxes easier for the first route. |
| Greybox only | `assets/kits/scifi_architecture/platform_rails_2.gltf` | Compare silhouette only. Its footprint is not a straight 4-unit guard. |
| New custom | S01-POD-01, S02-LANDMARK-01 | No purpose-matched cradle or signature tower identified. Use simple registered masses now. Design hero surfaces after anchor approval. |
| New custom | KIT-RAIL-01, pocket adapters, service trims | Fit to the measured route and high containment requirement. Generate straight sections and end caps parametrically. |
| Unsuitable here | `assets/kits/robots/enemy_eyedrone.gltf`, `assets/kits/robots/enemy_quadshell.gltf`, `assets/kits/scifi_architecture/gate_lasers.glb` | Suggest combat or another challenge. Exclude from the opening. |
| Unsuitable here | `assets/kits/nature_ruins/tent_detailed_open.glb`, `assets/kits/industrial/gas_pump_modern.glb` | Introduce outdoor or roadside cues unrelated to the enclosed campus. |

## Measured source envelopes

Active scene, node transforms applied to base vertices, X × Y × Z in source units. Bounds describe outer extents only. They cannot establish walkable interiors.

| Source basename | Extents | Integration note |
|---|---|---|
| room_large | 20.001 × 4.25 × 20 | Much larger than the proposed chamber |
| corridor | 4 × 4.25 × 4 | Outer width leaves less than 4 clear |
| door_frame_square | 4.853 × 5.013 × 0.507 | Needs a taller service cavity or an adapter |
| door_metal | 2.106 × 4.049 × 0.102 | X runs −2.106 to 0, Z starts at 0. Mirror by rotation with depth compensation. |
| platform_metal | 4 × 0 × 4 | No structural depth |
| platform_stairs_2 | 2 × 1.009 × 2.073 | Check endpoints against 2 run |
| platform_rails_2 | 2.358 × 1.698 × 1.891 | Inspect returns and posts |
| prop_computer | 0.743 × 1.593 × 0.562 | Z −0.216…0.346. Center proxy on actual bounds. |
| prop_light_wide | 1.320 × 0.182 × 0.445 | Offset X origin at one end |
| prop_locker | 0.983 × 2.669 × 0.499 | Fits under a 4-unit ceiling |

## Repository precedents and rights

- `src/worlds/hub/resources.js` loads the computer and robot. `src/worlds/scifi/assets.js` assembles corridor repeats and two rotated leaves at scale 0.85. Its `src/worlds/scifi/interactions.js` immediately shifts the blocker vertically on toggle. Reuse the asset idea, replace that timing for this slice.
- `src/worlds/outpost/assets.js` places mixed kits with per-prop transforms. Do not inherit its bridge collider opt-outs. Keep the practice arena and Hub registries independent. Resolve kits through `src/worlds/assetPaths.js`. Retain sibling buffers and relative texture folders.
- `assets/kits/PROVENANCE.md` maps Kenney Modular Space and Nature to CC0, and reports Conveyor Kit as CC0. In `assets/kits/licenses/`, retain `kenney_modular_space_CC0.txt` and `kenney_nature_kit_CC0.txt`. No separate Conveyor notice seen. Confirm original pack and record before redistribution.
- Both `assets/kits/licenses/quaternius_megakit_standard.txt` and `assets/kits/licenses/quaternius_scifi_essentials_standard.txt` state CC0 1.0 for the supplied Standard Free sets. Do not infer coverage of additional editions. `assets/kits/licenses/simulator_kits_sampler_CC0.txt` covers the sampler and identifies the wood texture exception as CC0 too. Full products have separate terms.
- Directory membership alone cannot certify per-file origin in mixed folders. Record pack, author, version, notice, source hash, modifications and texture rights for selections. Leave archived packs untouched. This audit reports local notices only.
