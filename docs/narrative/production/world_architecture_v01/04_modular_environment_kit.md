# 04 · One construction family, several sectors

**Proposal** — Preserve the semantic IDs in `docs/narrative/production/asset_manifest.md`. Additional descriptive names below are working labels. P0 means prove the volume and interaction now with shared primitives. P1 means fit reusable assets after the walk works. P2 means wait for a sector need. No custom finished mesh blocks the greybox.

A graphite frame takes the load. Pale removable panels sit inside it. A recessed service band accepts a light, cable, grille or sign. Repeat the band at the same height across corners. Keep functional handles and lit controls distinct from dark service blanks by silhouette as well as color. Leave the bevel profile open until the first approved reference.

## Component schedule

Dimensions are game units, width × height × depth unless marked plan. **Generate** means Blender Python run locally or through Blender MCP after approval. **Adapt** starts with the audited model. **Hand** needs artistic review and modeling. Reuse ranges describe potential applications.

| Part | Target size | Purpose and reuse | Priority and method |
|---|---|---|---|
| KIT-WALL-01 | 4 × 4 × 0.25, half 2 | Blank, service or aperture infill, S01–07 | P0 generate backs and interchangeable faces |
| Inside / outside corner | 0.25 square post × 4 high, 0.5 return option | Close butt ends without duplicate faces, all interiors | P0 generate handed caps, rotate in 90° steps |
| KIT-FLOOR-01 | 4 × 4 plan, 0.25 deep, half strip 2 | Flush tread datum, S01–07 | P0 generate slab, adapt platform skin later |
| KIT-CEIL-01 | 4 × 4 plan, 0.25 deep, recess 0.20 | Close camera volume, S01, S03–06 | P0 generate solid and fixture variants |
| Beam / KIT-COLUMN-01 | 4 or 12 × 0.75 × 0.75 beam, 1 × 4 × 1 stack | Perimeter load paths, S02, S03, S07 | P0 generate stack, socket and capital |
| KIT-DOOR-01 surround | 8 wall run, 3 × 4 clear, 0.5 depth, header above 4 | Shared access profile, S01, S02, S04, S06 | P0 generate pocket shell, trial audited frame at P1 |
| KIT-DOOR-01 leaf pair | Each 1.5 × 4 × 0.20, travel 1.60 | Local access and future service doors | P0 generate two rigid leaves, adapt metal panels only after fit |
| Observation panel | 4 × 4 bay, sill 1, pane 3.5 × 2.5 × 0.08 | Interior views into plant and labs, S03–06 | P1 generate frame and single glazing surface |
| KIT-WALKWAY-01 | 4 × 4 plan, 0.5 deep, 2 end strip | Overlooks and bridges, S02–04, S07 | P0 generate deck, underside ribs and fascia |
| KIT-RAIL-01 | 4 or 2 long, 1.1 rail, 6 high clear screen, 0.20 thick | Protected edges, S02–04 | P0 generate combined framed barrier and end returns |
| KIT-STAIR-01 | 4 wide × 1 rise × 2 run | Short level changes in maintenance | P1 generate five equal steps or adapt paired kit after test |
| Ramp | 4 wide × 1 rise × 6 run | Freight and accessible route, S02–04 | P1 generate wedge plus aligned ramp record |
| KIT-UTILITY-01 pipes | Ø0.15/0.30, 2 or 4 long, bend radius 0.5 | Trace coolant and water routes, S01–07 | P1 generate curves, elbows, clamps and end caps |
| Duct and grille | 1 × 0.5 × 2/4, grille 1 × 0.5 × 0.1 | Plenum, wall intake, S01–07 | P1 generate box sections, adapt fan in larger housing |
| Cable tray | 0.5 × 0.15 × 2/4, 0.5 corner | Link terminals to service band, S01–04, S06–07 | P1 generate tray, use bundled cable insert |
| KIT-LIGHT-01 | 1.5 × 0.20 × 0.5 | Recessed task light, all interiors | P0 emissive face, P1 adapt wide fixture |
| KIT-LIGHT-02 | 4 × 0.5 × 2 repeat | Baffled interior light source, S02, S05, S07 | P0 generate diffuser and opaque backing |
| KIT-CONSOLE-01 | 1 × 1.6 × 0.75, face near 1.1 | Recognizable input point, S01–07 | P0 block, P1 adapt computer, hand-design display |
| Machine base / head | 4 × 0.5 × 2 base, 2 × 3 × 2 head envelope | Repair and production, S02–03 | P2 generate pads, adapt pistons and arms after dependency repair |
| KIT-SIGN-01 | 1 × 0.5 plaque, 0.25 stripe | Replaceable icons and destination cues, S01–07 | P1 hand-author vector symbols, atlas on generated mounts |
| Repair insert | 2 × 2 panel, inset 0.05 | Local wear at access seams, S01–07 | P2 generate swapped plates, hand-mask wear without incident claims |
| Fixed dressing | 1 × 2.75 × 0.6 locker bay, 0.5 cube small prop envelope | Occupied scale at service or garden edges | P2 adapt storage and plant, keep out of landing zones |
| Player proxy set | Slab and wall bounds as above, full 6 guard, 0.20 leaf | All solid runs, moving parts and fixed props | P0 derive boxes from layout, cylinders for round bases, dedicated ramp data |
| Camera proxy set | Match opaque faces and moving leaves, no aperture-spanning box | Prevent clipping while retaining views through glass | P0 generate low-face-count ray targets from same extents |

## Hero exceptions

| Asset | Provisional envelope | Build decision |
|---|---|---|
| S01-POD-01 | 3 × 2.5 × 2 | P0 solid docking mass beside spawn. Later hand-model the silhouette and Rave fit, generate ribs and hoses. No restraint or historical function implied. |
| S02-LANDMARK-01 | 6 × 40 × 6 | P0 offset vertical tower. Generate repeated structural segments, hand-design a distinct interruption such as a maintenance collar. No assumed reactor or AI diagram. |
| Research evidence and final gate | Reserve one 4-wide lab bay and a 12-wide structural span | P2 hold story surfaces, mechanism and unique art until narrative approval. |

**Assembly rules** — Keep solid trim within registered envelopes or give protrusions their own proxies. Recess ceiling services above the minimum clear line. Keep static dressing fixed. Movable variants require full prop physics and are out of scope. Change S03 through exposed services, S05 through planter infill and filtered light, S06 through observation bays and S07 through grouped spans. Test a straight run, inside corner, return, door and balcony junction together before multiplying variants.
