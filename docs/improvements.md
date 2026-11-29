# Rave Explorer — Future Improvements & Roadmap

This document outlines key enhancement paths for **Rave Explorer** across character expression, gameplay environment, procedural controls, and audiovisual feedback.

---

## Option 1: Swappable Facial Expressions & Visor Emotes (Character Expression)

Currently, Rave's blue digital eyes and smile are baked statically into the main diffuse texture (`Image_0`). Adding dynamic facial expressions will give the mascot distinct personality and situational feedback.

### Implementation Plan:
1. **Curved Visor Overlay Mesh**:
   - Model a light curved quad/visor shield slightly offset (`~1-2 mm`) in front of the dark visor face.
   - Parent to the `Head` deform bone in `assets/blender/rave_v0.blend` and weight 100% to `Head`.
2. **Digital Sprite Sheet / Dynamic Canvas Material**:
   - Create an emissive material with an unlit shader or glowing additive blending.
   - Design classic mecha/chibi eye states:
     - **Neutral / Blink**: Normal curved slit eyes with subtle periodic blinking.
     - **Happy (`^ ^`)**: Triggered upon collecting an Energy Core or when waving.
     - **Focused / Determined (`> <` or slanted)**: Triggered during sprint (`Run`), jump takeoff (`Jump_Start`), or `Dash`.
     - **Surprised / Shocked (`O O`)**: Triggered during mid-air float (`Jump_Air`) or hard landings (`Jump_Land`).
3. **State Machine Hookup**:
   - In `main.js`, bind sprite frame/UV offset switching directly to the character controller state transitions.

---

## Option 2: Arena & Platforming Gameplay (World & Mechanics)

Upgrade the test environment from a flat circular floor into an interactive platforming playground that fully exercises Rave's jump and dash capabilities.

### Implementation Plan:
1. **Verticality & Elevated Platforms**:
   - Add elevated sci-fi platforms, floating metal pads, ramps, and obstacles within the arena.
   - Implement simple bounding-box (AABB) or raycast platform collision in `main.js` so Rave can jump onto surfaces at varying heights.
2. **Core Collection VFX & Central Deposit**:
   - Add glowing particle bursts and sound chimes when collecting an Energy Core.
   - Add an arena central beacon / receptacle where collected cores must be deposited to complete the objective.
3. **Celebratory Victory Sequence**:
   - Author a dedicated victory animation in Blender (e.g., dual-arm fist pump, victory jump, or joyful spin) to replace the generic `Wave` trigger upon core completion.

---

## Option 3: Advanced Movement, Acrobatics & Combat Abilities (Feel, Juice & Mechanics)

Expand Rave's locomotion and action capabilities into a rich mecha platformer/brawler move set. By leveraging Three.js procedural bone manipulation, upper-body animation masking, and focused action cycles baked in Blender, Rave can seamlessly perform acrobatic maneuvers, combat strikes, and dynamic object manipulation without locking locomotion.

### Phase 3A: Core Procedural Polish & Upper-Body Decoupling (Foundation)
1. **Dynamic Leaning & Banking**:
   - Procedurally roll and pitch Rave's `Root` and `Spine` bones into sharp steering turns during `Run` and `Dash`, giving natural weight, inertia, and momentum.
2. **Dynamic Head Tracking (Look-At)**:
   - Compute look-at vectors toward points of interest (nearest Energy Core, held objects, interactive beacons, or camera target).
   - Procedurally offset `Head` Euler angles with clamped limits when in `Idle` or approaching targets.
3. **Upper-Body Animation Masking / Layering**:
   - Decouple the upper body (`Spine`, `Chest`, `Clavicle`, arms, and hands) from the lower body (`Pelvis`, legs, feet) using Three.js animation masking/additive layers.
   - Enables executing upper-body emotes, punches, and carries *while* walking, sprinting, or jumping rather than forcing an abrupt full stop.

---

