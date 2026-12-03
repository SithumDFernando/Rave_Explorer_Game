# Rave Explorer — 3D Character & Multi-World Prototype

An interactive 3D browser game prototype featuring **Rave**, a chibi humanoid mecha mascot robot built for the **Robogames 2027** project. Created with **Blender 5.0** (62-bone armature, custom rigging, 17 baked animations) and rendered in real time in the browser with **Three.js**.

---

## 🚀 Quick Start

Because modern browsers enforce CORS restrictions on local ES modules and 3D assets (`.glb`), run the project using a local HTTP server:

### Option 1: Python (Default)
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

Open `http://localhost:8080/low-poly/` to spawn in the Practice Arena using the low-poly Rave model. Use the regular Explorer controls and the world menu to test it in other areas.

Open `http://localhost:8080/rebuilt/` to test the separately rebuilt articulated Rave in the same arena.

Open `http://localhost:8080/texture-test/` to compare the full-body weathered armor with the clean rebuild. In the Visor tester, choose **View face** for a close-up or play a gesture to inspect the finish in motion.

Open `http://localhost:8080/shape-test/` for the sculpted torso, rear pelvis, legs, boots and helmet with the new weathered finish. The shape preview compensates for the larger soles during grounded movement under standard world lighting.

### Option 2: Node.js (npx)
```bash
npx serve .
```

### Option 3: VS Code / IDE
Right-click `index.html` and select **"Open with Live Server"**.

---

## 🎮 Controls

On a touch screen, move with the joystick, drag the scene to look around, and pinch to zoom. Tap **Use** when a portal or console prompt appears. Each mini-game shows its own action buttons and has **Pause**, **Retry**, and **Return to Hub**. Open **Controls** to see the current game's touch instructions.

### Movement & Acrobatics
| Action | Input | Description |
| :--- | :--- | :--- |
| **Move** | <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> / <kbd>Arrow Keys</kbd> | Camera-relative locomotion with smooth quaternion rotation |
| **Run** | <kbd>Shift</kbd> (Hold) | Transitions character into a high-speed sprint (`4.6 m/s`) |
| **Jump** | <kbd>Space</kbd> (Grounded) | Takeoff anticipation into airborne tuck and landing squash |
| **Double Jump** | <kbd>Space</kbd> (Airborne) | Tucked 360° `Frontflip` with cyan thruster ring boost (`+5.8 m/s`) |
| **Ledge Mantle** | <kbd>Space</kbd> (Moving at ledge) | Smoothly vault up onto chest-high platforms or crates |
| **Dash** | <kbd>Q</kbd> | Forward directional burst (`8.5 m/s`) with aerodynamic pose |
| **Dodge Roll** | <kbd>Alt</kbd> or <kbd>X</kbd> | Forward 360° somersault roll (`7.2 m/s`) with dust burst |
| **Emote Wave** | <kbd>E</kbd> or UI Button | Isolated upper-body friendly wave |

### Mecha Combat
| Action | Input | Description |
| :--- | :--- | :--- |
| **3-Hit Punch Combo** | <kbd>F</kbd> or <kbd>Left-Click</kbd> | Chained strikes (Jab → Cross → Shoryuken Uppercut) layered over locomotion via bone masking |
| **Spin Kick** | <kbd>Shift + F</kbd> or <kbd>V</kbd> | 360° roundhouse leg sweep with radial shockwave and crate knockback |
| **Ground Slam** | <kbd>C</kbd> or <kbd>F</kbd> (Airborne) | Downward dive smashing fists into the floor with camera shake and radial ring |
| **Energy Shield** | Hold <kbd>Right-Click</kbd> or <kbd>B</kbd> | Crossed-forearm guard projecting a translucent cyan hexagonal barrier |

### Object Manipulation & Slingshot Throwing
| Action | Input | Description |
| :--- | :--- | :--- |
| **Pick Up / Drop** | <kbd>G</kbd> (near prop) | Grab light mini-cubes (`Hand.R`) or heavy physics crates (`Chest`) |
| **Slingshot Aim** | Hold & Drag <kbd>Right-Click</kbd> | POV-locked 3D Angry Birds pullback tension band with 40-point ballistic collision arc |
| **Adjust Launch Angle** | <kbd>Scroll Wheel</kbd> (while aiming) | Fine-tune trajectory pitch from 6° flat lob to 64° high mortar arc |
| **Throw** | Release <kbd>Right-Click</kbd> or <kbd>G</kbd> | Hurls the prop along the aim vector with floor/platform bounce physics |

### Camera & Interactions
| Action | Input | Description |
| :--- | :--- | :--- |
| **Interact** | <kbd>T</kbd> | Toggle sliding blast doors, inspect computer terminals, toggle campfire, surge buttons, greet NPCs |
| **Camera Orbit** | <kbd>Left Mouse Drag</kbd> | Orbit smoothly around Rave (free camera look) |
| **Zoom** | <kbd>Scroll Wheel</kbd> | Smooth camera zoom in / out |

---

## 🌐 Multi-World Playground

Switch dynamically between worlds using the HUD **World Selector** dropdown (or URL query `?world=arena|scifi|outpost`):

1. **Arena Prototype (`arena`)**:
   - Circular platforming training ground with perimeter pillars, floating metal pads, sloped ramps, physics crates, and 5 Energy Cores.
   - Returning all 5 cores to the **Central Deposit Beacon** triggers celebratory confetti bursts, fanfare, and the `Victory` sequence.
