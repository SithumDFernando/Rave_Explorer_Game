# 10 · Master Facility Architectural Plan (S01–S08)

[Environment concept library · 180 image prompts](../../art_direction/environment_prompts/README.md)

**Schematic sheets** · [North-up floor plan](10a_facility_plan.svg) · [Unfolded elevation](10b_facility_section.svg) · [Traversal and gates](10c_facility_flow.svg)

**Status:** Provisional master spatial & production blueprint (extends `world_architecture_v01` and aligns with the implemented `S01`–`S03` threshold in `src/worlds/facility/layout.js`).  
**Scope:** Full 8-sector spatial envelope, multi-level floor plans, vertical elevation section, streaming boundaries, traversal gates, mechanic/NPC integration, and exterior massing reconciliation. Story lore marked `OPEN` in `docs/narrative/06_open_questions.md` remains decoupled and replaceable.

---

## 1. Coordinate System & Elevation Datums

- **Axes (Three.js world units, 1 unit ≈ 1 m):** `+X` East, `-X` West, `-Z` North, `+Z` South, `+Y` Up.
- **Snap Grid:** `4.0` structural bay, `2.0` half-bay, `0.25` wall/slab snap (per [02_architectural_dimensions.md](02_architectural_dimensions.md)).
- **Vertical Floor Datums (`Y`):**
  - **Tier -1 (`Y = -8.0`):** Lower Atrium Court (`courtY`), `S03` Industrial Production Floor, `S04` Lower Security Rail Tunnel.
  - **Tier 0 (`Y = 0.0`):** `S01` Activation Chamber, `S01→S02` Link, `S02` Overlook Balcony & East Landing, `S04` Mid Security Checkpoint.
  - **Tier +1 (`Y = +8.0`):** `S05` Forgotten Gardens, `S06` Forbidden Research Wing, `S07` Core Entry Deck.
  - **Tier +2 (`Y = +12.0`):** `S07` Final Gate Platform, `S08` Exterior Cliff Threshold.
  - **Containment Roof Cap:** `S02` Atrium roof at `Y = 19.0`, `S05` Greenhouse baffle at `Y = 20.0`, `S07` Core spine at `Y = 24.0`.
  - **World Fallback Floor:** `baseFloorY = -30.0` (`src/worlds/facility/world.js`) so unguarded drops trigger clean recovery without invisible catch planes.

---

## 2. Master Sector Footprint & Non-Overlap Ledger

Every sector occupies a mutually exclusive 3D volume (including `0.25`–`10.0` unit structural buffers between non-connected rooms so `createSectorStream` can mount/unmount sectors cleanly without Z-fighting or sightline leaks).

