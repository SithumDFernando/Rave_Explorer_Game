# Rave Explorer — 3D Character & Prototype

An interactive 3D browser prototype featuring **Rave**, a chibi humanoid mecha mascot robot. Built with **Blender 5.0** (rigging, skinning, custom animations) and rendered in real-time in the browser with **Three.js**.

---

## 🚀 Quick Start

Because modern browsers enforce CORS restrictions on local ES modules and 3D assets (`.glb`), run the project using any local HTTP server:

### Option 1: Python (Default)
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

### Option 2: Node.js (npx)
```bash
npx serve .
```

### Option 3: VS Code / IDE
Right-click `index.html` and select **"Open with Live Server"**.

---

## 🎮 Controls

| Action | Input | Description |
| :--- | :--- | :--- |
| **Move** | <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or <kbd>Arrow Keys</kbd> | Camera-relative movement with smooth slerp orientation |
| **Run** | <kbd>Shift</kbd> (Hold) | Transitions character into a forward sprint |
| **Jump** | <kbd>Space</kbd> | Jump cycle (`Jump_Start` → `Jump_Air` → `Jump_Land`) |
| **Dash** | <kbd>Q</kbd> | Quick directional dash burst with cooldown |
| **Wave** | <kbd>E</kbd> or UI Button | Friendly wave gesture |
| **Camera** | <kbd>Left Mouse Drag</kbd> | Orbit around the character |
| **Zoom** | <kbd>Scroll Wheel</kbd> | Zoom in / out |

---

## 🎯 Gameplay Mechanics

- **Energy Core Collection**: 5 glowing, bobbing Energy Cores are placed throughout the circular workshop arena.
- **Victory Animation**: Collecting all 5 cores triggers a celebratory wave.
- **HUD**: Real-time display of the character's active animation state and core counter.
- **Reset Button**: Respawn all energy cores to play again.

---

## 📁 Repository Structure

```text
Rave_explorer/
├── index.html                  # HTML entry point, HUD markup, importmap
├── README.md                   # Human-facing project overview and quick start guide
├── AGENTS.md                   # AI agent rules, specs, and operation guidelines
├── .gitignore                  # Git ignore rules for Blender backups and OS cache
├── src/
│   ├── style.css               # Cyberpunk HUD styling, overlay, buttons
│   ├── scene.js                # Three.js scene, camera, renderer, OrbitControls, lighting
│   ├── audio.js                # Web Audio API synthesized chimes (pickup, deposit, combat, etc.)
│   ├── arena.js                # Floor, grid, pillars, beacon, platforms, ramps, cores, physics crates
│   ├── effects.js              # Particle burst system and shockwave rings
│   ├── player.js               # Rave model load, mixers, upper-body mask, state machine, physics, triggers
│   └── game.js                 # HUD, game state, input, main animate() loop (entry point)
├── assets/
│   ├── blender/
│   │   └── rave_v0.blend       # Master Blender 5.0 source file (mesh, 62-bone armature, actions)
│   ├── models/
│   │   └── Rave_Rigged.glb     # Optimized glTF 2.0 export with baked animations
│   ├── raw/
│   │   └── Rave_T_Pose.glb     # Raw T-pose model before rigging
│   └── references/             # Concept art, reference sheets, and design iterations
└── docs/
    ├── improvements.md         # Planned game feel & combat enhancement roadmap
    └── worksummary.md          # Comprehensive rig specs, bone hierarchy & export notes
```

---

## 🎬 Animation Reference

The exported character (`assets/models/Rave_Rigged.glb`) includes 8 baked animation actions:

| Action | Frames (24 fps) | Behavior |
| :--- | :--- | :--- |
| **`Idle`** | 1–61 (2.5 s) | Natural standing posture, subtle breathing bob, gentle head look, ear-flap motion |
| **`Walk`** | 1–25 (1.0 s) | Natural stride with opposing arm swings, knee flexion, torso bounce |
| **`Run`** | 1–17 (0.67 s) | High-speed forward sprint, bent elbows, double-bounce pelvis, swept-back ears |
| **`Jump_Start`** | 1–7 (0.25 s) | Crouch anticipation into explosive launch |
| **`Jump_Air`** | 1–17 (0.67 s) | Mid-air asymmetric tuck with fluttering ear flaps |
| **`Jump_Land`** | 1–9 (0.33 s) | Ground impact compression and smooth recovery to idle |
| **`Dash`** | 1–13 (0.50 s) | Streamlined forward burst pose with pinned-back arms |
| **`Wave`** | 1–49 (2.0 s) | Friendly left-arm greeting wave |

---

## 📚 Technical Documentation

- **For AI Agents & Contributors**: See [AGENTS.md](AGENTS.md) for rig coordinate rules, Blender MCP commands, and glTF export guidelines.
- **For Character Pipeline Details**: See [docs/worksummary.md](docs/worksummary.md) for technical specs on bone weights, constraints, and rigging landmarks.
