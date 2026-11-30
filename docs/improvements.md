# Rave Explorer — Future Improvements & Roadmap

This document outlines key enhancement paths for **Rave Explorer** across character expression, sound design, procedural animation, interactive mini-games, and combat encounters.

---

## Current Prototype Implementation Status

As of the latest milestone, the following foundational systems have been built into the runtime engine:
- **Locomotion & Acrobatics**: 17 baked animations, Double Jump (`Frontflip`), Tactical Dodge Roll (`Alt`/`X`), Ledge Vault & Mantle.
- **Mecha Combat**: Upper-body bone masking, 3-Hit Punch Combo (`F`/`Left-Click`), Spinning Sweep (`Shift+F`/`V`), Mid-Air Ground Slam (`C`/`F`), and Energy Shield (`B`/`Right-Click`).
- **Dynamic Props & Slingshot**: Light cube & heavy crate manipulation, 3D Angry Birds slingshot trajectory aiming with tension line, 40-point ballistic collision arc, and landing reticle.
- **Multi-World Architecture**: World switcher supporting **Arena Prototype**, **Sci-Fi Playground** (interior with sliding blast doors, diagnostics terminal, NPC companion), and **Scrapyard Oasis** (open-air valley with conveyor belts, campfire, interactive props).
- **Core Audio & VFX**: Synthesized Web Audio API chimes for pickups, deposits, combat strikes, and particle bursts.

---

## 1. Dynamic Visor Face & Digital Emotes (Character Personality)

Currently, Rave's blue digital eyes and smile are baked statically into the main diffuse texture (`Image_0`). Adding a dynamic visor face system elevates Rave from a static robot into an expressive, living mascot character.

### Technical Implementation:
1. **Dynamic Visor Overlay**:
   - Model or procedurally construct a lightweight curved quad shield offset slightly (`~1–2 mm`) in front of the helmet visor, parented to the `Head` bone (`bones['Head']`).
   - Alternatively, bind a dynamic 2D HTML Canvas texture to an emissive material with additive blending (`THREE.AdditiveBlending`).
2. **Digital Eye States & Sprite Frames**:
   - **Idle / Blink**: Curved calm eyes with periodic natural blinks and subtle gaze drift.
   - **Happy (`^ ^`)**: Triggered upon collecting an Energy Core, triggering `Wave`, petting the QuadShell NPC, or during `Victory`.
   - **Determined / Focused (`> <` or slanted angular mecha eyes)**: Triggered during `Run`, `Dash`, chained punch strikes, and slingshot pullback aiming.
   - **Surprised / Shocked (`O O` or spiral dizzy eyes)**: Triggered during mid-air float (`Jump_Air`), hard landings (`Jump_Land`), or taking heavy impacts.
   - **Scanning / Guard Matrix (`[ - - ]` with scanline sweep)**: Triggered when raising the hexagonal Energy Shield.
3. **State Machine Hookup**:
   - In `src/player.js`, bind visor texture/UV state switching directly to the character controller state transitions (`activeName`, `isPunching`, `isGuarding`, `isSlingshotAiming`).

---

## 2. Locomotion SFX & Synthesized Robotic Audio (Sound Design & Immersion)

While combat, pickup, and throw audio are functional, character locomotion and character vocalization remain silent. We can expand `src/audio.js` using the Web Audio API without requiring heavy external audio files.

### Technical Implementation:
1. **Dynamic Mechanical Footsteps**:
   - Synthesize rhythmic metallic foot taps/clinks matching the `Walk` cycle (1.0 s / 2 steps) and `Run` sprint (0.67 s / 2 steps).
   - Frequency and filter modulation based on ground surface (metallic clink on platforms/crates, soft thud on ground/terrain).
2. **Acrobatic Thruster Audio**:
   - White-noise bandpass filter sweeps creating jet booster whoosh effects during `Dash` and double jump `Frontflip`.
3. **Landing Impact Thud**:
   - Low-frequency sine pitch-drop shock thump when touching down from falls and high jumps.
4. **Cute Robotic Chirps & Vox**:
   - Procedural FM-synthesized chirps, beeps, and melodic whistles (Wall-E / R2-D2 inspired) triggered on `Wave`, pressing interactive buttons, or interacting with terminals and NPCs.

---

## 3. Procedural Secondary Motion & Leaning (Game Feel & Polish)

Leverage Three.js procedural bone manipulation on top of active animation cycles to give Rave natural weight, physics responsiveness, and organic character behavior.

### Technical Implementation:
1. **Dynamic Leaning & Banking**:
   - Procedurally roll and pitch Rave's `Root` and `Spine` bones into sharp steering turns during `Run` and `Dash` based on player angular velocity.
   - Apply gentle deceleration pitch tilt when releasing movement keys (leaning back on sudden stops).
2. **Head Look-At Tracking**:
   - Procedurally orient Rave's `Head` bone to gaze toward points of interest (nearest Energy Core, held props, interactive terminals, NPC QuadShell, or camera crosshair).
   - Clamp rotation to realistic anatomical limits (`±45°` yaw, `±25°` pitch) and smoothly blend in/out when targets enter or leave detection range.
3. **Ear-Flap Physics Inertia**:
   - Procedurally add subtle secondary spring/flutter to `EarFlap.L` and `EarFlap.R` pitch angles during high-velocity falls, sudden directional snaps, and jump takeoffs.

---

## 4. Destructible Target Alley & Slingshot Bowling Mini-Game (Interactive Gameplay)

Put Rave's Angry Birds slingshot throwing, dynamic crate manipulation, and melee strikes to work in a dedicated interactive playground activity.

### Technical Implementation:
1. **Target Alley / Destruction Zone**:
   - Place stackable pyramid targets, bowling pin props, and holographic bullseye targets in the **Arena Prototype** or **Scrapyard Oasis**.
2. **Physics Impact & Destruction**:
   - When struck by thrown cubes/crates, roundhouse kicks, or ground slam shockwaves, stacked targets topple and shatter into lightweight physics debris with spark bursts.
3. **Score & Feedback System**:
   - Floating "+100 PTS", "BULLSEYE!", and "STRIKE!" text popups in world space.
   - Dynamic combo multiplier and HUD high-score tracker.
   - Timed target challenge mode with core rewards upon reaching target thresholds.

---

## 5. Combat Training Drones & Hostile Bot Encounters (Combat Loop & AI)

Give Rave's 3-hit combo, roundhouse kick, ground slam, and defensive guard active challenges to confront.

### Technical Implementation:
1. **Patrol & Aggro AI**:
   - Small hovering rogue drones or walking scout bots patrolling designated zones in the **Sci-Fi Playground** corridor or **Arena Prototype**.
   - Simple state machine: `Patrol` → `Detect / Alert` → `Pursuit` → `Attack Windup` → `Strike`.
2. **Hit Reactions & Recoil**:
   - Mesh flash (red emissive highlight) when hit by punches, kicks, or thrown props.
   - Directional knockback impulse pushing drones backward.
3. **Guard & Shield Parrying**:
   - Raising the Energy Shield (`Right-Click` / `B`) right as an incoming projectile or melee hit lands triggers a parry shockwave, temporarily staggering the attacker.
4. **Defeat Explosion & Rewards**:
   - Explodes into harmless sparks and metal scrap when health depletes, dropping Energy Cores or collectible repair gears.
