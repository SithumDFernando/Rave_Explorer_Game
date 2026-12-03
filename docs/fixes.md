# Rave Explorer — Future Fixes & Technical Debt

This document tracks identified visual defects, combat animation polish items, and gameplay mechanics that need dedicated revision and fixes in future development cycles.

---

## 1. Character Actions & Combat Animations (Authoring & Rework)

Current procedural bone offsets and synthetic poses for complex actions lead to biomechanical inconsistencies due to skeleton roll angles and chibi mecha proportions. These must be properly authored as dedicated keyframed actions in Blender (or through cleaned preset retargeting) and baked into the animation catalog.

- **Punching Actions Rework**:
  - Replace temporary/procedural strike cycles with cleanly authored, weight-responsive punching actions (Jab, Cross, Finisher / Uppercut).
  - Ensure natural closed-fist rotations, shoulder torque, forward hip engagement, and correct palm facing directions throughout impact and recovery.
- **Kicks & Leg Sweeps**:
  - Refine spin kicks and roundhouse sweeps so ground support feet remain planted without sliding or penetrating geometry.
  - Implement proper leg chambering, extension, and retraction phases.
- **Crouch & Crouch-Walk**:
  - Author a dedicated `Crouch_Idle` and `Crouch_Walk` action directly in Blender rather than relying on runtime procedural bone pitch (which causes rotational artifacts across bones with rolled local coordinate systems).
  - Ensure knees, hips, and foot soles compress naturally with realistic armor clearance.
- **Stealth Movement**:
  - Add low-profile stealth locomotion (deliberate low footsteps, tucked silhouette, slowed cadence, reduced audio presence).

---

## 2. Character Geometry, Gaps & Surface Holes (Mesh Cleanup)

During animation deformation and close visual inspection, several surface imperfections and geometry disconnects appear across Rave's model:

- **Surface Gaps & Seams**:
  - Inspect and bridge gaps between modular armor shells (neck collar to torso, shoulder caps to upper arm, thigh-to-pelvis joints).
- **Mesh Holes & Non-Manifold Geometry**:
  - Identify and seal unintended holes/open boundaries in the character mesh geometry inherited from the initial generative model.
- **Weight Painting & Volume Preservation**:
  - Clean skin weights around deep flexion zones (armpits, knee hollows, groin) to eliminate mesh self-intersection, tearing, or exposing internal void spaces during extreme postures.

---

## 3. Precision Aim & Throwing Mechanism (Mechanics & Controls)

The current throwing mechanic uses a rough forward camera pitch vector and basic trajectory approximation. This must be upgraded into a full precision targeting and ballistic delivery system:

- **Aim Mode / Over-the-Shoulder Camera**:
  - Implement an aim down sights (ADS) or over-the-shoulder camera zoom state when holding an object (e.g., hold `Right-Click` while carrying).
  - Constrain player rotation to match camera yaw while aiming.
- **Real-Time Predictive Trajectory Arc**:
  - Upgrade the trajectory projection from simple forward steps to a continuous ray/sphere cast parabolic path that accounts for drag, obstacle intersection, and target impact prediction.
  - Display an animated landing marker / reticle decal at the predicted ground or surface impact point.
- **Charge & Release Throw Power**:
  - Add an intuitive charge mechanic (hold throw button to increase throw distance/velocity, release to heave).
  - Support both lob arcs (for tossing over barriers onto elevated decks) and direct fast throws (for hitting combat targets or activating switches).
- **Socket Alignment & Hand Attachment**:
  - Fine-tune object socket orientation so carried props rest naturally in Rave's palms rather than floating or clipping into forearms.

---

## 4. Rave Rebuild — Fighting & Kicking Body-Language Polish (Drafts Only)

- **Kicking & Combat Actions (`#41`–`#53`) Not Finalized**:
  - The 13 kicking and fighting/combat previews (`FrontKickPreview`, `RoundhouseKickPreview`, `SideKickPreview`, `LowSweepPreview`, `FlyingKickPreview`, `FighterBouncePreview`, `BringItOnPreview`, `ParryPreview`, `BackstepEvadePreview`, `GuardBreakPreview`, `SpinBackfistPreview`, `BattleCryPreview`, and `GloveTapPreview`) in `assets/models/Rave_Rebuilt.glb` (`10-combat-gestures.blend`, cataloged in `docs/Rave Rebuild/expressions-and-body-language.md`) are **first-draft passes only**—acceptable as temporary placeholders, not final quality.
  - Revisit all 13 actions in a dedicated polish pass to refine anticipation, hip/torso torque, weight transfer, footwork/pivot grounding, limb extension silhouettes, and recovery timing.
