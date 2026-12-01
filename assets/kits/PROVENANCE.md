# Curated Asset Kits & Provenance (`assets/kits/`)

All runtime environment, prop, and robot models used across **Rave Explorer** (Hub, existing 3 worlds, and Wave 1–2 mini-games) are curated here in clean, web-safe `snake_case` filenames with resolved `.bin` and shared `textures/` dependencies.

> Original downloaded source packs remain preserved and gitignored under `assets/external/`.

## Folder Structure

| Folder | Contents | Primary Use |
| :--- | :--- | :--- |
| `scifi_architecture/` | Modular rooms, corridors, blast doors, laser gates, ramps, stairs, platforms | Hub, Sci-Fi Playground, The Vault, Overdrive, Skybound |
| `industrial/` | Conveyors, pistons, robot arms, crane, levers, floor buttons, barriers, bollards | Outpost, Overdrive, The Vault, Rampage |
| `scifi_props/` | Terminals, crates, barrels, lockers, shelves, chests, keycards, lights, access points | Hub, Sci-Fi Playground, Outpost, Catapult, The Vault, Deadeye, Rampage |
| `robots/` | `enemy_quadshell.gltf`, `enemy_eyedrone.gltf` | Hub decoration, Sci-Fi Playground, Overdrive, Deadeye |
| `nature_ruins/` | Bridges, stone/grass/beach platforms, obelisks, columns, cliffs, rocks, trees, camp props | Outpost, Skybound |
| `clutter/` | Carryable/throwable objects, depot barrels/crates, furniture, store/factory items | Outpost, Catapult, Rampage |
| `textures/` | Shared PNG textures referenced via `../textures/<name>.png` by `.gltf` files | Shared across `scifi_architecture/`, `scifi_props/`, `robots/` |
| `licenses/` | License notices copied from each source asset pack | Attribution & compliance |

## Source Packs & Licenses

1. **Kenney Modular Space Kit (1.0)** — CC0 1.0 Universal (`licenses/kenney_modular_space_CC0.txt`)
   - Source: `kenney.nl`
   - Used in `scifi_architecture/` and `industrial/`.
   - The [Kenney Conveyor Kit](https://kenney.nl/assets/conveyor-kit) is also CC0 1.0 and supplies the conveyors and robot arms in `industrial/`.
2. **Kenney Nature Kit (2.1)** — CC0 1.0 Universal (`licenses/kenney_nature_kit_CC0.txt`)
   - Source: `kenney.nl`
   - Used in `nature_ruins/`.
3. **Quaternius Sci-Fi Essentials Kit (Standard Free)** — (`licenses/quaternius_scifi_essentials_standard.txt`)
   - Source: `quaternius.com`
   - Used in `scifi_props/` and `robots/`.
4. **Quaternius Modular SciFi MegaKit (Standard Free)** — (`licenses/quaternius_megakit_standard.txt`)
   - Source: `quaternius.com`
   - Used in `scifi_architecture/` and `scifi_props/`. All `.gltf` image URIs were normalized to `../textures/` so `.bin` buffers and textures load without `setResourcePath` conflicts.
5. **Simulator Kits Sampler (24 Free CC0)** — CC0 (`licenses/simulator_kits_sampler_CC0.txt`)
   - Used in `clutter/` and `industrial/`. See the [publisher's sampler](https://vuena.itch.io/simulator-kits-sampler-free) and the [included license](licenses/simulator_kits_sampler_CC0.txt).

## Optimization Note (`outpostWorld.js`)
- Previously `outpostWorld.js` loaded four ~90–96 MB unoptimized meshes from `assets/external/SciFi_Props_FreePack/` (`terminal de control.glb`, `cofre.glb`, `lampara.glb`, `barril.glb`). Those have been refactored to lightweight Quaternius equivalents in `assets/kits/scifi_props/` (`prop_computer.gltf`, `prop_chest.gltf`, `prop_light_floor.gltf`, `prop_barrel_closed.gltf`), cutting ~380 MB of network payload while keeping `assets/external/` untouched.
