# Rave Explorer · Facility architecture V01

**Planning only · 4 December 2026**  
The first build should answer one question. Does walking from a compact service room onto a protected overlook make the player want to explore the facility?

**Approved scope** — Keep the Hub as default. Add a future opt-in `?world=facility` with S01, a short link and the first S02 balcony in one mounted world. Approach the console, open the door, walk to the reveal. Preserve the existing player, mechanics, minigames and progress.

**Recommended first test** — Block out a 12 × 12 room, a 4-wide passage with two turns and a 12 × 8 overlook. Use shared solids and one console interaction. Compare normal follow-camera views at the chamber and balcony before investing in finished meshes. These dimensions are proposals.

| Read | Use |
|---|---|
| [01 · Facility spatial architecture](01_facility_spatial_architecture.md) | Eight-sector relationships, folded section and exterior reveal |
| [02 · Architectural dimensions](02_architectural_dimensions.md) | Controller facts, measured mesh, estimates and proposed grid |
| [03 · Existing asset reuse audit](03_existing_asset_reuse_audit.md) | Reuse decisions, model measurements and local rights records |
| [03a · Complete kit inventory](03a_kit_inventory.md) | 112 model paths and declared dependency checks |
| [04 · Modular environment kit](04_modular_environment_kit.md) | Part sizes, purpose, reuse, priorities and production methods |
| [05 · Blender production pipeline](05_blender_production_pipeline.md) | Source organization, export, manifest and browser profiling |
| [06 · S01 and S02 greybox](06_S01_S02_greybox_blueprint.md) | Floor plan, section, coordinates, containment and reveal |
| [07 · Concept art to 3D](07_concept_art_to_3d_workflow.md) | Later reference intake, camera matching and art review |
| [08 · Implementation plan](08_implementation_plan.md) | Code integration, reset semantics and acceptance matrix |
| [09 · Future session prompt](09_ready_to_run_implementation_prompt.md) | Standalone coding brief, not executed |
| [10 · Master facility plan (S01–S08)](10_master_facility_plan_S01_S08.md) | Multi-level floor plan, vertical section, sector coordinates, mechanic/NPC hooks & exterior massing |

## How to use the evidence

Repository facts come from local source, asset metadata, mesh vertices and license notices. The investigation values supplied in the request were checked directly. No separate investigation report was located. Narrative constraints come from `docs/narrative/`. Paths in code spans are repository-relative, while document links navigate within this package.

The overall route and art treatment remain provisional. Preserve the S06 knowledge reveal and S08 exterior payoff. Keep incident history, voices, dialogue, access logic beyond this door, exterior setting and final styling open. Do not assume approval of any image from the parallel concept session.

**Before art production** — Test camera clearance and high barriers, validate the view on mobile and confirm the door collision timing. Forty kit models have unresolved relative palette references in this checkout. Use primitives for the first build. Revisit the affected assets only after matching the original textures or authoring approved derivatives. The hero cradle and tower need later art decisions. No browser playtest, Blender export or performance benchmark is implied by this package.