| Sector | Role & Status | X Span | Z Span | Floor Y | Ceiling / Cap Y | Primary Connection |
|---|---|---|---|---|---|---|
| **S01** Activation Chamber | **Built (`layout.js`)** — Wake room + cradle + console | `-6 … +6` | `-6 … +6` | `0.0` | `4.0` | North door (`Z = -6`) → Link |
| **S01→S02** Link Corridor | **Built (`layout.js`)** — 2-turn sightline baffle | `-2 … +12` | `-20 … -6` | `0.0` | `4.0` | Enters `S02` Balcony at `X 8…12, Z -20` |
| **S02** Central Atrium | **Built (`atrium.js`)** — Balcony, East Landing, 32-step stair, Court, Tower, Bridge | `-14 … +34` | `-68 … -20` | `0.0` → `-8.0` | `19.0` (`roofY`) | SE Court gate (`X 18…24, Z -20`) → Freight |
| **S02→S03** Freight Approach | **Built (`freight.js`)** — Service passage to closed shutter | `+18 … +32` | `-20 … -11` | `-8.0` | `-4.0` | Ends at Freight Shutter (`X = +32`) |
| **S03** Industrial Zone | **Planned** — Shutter vestibule + gantry hall + assembly floor + maintenance bay | `+32 … +76` | `-40 … +4` | `-8.0` (catwalk `-4.0`) | `+4.0` | North bulkhead (`X 52…60, Z -40`) → `S04` |
| **S04** Security & Transit | **Planned** — Checkpoint + rail bed + patrol tunnel + vertical lift/ramp | `+44 … +68` | `-88 … -40` | `-8.0` → `0.0` → `+8.0` | `+12.0` (top hub) | West upper lock (`X +44, Z -86…-78`) → `S05` |
| **S05** Forgotten Gardens | **Planned** — Enclosed greenhouse + preserved tree + water channel | `+12 … +44` | `-104 … -74` | `+8.0` | `+20.0` (opaque baffle) | West lab lock (`X +12, Z -92…-84`) → `S06` |
| **S06** Research Wing | **Planned** — Decon lock + archive bank + observation glass + prototype room | `-28 … +12` | `-108 … -74` | `+8.0` | `+16.0` | North core gate (`X -4…+4, Z -108`) → `S07` |
| **S07** Central Core | **Planned** — Baffled entry + core enclosure + ascent + final bulkhead | `-14 … +14` | `-144 … -108` | `+8.0` → `+12.0` | `+24.0` | Final bulkhead (`Z = -144`) → `S08` vestibule |
| **S08** Exterior Epilogue | **Planned** — L-baffled exit vestibule (`Z -152…-144`) + forested slope | `-40 … +60` | `-220 … -144` | `+12.0` → terrain | Open sky (`Z < -152`) | Reverse overlook (`X +35, Z -200`) faces facility |

### Structural Buffers Verified
- **`S02` East Wall (`X = 34`) vs. `S03` Main Hall (`X = 36`):** `2`-unit party wall + freight vestibule (`X 32…36, Z -15…-11`).
- **`S02` East Wall (`X = 34`) vs. `S04` West Wall (`X = 44`):** `10`-unit utility/conduit chase preventing cross-sector visibility.
- **`S02` North Wall (`Z = -68`) vs. `S05`/`S06` South Walls (`Z = -74`):** `6`-unit opaque acoustic/irrigation plenum. No `S06` evidence or `S05` foliage can leak into `S02` views.

---

## 3. Multi-Level Composite Floor Plan (Schematic Top View, `-Z` North Up)

```text
                                      -Z (NORTH)
                                           ▲
              ┌────────────────────────────────────────────────────────┐
              │              S08 EXTERIOR MOUNTAIN TERRACE             │
              │       (Open terrain Z < -152; Pullback View Z ≈ -200)  │
              └───────────────────────────▲────────────────────────────┘
                                          │  L-Baffle Exit (X +4..+10, Z -152..-144)
                            ┌─────────────┴─────────────┐
                            │   S07 CENTRAL CORE        │  Y = +8 -> +12
                            │   X -14..+14, Z -144..-108│  (Cap Y = +24)
                            └─────────────▲─────────────┘
                                          │  Core Gate (Z = -108, X -4..+4)
      ┌───────────────────────────┬───────┴───────────────────┐
      │   S06 RESEARCH WING       │   S05 FORGOTTEN GARDENS   │  Y = +8
      │   X -28..+12, Z -108..-74 ◄── Airlock (X +12)         │  X +12..+44, Z -104..-74
      │   (Prototype Obs + Logs)  │   (Tree, Water, ARCHIVE)  │  (Greenhouse Cap Y = +20)
      └───────────────────────────┴──────────────▲────────────┘
        ════ 6u opaque plenum (Z -74..-68) ════  │  Upper Lock (X +44, Z -86..-78, Y = +8)
      ┌──────────────────────────────────┐       │    ┌───────────────────────┐
      │   S02 CENTRAL ATRIUM COURT       │  10u  │    │  S04 SECURITY/TRANSIT │
      │   X -14..+34, Z -68..-20         │ buffer│    │  X +44..+68, Z -88..-40
      │   Floor Y = -8  |  Roof Y = +19  │       │    │  Ascends Y -8 -> +8   │
      │   Tower: X 11.5..16.5, Z -47..-42│       │    └───────────▲───────────┘
      │   Bridge: Y = 4.25, Z -46.7..-42.3│      │                │  North Bulkhead
      │   Stair: X 26..30, Z -54..-26    │       │                │  (X 52..60, Z -40, Y = -8)
      └───▲───────────────────┬──────────┘       │    ┌───────────┴───────────────────────┐
          │ Balcony           │ Freight Entry    │    │  S03 INDUSTRIAL HALL                │
          │ X 4..16, Z -28..-20│ X 18..24, Z -20..-11 │  X +36..+76, Z -40..+4, Y = -8..+4  │
      ┌───┴───────┐           └───────►──[X +32 Shutter]──► (Catwalk Y=-4, Arms, SPARK)   │
      │ S01->S02  │                                   └───────────────────────────────────┘
      │ Link      │
      └───▲───────┘
          │ North Door (Z = -6)
      ┌───┴───────┐
      │ S01 WAKE  │  X -6..+6, Z -6..+6, Y = 0..4
      │ CHAMBER   │  Spawn (0,0,1), Cradle (+X), Console (-X)
      └───────────┘
```

