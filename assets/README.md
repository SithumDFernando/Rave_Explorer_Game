# Assets Directory (`assets/`)

All 3D character source files, runtime models, modular environment kits, and visual reference art for **Rave Explorer** live here.

## Tracked vs. Gitignored Policy

| Folder | Git Status | Size | Purpose |
| :--- | :--- | :--- | :--- |
| `assets/models/` | Tracked | ~40.6 MB | Runtime `.glb` character exports loaded by `src/player/model.js` |
| `assets/kits/` | Tracked | ~68.0 MB | Curated web-safe `snake_case` environment, prop & robot kits (`172` files) |
| `assets/blender/` | Tracked (except `checkpoints/`) | ~71.6 MB tracked | Master `rave_v0.blend`, `archive/` backups, and `scripts/` Blender utilities |
| `assets/raw/` | Tracked | ~14.8 MB | Original unrigged Meshy AI T-pose mesh (`Rave_T_Pose.glb`) |
| `assets/references/` | Tracked | ~87.1 MB | Character reference sheets (`rave/`) and facility concepts (`concept_art/v01/`) |
| `assets/blender/checkpoints/` | **Gitignored** | ~270+ MB | Local `rave-rebuilt/` Blender milestones, renders, logs, scripts & test exports |
| `assets/external/` | **Gitignored** | ~952 MB | Raw downloaded CC0/Standard source packs and Blender add-ons |

---

## 1. Runtime Character Models (`assets/models/`)

`src/player/model.js` selects the character GLB by route/query parameter (always bump `?v=N` in `src/player/model.js` after exporting an updated `.glb`):

| File | Size | Triangles / Clips | Route / Selection |
| :--- | :--- | :--- | :--- |
| `Rave_Rebuilt_V1.glb` | 4.64 MB | 27,634 tris / 68 clips | **Default main-game character** |
| `Rave_Rigged.glb` | 17.05 MB | 130,076 tris / 17 clips | `?model=original` (original shape/motion reference) |
| `Rave_Rebuilt.glb` | 4.95 MB | 20,910 tris / 68 clips | `/rebuilt/` route (`?model=rebuilt`) |
| `Rave_Rebuilt_TextureTest.glb` | 4.72 MB | 20,990 tris / 68 clips | `/texture-test/` route (`?textureTest`) |
| `Rave_Rebuilt_ShapeTest.glb` | 4.64 MB | 27,634 tris / 68 clips | `/shape-test/` route (`?shapeTest`) |
| `Rave_LowPoly.glb` | 4.58 MB | 22,347 tris / 17 clips | `/low-poly/` route (`?model=low-poly`) |

---

## 2. Blender Sources & Utilities (`assets/blender/`)

- **`assets/blender/rave_v0.blend`**: Master Blender 5.0 file for the original 62-bone `Rave_Rig` character.
- **`assets/blender/archive/`**: Legacy checkpoints (`rave_v0_backup_pre_moveset.blend`, `rave_v0_moveset_punch.blend`). Note: `.blend1` autosaves are ignored by `.gitignore`.
- **`assets/blender/scripts/`**: Standalone Blender Python (`bpy`) scripts intended to run from repository root (e.g., `fix_wave.py`).
- **`assets/blender/checkpoints/rave-rebuilt/`**: Local gitignored rebuild workspace documented in `assets/blender/checkpoints/rave-rebuilt/README.md` (`milestones/`, `scripts/`, `exports/`, `renders/`, `logs/`).

---

## 3. Curated Environment & Prop Kits (`assets/kits/`)

Curated subsets extracted from `assets/external/` and referenced via `ASSET_KITS` in `src/worlds/assetPaths.js`:

- `scifi_architecture/`, `industrial/`, `scifi_props/`, `robots/`, `nature_ruins/`, `clutter/`
- `textures/` (shared PNG maps referenced via `../textures/`) and `licenses/`
- See [PROVENANCE.md](kits/PROVENANCE.md) for pack attributions and licenses.
- **Static dependency note**: As documented in `docs/narrative/production/world_architecture_v01/03_existing_asset_reuse_audit.md`, 40 Kenney `.glb` files (`25` in `scifi_architecture/`, `15` in `industrial/`) declare an external `Textures/colormap.png` URI that is not present in those folders; verify visuals or supply a matched palette texture before reusing those pieces in storyline scenes.

---

## 4. Visual References (`assets/references/`)

- **`assets/references/rave/`**: `19` character concept sheets, T-pose turnaround images, and playtest renders (`Rave_LowPoly_Wave.jpg`, `Rave_Rebuilt_Playtest.jpg`).
- **`assets/references/concept_art/v01/`**: Exploratory facility environment concept drafts (`master_style/` and `S01_activation_chamber/` through `S08_exterior/`) indexed in [MANIFEST.md](references/concept_art/v01/MANIFEST.md). Dimensions and collision geometry must still come from measured Blender/game greyboxes rather than concept art.
