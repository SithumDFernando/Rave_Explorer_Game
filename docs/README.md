# Documentation Directory (`docs/`)

This directory holds technical specifications, narrative and facility production plans, Rave character rebuild logs, existing mini-game design docs, and project tracking notes.

## Folder Map

| Path | Role | Status |
| :--- | :--- | :--- |
| [docs/spec/](spec/runtime-architecture.md) | Core technical specs & runtime architecture | **Active (authoritative)** |
| [docs/narrative/](narrative/README.md) | Storyline campaign, sector briefs (`S01`–`S08`), art direction & `world_architecture_v01/` | **Active direction** |
| [docs/Rave Rebuild/](Rave%20Rebuild/README.md) | Rebuilt character armor transformation, visor expressions & 53-gesture catalog | **Active character log** |
| [docs/rave-explorer-design/](rave-explorer-design/README.md) | Central Hub & 14 mini-game specs, implementation plan & tasklist | **Implemented baseline** |
| [docs/worksummary.md](worksummary.md) | Detailed technical changelog, rig summary & repo snapshot | **Living log** |
| [docs/fixes.md](fixes.md) | Active visual defects, mesh gaps, combat/throw tech debt & draft gesture polish | **Open backlog** |
| [docs/improvements.md](improvements.md) | Remaining gameplay feel, procedural secondary motion & encounter ideas | **Roadmap** |
| [docs/archive/](archive/main-menu-transition.md) | Completed historical planning documents retained for context | **Archived** |

---

## 1. Technical Specifications (`docs/spec/`)

Mandatory engineering constraints referenced by `AGENTS.md` across all modeling, world-building, and Three.js work:

- [Rigging & Animation Spec](spec/rigging-and-animation.md) — 62-bone armature hierarchy, biomechanical constraints, neutral posture rules, and Blender glTF export settings.
- [3D Rendering & Performance Guidelines](spec/rendering-and-performance.md) — Anti-Z-fighting, shadow biases, transparency/alpha sorting, DPR capping, responsiveness, and GPU disposal.
- [Physics, World Building & Asset Discipline](spec/physics-and-world-building.md) — Collider registration in `src/worlds/worldState.js`, dynamic prop physics, kit reuse, and asset gap escalation.
- [Runtime Architecture & Lifecycle Spec](spec/runtime-architecture.md) — `src/` and `tests/` module map, world/mini-game lifecycle contract, preview routes, and test commands.

---

## 2. Storyline & Facility Production (`docs/narrative/`)

Design and production blueprints guiding the transition from standalone mini-games into the connected facility adventure (`S01` Activation Chamber → `S08` Exterior):

- Start at [docs/narrative/README.md](narrative/README.md) and [00_overview.md](narrative/00_overview.md).
- Art direction workflow and style locks live in `docs/narrative/art_direction/` (paired with draft concepts in `assets/references/concept_art/v01/MANIFEST.md`).
- Sector briefs (`S01`–`S08`) live in `docs/narrative/sectors/`.
- Initial `S01` → `S02` greybox and facility vertical-slice engineering blueprint lives in [docs/narrative/production/world_architecture_v01/README.md](narrative/production/world_architecture_v01/README.md).

---

## 3. Character Rebuild & Mini-Game Baseline

- **Character Rebuild (`docs/Rave Rebuild/`)**: Covers the playable sculpted/textured `Rave_Rebuilt_V1.glb` transformation in [shape-transformation.md](Rave%20Rebuild/shape-transformation.md) and the finalized 29 visor faces + 53 body-language scenarios in [expressions-and-body-language.md](Rave%20Rebuild/expressions-and-body-language.md).
- **Mini-Game Prototype Baseline (`docs/rave-explorer-design/`)**: Covers the Central Hub, 6 core district trials (`01`–`06`), and 8 Bonus Arcade games (`07`–`14`) already implemented under `src/minigames/`.

---

## 4. Tracking & Historical Archive

- **Progress Log**: [worksummary.md](worksummary.md) records delivered milestones chronologically/by feature.
- **Open Fixes**: [fixes.md](fixes.md) tracks known rigging/mesh seams, combat animation rework, ADS trajectory upgrades, and polishing draft kicks `#41`–`#53`.
- **Future Polish**: [improvements.md](improvements.md) tracks remaining procedural secondary motion (leaning, head look-at, ear inertia) and future encounter ideas.
- **Archive**: [archive/main-menu-transition.md](archive/main-menu-transition.md) preserves the Phase 4 menu/HUD overhaul plan completed on 2 December 2026.