---

## 4. Continuous Vertical Elevation Section (Unfolded Route `S01` → `S08`)

```text
  Y (Game Units)
 +24 ┤                                                   ┌───────────────┐
 +20 ┤                            ┌──────────┐           │  S07 CORE     │  (S08 Sky)
 +16 ┤       ┌────────────────┐   │   S05    │  ┌──────┐ │  Spine        │   Open
 +12 ┤       │   S02 ATRIUM   │   │  Baffle  │  │ S06  │ │        ┌──────┴───┐
  +8 ┤       │  (Upper Void)  │   │  Garden  ◄──┤ Labs ├─► S07   /  Gate  S08 ═══► Valley
  +4 ┤ ┌──┐  │  ═══Bridge═══  │   └────▲─────┘  └──────┘ └───────┘
   0 ┤ │S1├──► Balcony\       │     Lift/Ramp
  -4 ┤ └──┘  │         \Stair │   ┌────┴─────┐  ┌───────────────┐
  -8 ┤       │ Lower Court    ├───►  S03     ├──►  S04 Transit  │
 -12 ┤       └────────────────┘   │  Floor   │  │  Rail Bed     │
     └──────────────────────────────────────────────────────────────────────────▶ Route
       S01      S02 Overlook/Court   S03 Hall      S04 Ascent   S05   S06    S07    S08
```

---

## 5. Sector-by-Sector Traversal, Mechanics, NPCs & Streaming Plan

To honor `docs/narrative/00_overview.md` and `docs/narrative/05_gameplay_progression.md` (no arbitrary 6-token hunts; keep existing minigames intact for standalone play while reusing proven mechanics selectively inside story spaces):