2. **Sci-Fi Playground (`scifi`)**:
   - Modular interior facility built with Kenney Space Kit & Quaternius props.
   - Interactive sliding blast doors (<kbd>T</kbd>), functional computer diagnostics terminal (<kbd>T</kbd> for facility modal), friendly QuadShell robot companion, and an automated waypoint-patrolling scanner drone.
3. **Scrapyard Oasis (`outpost`)**:
   - Open-air valley mashup combining nature, industrial machinery, and simulation props.
   - Animated industrial conveyor belts carrying packages, toggleable crackling campfire (<kbd>T</kbd>), floor power surge button (<kbd>T</kbd>), cash register chimes, and elevated stone bridges.

---

## 📁 Repository Structure

```text
Rave_explorer/
├── index.html                  # HTML entry point, HUD markup, importmap
├── README.md                   # Project overview, controls, and architecture
├── AGENTS.md                   # AI agent rules, biomechanics specs, and operation guidelines
├── .gitignore                  # Git ignore rules (*.blend1, node_modules/, etc.)
├── src/
│   ├── game.js, game/          # Boot, loop, input, interaction and camera
│   ├── player.js, player/      # Player API, rig, actions, animation and throwing
│   ├── physics/                # Collision and dynamic props
│   ├── scene.js                # Renderer, lighting and viewport
│   ├── audio.js, effects.js    # Synthesized audio and visual feedback
│   ├── ui.js, ui/              # HUD and dialog components
│   ├── style.css, styles/      # Ordered interface styles
│   ├── worlds/                 # Hub and sandbox worlds, asset paths and registries
│   └── minigames/              # Lifecycle, progress and individual game folders
├── tests/
│   ├── module-integrity.test.mjs  # Static ESM graph, export, CSS, asset & doc checks (`node --test`)
│   └── e2e-browser.py             # Headless Chrome E2E verification across worlds & mini-games
├── assets/
│   ├── blender/
│   │   └── rave_v0.blend       # Master Blender 5.0 source file (mesh, 62-bone armature, actions)
│   ├── models/
│   │   └── Rave_Rigged.glb     # Primary glTF 2.0 export with 17 baked animations
│   ├── raw/
│   │   └── Rave_T_Pose.glb     # Raw T-pose model before rigging
│   ├── external/               # CC0 1.0 modular asset kits (Kenney Space/Nature/Conveyor, Quaternius)
│   └── references/
│       └── rave/               # Rave concept art, reference sheets, and design iterations
└── docs/
    ├── improvements.md         # Planned game feel, audio & combat enhancement roadmap
    └── worksummary.md          # Comprehensive rig specs, bone hierarchy & export history
```

---

## 🎬 Animation Reference

The exported character (`assets/models/Rave_Rigged.glb`) includes 17 baked animation actions (24 fps):

| Action | Frames | Duration | Behavior |
| :--- | :--- | :--- | :--- |
| **`Idle`** | 1–61 | 2.50 s | Neutral standing posture, subtle breathing bob, gentle head look, ear-flap motion |
| **`Walk`** | 1–25 | 1.00 s | Natural stride with opposing arm swings, forward elbow flexion, knee lift, heel-toe roll |
| **`Run`** | 1–17 | 0.67 s | High-speed forward sprint, bent elbows, double-bounce pelvis, swept-back ears |
| **`Jump_Start`** | 1–7 | 0.25 s | Crouch anticipation into explosive launch |
| **`Jump_Air`** | 1–17 | 0.67 s | Mid-air asymmetric tuck with fluttering ear flaps |
| **`Jump_Land`** | 1–9 | 0.33 s | Ground impact compression and smooth recovery to idle |
| **`Dash`** | 1–13 | 0.50 s | Streamlined forward burst pose with pinned-back arms |
| **`Wave`** | 1–49 | 2.00 s | Friendly left-arm greeting wave |
| **`Victory`** | 1–49 | 2.00 s | Joyful hop with dual-arm fist pump and celebratory ear perk |
| **`Punch_1`** | 1–11 | 0.42 s | Fast Left Jab with torso twist and pronated fist (upper-body masked) |
| **`Punch_2`** | 1–13 | 0.50 s | Hard Right Cross with counter-twist and left guard (upper-body masked) |
| **`Punch_3`** | 1–17 | 0.67 s | Heavy Upward Shoryuken / Uppercut finisher (upper-body masked) |
| **`Spin_Kick`** | 1–19 | 0.75 s | Full-body 360° spinning roundhouse leg sweep with radial knockback |
| **`Ground_Slam_Dive`** | 1–9 | 0.33 s | Downward aerodynamic dive with fists aimed at the floor |
| **`Ground_Slam_Impact`**| 1–13 | 0.50 s | Deep superhero floor smash with radial shockwave ring |
| **`Guard`** | 1–13 | 0.50 s | Crossed-forearm defensive guard projecting a hexagonal cyan shield |
| **`Frontflip`** | 1–15 | 0.58 s | Tucked 360° forward somersault double jump with cyan thruster ring |

---

## 📚 Technical Documentation

- **For AI Agents & Contributors**: See [AGENTS.md](AGENTS.md) for strict biomechanical rules (opposing limb swing, unidirectional elbow/knee flexion), Blender MCP instructions, and glTF export guidelines.
- **For Character Pipeline Details**: See [docs/worksummary.md](docs/worksummary.md) for technical specs on bone weights, constraints, and rigging landmarks.
- **For Roadmap & Planned Features**: See [docs/improvements.md](docs/improvements.md) for dynamic visor emotes, procedural banking, locomotion audio, and combat encounters.
