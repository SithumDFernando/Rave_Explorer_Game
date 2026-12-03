# Rave Explorer — Physics, World Building & Asset Discipline

This document details standards for spatial collision geometry, dynamic physics simulation, modular asset reuse, and asset gap escalation.

---

## 1. Mandatory Object Colliders & Physics Simulation

> [!IMPORTANT]
> **Universal Collision Mandate**:
> Every static obstacle, wall, platform, ramp, piece of machinery, and dynamic prop MUST have physical colliders registered in the central collider system (`src/worlds/worldState.js`).
> Never introduce visual-only "ghost" geometry that the player or dynamic props can clip through, unless explicitly designated as a non-collidable cosmetic background or pass-through volume (e.g., fog, hologram).

### A. Collision Registration in `worldState.js`

1. **Static World Colliders**:
   - Register static bounding boxes in `worldColliders`:
     ```javascript
     import { worldColliders } from './worldState.js';

     const box = new THREE.Box3().setFromObject(mesh);
     worldColliders.push(box);
     ```
   - For complex models, approximate with tight compound boxes rather than expensive per-triangle mesh colliders.
2. **Floor & Ramp Raycast Surfaces**:
   - Register walkable terrain, ramps, and elevated platforms in `walkableSurfaces` array to allow player vertical grounding and slope climbing.
3. **Trigger Volumes (Non-Physical)**:
   - For portal thresholds, score triggers, and pickup radii, register bounding spheres or boxes with a tag flag (`isTrigger: true`). Triggers report overlap without impeding player movement.

### B. Dynamic Physics Props (`physicsProps` / `physicsCrates`)

Dynamic objects (crates, throwable items, balls, debris) must simulate realistic Newtonian mechanics:
1. **Gravity**: Default acceleration `g = -24.0 m/s²` (tuned for responsive arcade feel).
2. **Ground & Wall Collision**: Resolve penetration along collision normal and reflect velocity with restitution (bounciness):
   - Heavy metal crate: restitution `0.15`, dynamic friction `0.90`.
   - Bouncy ball: restitution `0.75`, dynamic friction `0.95`.
3. **Damping**: Apply angular and linear velocity damping every tick to prevent endless micro-sliding:
   ```javascript
   prop.velocity.x *= 0.94;
   prop.velocity.z *= 0.94;
   ```
4. **Player-Prop Collision**: The player must be able to push dynamic props, stand on them, or pick them up (`G` key).

---

## 2. Reusable Assets & Modular Kit Discipline

Avoid duplicating 3D models, creating one-off untextured primitives, or scattering custom geometries across worlds.

### A. Modular CC0 Kits First
Before modeling custom objects from scratch, prioritize assets from the repository's curated, git-tracked kits in `assets/kits/` (imported via `ASSET_KITS` in `src/worlds/assetPaths.js`, sourced from `assets/external/`):
- **Sci-Fi Architecture (`assets/kits/scifi_architecture/`)**: Rooms, corridors, blast doors, laser gates, ramps, stairs, platforms.
- **Nature & Ruins (`assets/kits/nature_ruins/`)**: Bridges, stone/grass/beach platforms, obelisks, columns, cliffs, rocks, trees, camp props.
- **Industrial (`assets/kits/industrial/`)**: Conveyors, pistons, robot arms, cranes, levers, floor buttons, safety barriers.
- **Sci-Fi Props, Robots & Clutter (`assets/kits/scifi_props/`, `robots/`, `clutter/`)**: Terminals, crates, barrels, lockers, drones, and throwable props.

### B. Asset Instancing & Shared Resources
- Never load the same `.glb` model multiple times with `GLTFLoader`. Load once into an asset cache and clone hierarchy:
  ```javascript
  const instance = modelCache['crate.glb'].clone(true);
  ```
- Share materials across repeated objects (e.g., common cyberpunk metallic PBR material, warning stripes, glowing emissive accents) to save GPU state switches.

---

## 3. Asset, Animation & Tooling Gap Escalation Protocol

> [!NOTE]
> **Proactive Communication Directive**:
> AI agents must never silently compromise game quality, deliver broken animations, or hack bad temporary placeholders when an asset or tool capability is missing.

If a task requires:
1. **Missing 3D Models / Textures**: A prop, enemy, environmental centerpiece, or texture that is not available in `assets/kits/`, `assets/external/`, or `assets/models/`.
2. **Missing Animation Actions**: An acrobatic or combat move that cannot be constructed properly with existing bones or keyframing.
3. **Blender Extensions or Python Capabilities**: An advanced Blender feature (e.g., geometry nodes, rigid body cache bake, specific add-on) requiring human approval or installation.

**The agent must:**
- Clearly inform the user in the response chat.
- Specify the exact asset or animation needed (poly budget, format, expected actions/bones, or Blender add-on name).
- Propose the best path forward (e.g., source from Kenney CC0, rig in Blender, or proceed with a clean, well-documented prototype placeholder while awaiting the asset).
