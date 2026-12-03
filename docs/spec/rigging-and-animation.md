# Rave Explorer — Rigging & Animation Technical Specification

This document details the armature architecture, humanoid biomechanics, animation catalog, and Blender glTF export pipeline for **Rave** (`assets/blender/rave_v0.blend` and `assets/models/Rave_Rigged.glb`).

---

## 1. Armature Architecture (`Rave_Rig`)

Rave is rigged with a 62-bone armature configured in Blender 5.0.

- **Total Bones**: 62 (54 deform bones + 8 non-deform IK/pole helper controls).
- **Coordinate Space**:
  - Grounded at `Z = 0.0` (soles of the feet touch ground plane).
  - Model centered at `X = 0.0`.
  - Facing `-Y` in Blender (translates to `+Z` in Three.js coordinates).
  - Bounding dimensions: `1.90 m` wide (wingspan), `1.33 m` tall.

### Bone Hierarchy & Deform Groups

```text
Root (deform)
 └── Pelvis (deform)
      ├── Spine (deform)
      │    └── Chest (deform)
      │         ├── Neck (deform)
      │         │    └── Head (deform)
      │         │         ├── EarFlap.L (deform, pitch-constrained)
      │         │         └── EarFlap.R (deform, pitch-constrained)
      │         ├── Clavicle.L (deform)
      │         │    └── UpperArm.L (deform)
      │         │         └── Forearm.L (deform, inward twist)
      │         │              └── Hand.L (deform)
      │         │                   ├── Thumb.01.L -> Thumb.02.L -> Thumb.03.L
      │         │                   ├── Index.01.L -> Index.02.L -> Index.03.L
      │         │                   ├── Middle.01.L -> Middle.02.L -> Middle.03.L
      │         │                   ├── Ring.01.L -> Ring.02.L -> Ring.03.L
      │         │                   └── Pinky.01.L -> Pinky.02.L -> Pinky.03.L
      │         └── Clavicle.R (deform) [mirror of .L]
      ├── Thigh.L (deform)
      │    └── Shin.L (deform, backward hinge)
      │         └── Foot.L (deform)
      │              └── Toe.L (deform)
      └── Thigh.R (deform) [mirror of .L]
```

### Specialized Bone Constraints & Rest Postures

1. **Ear Flaps (`EarFlap.L`, `EarFlap.R`)**:
   - Constrained with `SingleAxis_Pitch` (`LIMIT_ROTATION` in `LOCAL` space).
   - `Y` and `Z` axes are strictly locked to `0.0°`; bone pitches freely only along local `X`.
   - Rest pose baked with a **30° backwards** rotation into both the mesh and armature so neutral stance resembles swept-back aerodynamic robot ears.
2. **Forearms & Hands (Pronation / Neutral Posture)**:
   - Forearm bones (`Forearm.L`, `Forearm.R`) are twisted **~35° inward** along their bone length axis.
   - Hand bones (`Hand.L`, `Hand.R`) are twisted an additional **~40° inward** along the length axis.
   - In neutral stance, Rave's palms face inward toward the thighs, matching human anatomical rest position.
   - Fingers maintain a natural relaxed curvature rather than splayed flat paddles.
3. **IK Helpers (`use_deform = False`)**:
   - `IK_Hand.L`, `IK_Hand.R`, `Pole_Elbow.L`, `Pole_Elbow.R`, `IK_Foot.L`, `IK_Foot.R`, `Pole_Knee.L`, `Pole_Knee.R`.
   - Used for pose manipulation during keyframing.
   - Excluded from glTF export via `export_def_bones=True`.
   - During pure FK locomotion playback, IK constraints are muted (`influence = 0.0`).

---

## 2. Humanoid Biomechanics & Kinematic Rules

> [!CAUTION]
> **No Inverted or Unnatural Limb Movements**:
> Rave must always look like a believable bipedal robot mascot. Never allow reversed joints, broken limits, or comedic limb inversion.

1. **Opposing Limb Swing (Locomotion)**:
   - When `Thigh.L` swings forward, `UpperArm.L` swings backward and `UpperArm.R` swings forward.
   - Never swing arm and leg on the same side forward together (trotting/amphibian flaw).