### Phase 3B: Advanced Mobility & Acrobatics
1. **Crouch & Crouch-Walk**:
   - **Input**: Hold `C` / `Ctrl`.
   - **Behavior**: Lowers `Pelvis` with deep knee and hip flexion. Dynamically adjusts player collision box height (`PLAYER_HEIGHT` reduced from `1.33` to `0.85`), allowing Rave to slide under low obstacles and access concealed passages.
2. **Tactical Dodge Roll**:
   - **Input**: Press `C` while moving / `Alt`.
   - **Behavior**: Forward tuck-and-roll somersault (`360°` `Root` pitch rotation over 0.45 s) providing a burst of speed and temporary invulnerability frames with dust particle bursts.
3. **Frontflip (Double Jump)**:
   - **Input**: Press `Space` while airborne (`!isGrounded`).
   - **Behavior**: Upward aerodynamic propulsion boost (`+5.8 m/s`) paired with a high tucked forward somersault (`Frontflip` action) accompanied by cyan jet thruster particle rings.
4. **Ledge Vault & Mantle** *(Bonus)*:
   - **Input**: `Space` while moving toward a chest-high platform or crate edge.
   - **Behavior**: Raycast/collider detection triggers a smooth mantle animation, lifting Rave onto the ledge.

---

### Phase 3C: Mecha Combat & Fighting Actions
1. **3-Hit Punch Combo**:
   - **Input**: `F` or `Left-Click` (chained inputs).
   - **Behavior**:
     - **Strike 1**: Fast Left Jab.
     - **Strike 2**: Hard Right Cross.
     - **Strike 3**: Heavy Upward Shoryuken / Uppercut finisher.
     - Supported by Upper-Body Masking so jabs can be thrown while advancing or retreating.
2. **Spinning Sweep / Roundhouse Kick**:
   - **Input**: `Shift + F` or `V`.
   - **Behavior**: 360° spinning leg sweep with high knockback that can stagger targets or shove physics crates.
3. **Ground Slam (Aerial Dive)**:
   - **Input**: `C` or `F` while mid-air.
   - **Behavior**: Fast downward dive rocket attack, smashing both fists into the floor with camera shake and a radial shockwave particle ring on impact.
4. **Energy Shield / Guard Stance** *(Bonus)*:
   - **Input**: Hold `Right-Click` or `B`.
   - **Behavior**: Raises forearms in a crossed defensive guard with a translucent glowing cyan hexagonal energy barrier.

---

### Phase 3D: Dynamic Object Manipulation & Throwing
1. **Bone Socket Attachment**:
   - Define dedicated socket attachment points: single-hand socket at `Hand.R` and dual-hand hold socket centered at `Chest` level.
2. **One-Handed Carry & Side-Arm Toss**:
   - **Input**: `G` near light collectibles / mini-cubes.
   - **Behavior**: Attaches object to `Hand.R`. Rave maintains full walk and jump speed. Pressing `G` or `Left-Click` hurls the object along the camera aim vector.
3. **Two-Handed Heavy Carry & Overhead Heave**:
   - **Input**: `G` near large crates or heavy power modules.
   - **Behavior**: Procedural dual-arm grip around the prop with slight movement speed penalty. Pressing `G` triggers an explosive two-handed overhead heave forward with gravity arc trajectory calculation.
4. **Trajectory Arc & Aiming**:
   - Combine camera pitch with Rave's movement velocity to allow lobbing objects onto elevated platforms or directly into the Central Deposit Beacon.

---

## Option 4: Audio & Synthesized Sound Effects (SFX)

Add audio feedback using the Web Audio API or lightweight audio clips to match character actions and interactions.

### Implementation Plan:
1. **Locomotion Audio**:
   - Footstep thuds with distinct timing and pitch for `Walk` vs. `Run`.
   - Jump whoosh on takeoff (`Jump_Start`) and impact thud on landing (`Jump_Land`).
2. **Action & Interaction SFX**:
   - Booster jet burst / futuristic sci-fi whoosh for `Dash`.
   - High-energy chimes / pickup tones when gathering Energy Cores.
   - Cute robotic chirp or electronic wave sound when triggering the `Wave` emote.
