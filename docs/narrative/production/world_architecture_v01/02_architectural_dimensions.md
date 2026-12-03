# 02 · Build around the camera and the body

## Verified in this checkout

| Evidence | Consequence |
|---|---|
| `src/physics/constants.js` gives radius 0.36, height 1.33, step 0.34, gravity −18 | Collision diameter is 0.72. This is a movement envelope, not the width of the animated character. |
| `src/player/model.js` defaults to `assets/models/Rave_Rebuilt_V1.glb` v1. `src/player/rig.js` initializes the rig. | Read-only measurement of active scene mesh POSITION vertices with node transforms gave X −0.951…0.951, Y −0.018…1.330, Z −0.297…0.294. Raw span 1.902 × 1.348 × 0.591. This excludes skin deformation, mixer poses and runtime boot grounding. Capture live idle, running and extended arms before fitting detail. |
| `src/player/controller.js` uses normal walk/sprint 2.5/4.6, airborne factor 0.85, upward box head checks and optional world clamp | Check ceilings as solid boxes and leave room beyond turns. Do not rely on a walking test alone. |
| `src/player/tuning.js` gives jump velocities 6.8 then 6.2, dash 8.5 for 0.36 s, dodge 7.2 for 0.45 s | Ideal rises v²/(2g) ≈ 1.28 and 1.07, combined ≈ 2.35 with apex timing. Add 1.33 to get ≈ 3.68 head height. Nominal dash 3.06 and roll 3.24. These estimates exclude discrete steps, mantles and starting elevation. |
| `src/player/locomotion.js` tests box tops above the current feet by >0.38 and ≤1.18, probe 0.71 forward with 0.12 tolerance, end 0.62 forward | An ordinary guardrail is climbable. Airborne approaches and props invalidate a simple height cutoff. |
| `src/physics/collisions.js` uses support margin 0.22, global fallback floor 0 unless baseFloorY supplied, ramps interpolate along Z | Keep genuine holes off the default support plane. Check seam support separately from wall separation. |
| `src/scene.js` has 50° vertical FOV, clip 0.1–250, orbit 2–15, polar maximum 0.48π. `src/game/worldSwitch.js` resets eye relative to feet at (0,3,4.4), target (0,0.8,0). | Reset boom ≈ 4.92. Reserve the rear and overhead volume, including camera motion on resume. |
| `src/game/cameraFollow.js` casts from smoothed target against individual camera meshes, nonrecursive. If hit distance < boom − 0.25, distance becomes max(1.2, hit − 0.25). | Center ray misses frustum corners. Below 1.2 the eye may pass a wall. Orbit minimum and occlusion floor differ. Test near corners, after dashes and after menu resume. |

## Proposed kit contract

One unit approximates one meter for authoring. Use X width, Y up, Z depth in game. Dimensions below are **clear** unless thickness is given. Use a 4-unit bay, 2-unit half bay, 0.25 construction snap and 0.05 detail snap. Reserve smaller offsets for finish only. Measure to finished faces.

| Element | Starting dimensions (units) | Validation |
|---|---|---|
| Wall / deck | 4 wide × 4 high × 0.25 thick, 2-wide infill. Floor 4 × 4 plan × 0.25 thick, 0.5 balcony edge | No lips, duplicate faces or split support at joints |
| Ceilings | 4 clear corridor and chamber, 6 for service plant, 8 for double-height labs. Plenum above | Use recessed fittings on jump routes. Compare 4 and 4.5 at bends. |
| Door | 3 wide × 4 high clear, 0.5 deep jamb assembly, lateral pockets in an 8-wide wall run | Centered collider leaves 1.14 per side. Raw extended mesh leaves ≈ 0.55. Test off-axis entry and jumping. |
| Paths | 4 clear service route, 6 public, 8+ freight. Straight bridge 4, occasional short 3 pinch, landing 4 × 4 minimum | Reserve a 4 × 4 turning square free of cabinets. No forced precision jumps. |
| Platforms | 4 × 4 rest, 4 × 8 runout, first overlook 12 × 8 | Allow stopping after a full dash or roll plus steering margin. |
| Stairs | 4 wide, five 0.20 rises per 1 up, 0.40 going, 2 run, level landing at least 4 deep | Try stepped boxes versus a continuous aligned ramp, never both supports. Inspect foot float, step-down and side entry. |
| Ramp | 4 clear, rise 1 in 6, 4 landing at each end, 4 headroom along slope | Start along Z. A rotated visual alone cannot rotate current support logic. |
| Guards | 1.1 handrail, 0.15 curb, full-height framed clear infill to 6 on exposed first-slice edges | Use one continuous tall player barrier per run. No low mantle target, stacked furniture or accessible panel top. |
| Camera | Reserve 5 behind spawn, 3.5 clear eye height there and 0.5 side margin around the initial boom | A 4-wide corridor cannot allow free 4.92-radius orbit. Accept controlled shortening, never seeing outside. |
| Atrium | Study 48 wide × 48 deep, 24 above and 24 below deck, 12 structural pitch, galleries every 8 | Compare against a 36-wide variant at identical FOV. Favor readable far bays over more volume. |

**Scale gate** — Walk, sprint, roll, jump twice, dash diagonally, attempt mantle from nearby props, then orbit at both zoom limits. Record boot, crown and hand clearance plus camera contact at each constriction. Recheck portrait, square, widescreen and ultrawide. Prefer moving a wall or recessing a fixture before touching shared movement tuning. None of these proposed dimensions has been playtested.