2. **Elbow Hinges**:
   - Elbows only flex **forward** relative to torso orientation (bend around local `X`).
   - Elbows must never bend backward, outward like bird wings, or hyper-extend.
3. **Knee Hinges**:
   - Knees (`Shin.L`, `Shin.R`) bend strictly **backward** during flexion. Never bend knees forward.
4. **Isolated Action Hygiene**:
   - Emotes such as `Wave` or gestures must only animate the designated limb (left arm + hand).
   - The pelvis, spine, and lower extremities must remain grounded and motionless with zero leg jitter or slide.

---

## 3. Animation Catalog (24 fps)

All 17 actions baked into `assets/models/Rave_Rigged.glb`:

| Action Name | Frame Range | Duration | Dynamics & Usage |
| :--- | :--- | :--- | :--- |
| `Idle` | 1–61 | 2.50 s loop | Neutral stance, breathing cycle, subtle head gaze shift, soft ear-flap drift. |
| `Walk` | 1–25 | 1.00 s loop | Natural stride (2.5 m/s), opposing arm swing, forward elbow flexion, heel-toe roll. |
| `Run` | 1–17 | 0.67 s loop | High-speed forward sprint (4.6 m/s), forward bent elbows, lead knee drive. |
| `Jump_Start` | 1–7 | 0.25 s | Compression anticipation into explosive upward launch. |
| `Jump_Air` | 1–17 | 0.67 s loop | Airborne tuck pose with high front knee, fluttering ear flaps. |
| `Jump_Land` | 1–9 | 0.33 s | Ground impact squash absorption and recovery. |
| `Dash` | 1–13 | 0.50 s | Forward horizontal burst (8.5 m/s), arms pinned to hips, aerodynamic ears. |
| `Wave` | 1–49 | 2.00 s | Left arm raises and waves; lower body, pelvis, and right arm stay motionless. |
| `Victory` | 1–49 | 2.00 s | Anticipation crouch into joyful hop, dual-arm fist pump, perked ear flaps. |
| `Punch_1` | 1–11 | 0.42 s | Fast Left Jab with torso twist and pronated fist (upper-body masked). |
| `Punch_2` | 1–13 | 0.50 s | Hard Right Cross with counter-twist and left guard (upper-body masked). |
| `Punch_3` | 1–17 | 0.67 s | Heavy Upward Uppercut finisher (upper-body masked). |
| `Spin_Kick` | 1–19 | 0.75 s | Full-body 360° spinning roundhouse sweep with radial knockback. |
| `Ground_Slam_Dive` | 1–9 | 0.33 s loop | Aerodynamic downward dive with fists aimed at the floor. |
| `Ground_Slam_Impact` | 1–13 | 0.50 s | Deep superhero crouch smashing both fists into the floor with recovery. |
| `Guard` | 1–13 | 0.50 s loop | Crossed-forearm defensive guard projecting energy shield (upper-body masked). |
| `Frontflip` | 1–15 | 0.58 s | Tucked 360° forward somersault for acrobatic double jump (+5.8 m/s). |

---

## 4. Blender glTF 2.0 Export Pipeline

To prevent NLA track bleed where keyframes from one action contaminate another:

```python
import bpy

out_glb = "assets/models/Rave_Rigged.glb"

# Mute NLA tracks and reset pose
arm = bpy.data.objects.get("Rave_Rig")
if arm and arm.animation_data:
    for track in arm.animation_data.nla_tracks:
        track.mute = True

bpy.ops.export_scene.gltf(
    filepath=out_glb,
    export_format='GLB',
    use_selection=False,
    export_cameras=False,
    export_lights=False,
    export_skins=True,
    export_def_bones=True,
    export_animations=True,
    export_animation_mode='ACTIONS',
    export_anim_slide_to_zero=True,
    export_bake_animation=True,
)

bpy.ops.wm.save_mainfile()
```

---

## 5. Visual Inspection Protocol

When adding or revising animations in Blender via MCP Server:
1. Call `look` with `mode='angles'` from `front`, `side`, and `three-quarter` angles.
2. Confirm ground contact: feet must not penetrate below `Z = 0.0`.
3. Verify that non-active limbs remain static during isolated gestures.