| Sector | Traversal & Gate Logic | Reused Repo Mechanics (`src/minigames/`) | Narrative & NPC Beats (Draft) | Streaming Window (`createSectorStream`) |
|---|---|---|---|---|
| **S01** | Walk/look → Console `[T]` → Sliding door opens | Door/interactable pattern (`world.js`) | Boot alert + unknown voice (*"That is not possible"*) | Mount `s01`; prefetch `s02` in link |
| **S02** | Balcony overlook → East landing → 32-step descent stair → Lower court → Freight gate | `Skybound` optional vertical shortcut/ledge study later; repair alcove | Rave silent beat; **PATCH** (maintenance alcove), **ECHO** terminal, **WARDEN** lock cue | Keep `s01` until court descent; mount `s03` on stair |
| **S03** | Observation catwalk (`Y = -4`) → Floor crossing (`Y = -8`) → Power cell / switch opens North Bulkhead | `Floor Is Lava` / `Beat Circuit` timed hazard cycles + `Catapult`/`Vault` cell throw/socket | **SPARK** first encounter; automated manufacturing lines executing obsolete orders | Mount `s03` + `s04` threshold; unload `s01` & `s02` once past airlock |
| **S04** | Checkpoint → Patrol tunnel (`Y = -8` / `-6`) → Cargo lift/ramp ascent (`Y = -8` → `+8`) | `Ghost Protocol` scanner cover + `Overdrive` timed transit surge (choose one primary sequence) | **WARDEN** warnings conflict with **ECHO** route advice; **SPARK** shortcut hint | Keep `s03` until checkpoint passed; prefetch `s05` on lift ascent |
| **S05** | Calm garden walk → Irrigation/planter restore → Restricted lab seal | Gentle traversal (`Skybound` small climb over planter/bridge); optional logs | **ARCHIVE** witness encounter; human optimism & research purpose | Unload `s03`/`s04` inside airlock; prefetch `s06` |
| **S06** | Clinical archive → Power/evidence console → Observation glass reveal → Core gate | `The Vault` cell-routing / keypad logic adapted for mandatory critical-path evidence | **60–70% Twist:** shared-brain origin evidence (`ECHO` + `WARDEN` + Rave) | Keep `s05` + `s06`; prefetch `s07` entry |
| **S07** | Baffled partition → Core gantries (`Y = +8 → +12`) → Final directive resolution → Gate opens | Unified learned interactions (carry/align/override); no mandated boss fight | **WARDEN** & **ECHO** payoff/reconciliation; farewells | Unload `s05`/`s06` past partition; load `s08` only when gate opens |
| **S08** | Walk out L-baffle → Scenic terrace → Camera pullback silhouette → Credits | Free walk / epilogue camera framing | Ambient nature audio; facility exterior scale reveal | Keep `s07` vestibule + `s08` exterior shell |

---

## 6. Exterior Massing Reconciliation (`S08` Reverse Silhouette)

When Rave steps onto the `S08` north cliff terrace (`Z < -152`) and looks back South (`+Z`), the facility exterior shell wraps the exact interior volumes above with no impossible geometry:
- **West Wing (`X -28 … +12`):** Low clinical lab block (`S06`, roof `Y = +16`) stepping down south toward the service entry annex (`S01`, `X -6 … +6`, buried/anchored into the southern slope).
- **Central Spine & Atrium Mass (`X -14 … +34`):** Monumental `48 × 48` core concourse (`S02`, roof `Y = +19.5` with louvered skylight baffles) aligned with the tall `S07` Core Spine (`X -14 … +14`, roof `Y = +24`).
- **Northeast Conservatory Crown (`X +12 … +44`):** Translucent-baffled greenhouse superstructure (`S05`, roof `Y = +20`) perched above the northern terrace.
- **Southeast Industrial Wing (`X +36 … +76`):** Wide, lower-profile gantry hall (`S03`, roof `Y = +4.5`) flanked by the `S04` vertical transit shaft (`X +44 … +68`, rising to `Y = +12`).

---

## 7. Production Gate & Modular Kit Priority (Before Full Modeling)

1. **Resolve the 40 Kenney GLB Texture Warnings First:** Per [03_existing_asset_reuse_audit.md](03_existing_asset_reuse_audit.md), 25 `scifi_architecture/` and 15 `industrial/` GLBs reference a missing `Textures/colormap.png`. Before building `S03`–`S04` in Blender, either restore matching palette textures or standardize on a custom Blender trim-sheet kit (`KIT-WALL-01`, `KIT-DOOR-01`, `KIT-COLUMN-01`, `KIT-RAIL-01`).
2. **Prove One Bay + One Door in Blender (`KIT-BAY-01` & `KIT-DOOR-01`):** Export to GLB via [05_blender_production_pipeline.md](05_blender_production_pipeline.md), attach `worldState.js` colliders, and verify scale/materials against `assets/models/Rave_Rebuilt_V1.glb` in `?world=facility`.
3. **Greybox-First Concept Expansion:** Capture live camera views from `S02` stair/court and `S03` greybox before generating additional GPT concept angles so every image locks to real room proportions.
4. **Defer Final Audio & Promo:** Keep dialogue as subtitles + Web Audio cues until each sector script is locked; generate ElevenLabs voice lines and teaser captures only after `S01`–`S02` vertical slice polish passes playtesting.
