# Facility prop production checklist

This proposed backlog covers 243 asset entries for Rave Explorer, from reusable equipment and movable props to sector landmarks and set dressing. Entries include parts, variants and assemblies. The IDs are local to this checklist. Use the [asset manifest](asset_manifest.md) for production records and the [facility plan](world_architecture_v01/10_master_facility_plan_S01_S08.md) and Rave's in-game scale for dimensions and clearance. Building shells, primary structures, track runs and pipe runs are outside this checklist.

## Build priorities

| Priority | When to build |
| --- | --- |
| P0 | Establish the S01–S02 prop kit and facility style. |
| P1 | Prototype movable props and transport as their gameplay is approved. |
| P2 | Build the first industrial, garden and research assets when their sectors enter production. |
| P3 | Fill out the kit and add sector equipment as placements are planned. |
| P4 | Explore optional additions once their design or gameplay is approved. |

### First 30 assets in order

| Priority | Build sequence |
| --- | --- |
| P0 | 1. [Rave’s activation cradle](#sector-landmarks-and-hero-assemblies) (HR01)<br>2. [Freestanding touchscreen terminal](#controls-and-interfaces) (CT01)<br>3. [Wall-mounted access terminal](#controls-and-interfaces) (CT02)<br>4. [Metal safety railing](#railings-and-safety) (SF01)<br>5. [Glass-panel railing](#railings-and-safety) (SF02)<br>6. [Recessed utility light](#lighting-and-signage) (LT01)<br>7. [Floor guidance lamp](#lighting-and-signage) (LT02)<br>8. [Electrical distribution cabinet](#electrical-and-utility-equipment) (UT01)<br>9. [Junction box](#electrical-and-utility-equipment) (UT02)<br>10. [Cable bundle](#electrical-and-utility-equipment) (UT08) |
| P1 | 11. [Small supply crate](#movable-and-physics-props) (PH01)<br>12. [Medium equipment crate](#movable-and-physics-props) (PH02)<br>13. [Heavy cargo crate](#movable-and-physics-props) (PH03)<br>14. [Portable energy cell](#movable-and-physics-props) (PH05)<br>15. [Power cell socket](#electrical-and-utility-equipment) (UT11)<br>16. [Physical push button](#controls-and-interfaces) (CT03)<br>17. [Main power lever](#electrical-and-utility-equipment) (UT05)<br>18. [Floor pressure plate](#controls-and-interfaces) (CT04)<br>19. [Freight elevator](#transport-and-lifts) (TR01)<br>20. [Maintenance trolley](#transport-and-lifts) (TR10) |
| P2 | 21. [Articulated industrial robot arm](#industrial-machinery) (IN01)<br>22. [Straight conveyor module](#industrial-machinery) (IN02)<br>23. [Hydraulic platform](#transport-and-lifts) (TR04)<br>24. [Industrial workbench](#industrial-machinery) (IN09)<br>25. [Industrial bench](#furniture) (FR01)<br>26. [Digital information kiosk](#controls-and-interfaces) (CT10)<br>27. [Circular planter](#garden-and-vegetation) (GR15)<br>28. [Medium broadleaf tree](#garden-and-vegetation) (GR02)<br>29. [Fern cluster](#garden-and-vegetation) (GR07)<br>30. [Glass research chamber](#research-and-lab-equipment) (LB01) |

## Reference and placement checks

- Use the views for silhouette, materials and placement. **Style cue** marks an adjacent reference for an asset that needs its own design. **Idea** marks an optional addition with a style cue. The [concept shot index](../../../assets/references/concept_art/v01/ENVIRONMENT_SHOTS.md) covers the wider set. Start with the [KIT-03 material family](../../../assets/references/concept_art/v01/master_style/KIT_03_material_family.png) and [KIT-18 wear sample](../../../assets/references/concept_art/v01/master_style/KIT_18_wear_sample.png) studies for shared finishes. Reserve S08 and EXT references and placements for the exterior reveal.
- Check the [kit inventory](world_architecture_v01/03a_kit_inventory.md) before modeling. Crates, barrels, bollards, conveyor pieces, the crane, robot arm, pistons, buttons and vegetation are reuse candidates. Verify imported materials before committing. Share bases, materials and attachment points across variants and assemble landmarks from kit parts where practical.
- Tick an asset after its Blender source and GLB are recorded, its pivot and scale are checked against Rave, and a placed instance passes its in-game checks. Register colliders for solid meshes and verify contact and camera clearance.
- Keep moving parts separate so visuals and colliders can move together. Check gravity, friction and bounce for loose props. Test the relevant interaction states, including world exit and re-entry. Treat proposed behaviors as pending until approved.

## Transport and lifts

- [ ] **TR01 · P1** Freight elevator (platform, frame, rails, gate and drive) [S04-06 lift at base](../../../assets/references/concept_art/v01/S04_security_transit/S04_06_lift_at_base.png) · [S04-16 lift shoe](../../../assets/references/concept_art/v01/S04_security_transit/S04_16_lift_shoe.png)
- [ ] **TR02 · P3** Passenger elevator [S04-07 shaft upward](../../../assets/references/concept_art/v01/S04_security_transit/S04_07_shaft_upward.png)
- [ ] **TR03 · P3** Scissor lift [S04-06 lift at base](../../../assets/references/concept_art/v01/S04_security_transit/S04_06_lift_at_base.png)
- [ ] **TR04 · P2** Hydraulic platform [S04-16 lift shoe](../../../assets/references/concept_art/v01/S04_security_transit/S04_16_lift_shoe.png)
- [ ] **TR05 · P3** Moving traversal platform [S07-08 gantry underside](../../../assets/references/concept_art/v01/S07_central_core/S07_08_gantry_underside.png)
- [ ] **TR06 · P3** Retractable bridge [S07-08 gantry underside](../../../assets/references/concept_art/v01/S07_central_core/S07_08_gantry_underside.png)
- [ ] **TR07 · P3** Suspended service gondola [S03-06 under gantry](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_06_under_gantry.png)
- [ ] **TR08 · P3** Transit shuttle — *Style cue.* [S04-01 transit anchor](../../../assets/references/concept_art/v01/S04_security_transit/S04_01_transit_anchor.png) · [S04-17 dock lip](../../../assets/references/concept_art/v01/S04_security_transit/S04_17_dock_lip.png)
- [ ] **TR09 · P3** Cargo rail wagon — *Style cue.* [S04-05 low rail view](../../../assets/references/concept_art/v01/S04_security_transit/S04_05_low_rail_view.png)
- [ ] **TR10 · P1** Maintenance trolley — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **TR11 · P3** Pallet jack — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **TR12 · P4** Autonomous cargo carrier — *Idea.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **TR13 · P4** Rotating cargo platform — *Idea.* [S03-01 assembly anchor](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_01_assembly_anchor.png)
- [ ] **TR14 · P4** Foldable service staircase — *Idea.* [KIT-10 stair landing](../../../assets/references/concept_art/v01/master_style/KIT_10_stair_landing.png)

## Railings and safety

- [ ] **SF01 · P0** Metal safety railing (posts, rails and mounting feet) [KIT-09 rail run](../../../assets/references/concept_art/v01/master_style/KIT_09_rail_run.png) · [KIT-15 rail foot](../../../assets/references/concept_art/v01/master_style/KIT_15_rail_foot.png)
- [ ] **SF02 · P0** Glass-panel railing (panel and frame) [S02-06 landing approach](../../../assets/references/concept_art/v01/S02_central_atrium/S02_06_landing_approach.png) · [S06-14 glass mullion](../../../assets/references/concept_art/v01/S06_research_wing/S06_14_glass_mullion.png)
- [ ] **SF03 · P3** Industrial yellow railing [S03-16 catwalk corner](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_16_catwalk_corner.png)
- [ ] **SF04 · P3** Railing corner connectors (45°, 90° and curved) [S03-16 catwalk corner](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_16_catwalk_corner.png)
- [ ] **SF05 · P3** Stair handrail (left and right) [KIT-10 stair landing](../../../assets/references/concept_art/v01/master_style/KIT_10_stair_landing.png) · [S02-07 stair descent](../../../assets/references/concept_art/v01/S02_central_atrium/S02_07_stair_descent.png)
- [ ] **SF06 · P3** Swing safety gate [S04-16 lift shoe](../../../assets/references/concept_art/v01/S04_security_transit/S04_16_lift_shoe.png)
- [ ] **SF07 · P3** Safety bollard (fixed and retractable) [S02-17 freight sill](../../../assets/references/concept_art/v01/S02_central_atrium/S02_17_freight_sill.png)
- [ ] **SF08 · P3** Portable barricade — *Style cue.* [S04-08 checkpoint arrival](../../../assets/references/concept_art/v01/S04_security_transit/S04_08_checkpoint_arrival.png)
- [ ] **SF09 · P3** Retractable barrier arm — *Style cue.* [S04-15 checkpoint trim](../../../assets/references/concept_art/v01/S04_security_transit/S04_15_checkpoint_trim.png)
- [ ] **SF10 · P3** Traffic cone — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **SF11 · P3** Protective machinery cage (mesh or glass) [S03-01 assembly anchor](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_01_assembly_anchor.png) · [S06-14 glass mullion](../../../assets/references/concept_art/v01/S06_research_wing/S06_14_glass_mullion.png)
- [ ] **SF12 · P3** Floor edge protector (straight and corner) [S04-17 dock lip](../../../assets/references/concept_art/v01/S04_security_transit/S04_17_dock_lip.png)
- [ ] **SF13 · P4** Retractable belt barrier — *Idea.* [S04-08 checkpoint arrival](../../../assets/references/concept_art/v01/S04_security_transit/S04_08_checkpoint_arrival.png)
- [ ] **SF14 · P4** Safety equipment cabinet — *Idea.* [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)

## Industrial machinery

- [ ] **IN01 · P2** Articulated industrial robot arm [S03-13 arm pedestal](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_13_arm_pedestal.png) · [S03-12 active interval](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_12_active_interval.png)
- [ ] **IN02 · P2** Straight conveyor module [S03-14 conveyor end](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_14_conveyor_end.png) · [S03-02 conveyor reverse](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_02_conveyor_reverse.png)
- [ ] **IN03 · P3** Conveyor corner [S03-02 conveyor reverse](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_02_conveyor_reverse.png)
- [ ] **IN04 · P3** Conveyor junction — *Style cue.* [S03-02 conveyor reverse](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_02_conveyor_reverse.png)
- [ ] **IN05 · P3** Overhead gantry crane [S03-06 under gantry](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_06_under_gantry.png) · [S03-17 gantry joint](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_17_gantry_joint.png)
- [ ] **IN06 · P3** Crane hook, pulley and cable — *Style cue.* [S03-17 gantry joint](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_17_gantry_joint.png)
- [ ] **IN07 · P3** Hydraulic press — *Style cue.* [S03-01 assembly anchor](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_01_assembly_anchor.png)
- [ ] **IN08 · P3** Interchangeable mechanical gripper [S03-13 arm pedestal](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_13_arm_pedestal.png)
- [ ] **IN09 · P2** Industrial workbench [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **IN10 · P3** Machinery control pedestal [S03-15 cell receiver](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_15_cell_receiver.png)
- [ ] **IN11 · P3** Large ventilation fan — *Style cue.* [S07-13 spine base](../../../assets/references/concept_art/v01/S07_central_core/S07_13_spine_base.png)
- [ ] **IN12 · P3** Electric motor [S03-14 conveyor end](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_14_conveyor_end.png)
- [ ] **IN13 · P3** Hydraulic piston [S04-16 lift shoe](../../../assets/references/concept_art/v01/S04_security_transit/S04_16_lift_shoe.png)
- [ ] **IN14 · P3** Cable reel — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **IN15 · P4** Automated assembly station — *Idea.* [S03-01 assembly anchor](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_01_assembly_anchor.png)
- [ ] **IN16 · P4** Cargo scanning arch — *Idea.* [S03-14 conveyor end](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_14_conveyor_end.png)
- [ ] **IN17 · P4** Tilting component sorting bin — *Idea.* [S03-02 conveyor reverse](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_02_conveyor_reverse.png)
- [ ] **IN18 · P4** Maintenance turntable — *Idea.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)

## Movable and physics props

- [ ] **PH01 · P1** Small supply crate — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **PH02 · P1** Medium equipment crate — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **PH03 · P1** Heavy cargo crate — *Style cue.* [S03-04 freight reverse](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_04_freight_reverse.png)
- [ ] **PH04 · P3** Reinforced storage case — *Style cue.* [S06-06 archive aisle](../../../assets/references/concept_art/v01/S06_research_wing/S06_06_archive_aisle.png)
- [ ] **PH05 · P1** Portable energy cell [S03-15 cell receiver](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_15_cell_receiver.png)
- [ ] **PH06 · P3** Battery module — *Style cue.* [S03-15 cell receiver](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_15_cell_receiver.png)
- [ ] **PH07 · P3** Metal barrel — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **PH08 · P3** Plastic utility container — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **PH09 · P3** Industrial pallet — *Style cue.* [S03-04 freight reverse](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_04_freight_reverse.png)
- [ ] **PH10 · P3** Toolbox — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **PH11 · P3** Loose metal panel — *Style cue.* [KIT-14 panel fastening](../../../assets/references/concept_art/v01/master_style/KIT_14_panel_fastening.png)
- [ ] **PH12 · P3** Rollable cable spool — *Style cue.* [KIT-17 cable bend](../../../assets/references/concept_art/v01/master_style/KIT_17_cable_bend.png)
- [ ] **PH13 · P3** Discarded machine component — *Style cue.* [S03-13 arm pedestal](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_13_arm_pedestal.png)
- [ ] **PH14 · P3** Small metal canister — *Style cue.* [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **PH15 · P4** Modular counterweight — *Idea.* [S04-16 lift shoe](../../../assets/references/concept_art/v01/S04_security_transit/S04_16_lift_shoe.png)
- [ ] **PH16 · P4** Magnetic cargo cube — *Idea.* [S03-15 cell receiver](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_15_cell_receiver.png)
- [ ] **PH17 · P4** Portable power generator — *Idea.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **PH18 · P4** Broken robot chassis — *Idea.* [S03-01 assembly anchor](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_01_assembly_anchor.png)

## Electrical and utility equipment

- [ ] **UT01 · P0** Electrical distribution cabinet [S03-15 cell receiver](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_15_cell_receiver.png)
- [ ] **UT02 · P0** Junction box [KIT-17 cable bend](../../../assets/references/concept_art/v01/master_style/KIT_17_cable_bend.png)
- [ ] **UT03 · P3** Circuit breaker — *Style cue.* [S03-15 cell receiver](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_15_cell_receiver.png)
- [ ] **UT04 · P3** Rotary valve and handwheel [S05-16 irrigation valve](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_16_irrigation_valve.png)
- [ ] **UT05 · P1** Main power lever — *Style cue.* [S07-16 control surface](../../../assets/references/concept_art/v01/S07_central_core/S07_16_control_surface.png)
- [ ] **UT06 · P3** Pressure gauge — *Style cue.* [S05-16 irrigation valve](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_16_irrigation_valve.png)
- [ ] **UT07 · P3** Digital meter [S01-15 console face](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_15_console_face.png)
- [ ] **UT08 · P0** Cable bundle (coiled, hanging and floor-mounted) [KIT-17 cable bend](../../../assets/references/concept_art/v01/master_style/KIT_17_cable_bend.png) · [S01-14 cradle back](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_14_cradle_back.png)
- [ ] **UT09 · P3** Cable tray (straight and corner) [KIT-17 cable bend](../../../assets/references/concept_art/v01/master_style/KIT_17_cable_bend.png)
- [ ] **UT10 · P3** Cable plug and socket [S01-14 cradle back](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_14_cradle_back.png)
- [ ] **UT11 · P1** Power cell socket [S03-15 cell receiver](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_15_cell_receiver.png)
- [ ] **UT12 · P3** Transformer unit — *Style cue.* [S07-13 spine base](../../../assets/references/concept_art/v01/S07_central_core/S07_13_spine_base.png)
- [ ] **UT13 · P3** Cooling unit (radiator and fan) — *Style cue.* [S07-15 conduit crown](../../../assets/references/concept_art/v01/S07_central_core/S07_15_conduit_crown.png)
- [ ] **UT14 · P3** Water pump [S05-16 irrigation valve](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_16_irrigation_valve.png)
- [ ] **UT15 · P3** Air compressor — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **UT16 · P3** Utility storage tank (vertical and horizontal) — *Style cue.* [S07-13 spine base](../../../assets/references/concept_art/v01/S07_central_core/S07_13_spine_base.png)
- [ ] **UT17 · P3** Maintenance hatch [KIT-14 panel fastening](../../../assets/references/concept_art/v01/master_style/KIT_14_panel_fastening.png)
- [ ] **UT18 · P4** Emergency power station — *Idea.* [S07-16 control surface](../../../assets/references/concept_art/v01/S07_central_core/S07_16_control_surface.png)

## Controls and interfaces

- [ ] **CT01 · P0** Freestanding touchscreen terminal [S01-15 console face](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_15_console_face.png) · [S01-16 console side](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_16_console_side.png)
- [ ] **CT02 · P0** Wall-mounted access terminal [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)
- [ ] **CT03 · P1** Physical push button [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)
- [ ] **CT04 · P1** Floor pressure plate — *Style cue.* [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)
- [ ] **CT05 · P3** Access card reader [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)
- [ ] **CT06 · P3** Elevator call and destination panel [S04-06 lift at base](../../../assets/references/concept_art/v01/S04_security_transit/S04_06_lift_at_base.png) · [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)
- [ ] **CT07 · P3** Emergency stop button [S03-15 cell receiver](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_15_cell_receiver.png)
- [ ] **CT08 · P3** Computer workstation [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **CT09 · P3** Wide monitoring display [S06-08 evidence active](../../../assets/references/concept_art/v01/S06_research_wing/S06_08_evidence_active.png)
- [ ] **CT10 · P2** Digital information kiosk — *Style cue.* [S02-09 court navigation](../../../assets/references/concept_art/v01/S02_central_atrium/S02_09_court_navigation.png) · [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)
- [ ] **CT11 · P3** Charging station [S01-13 cradle base](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_13_cradle_base.png) · [S01-14 cradle back](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_14_cradle_back.png)
- [ ] **CT12 · P3** Communication unit (speaker and microphone) — *Style cue.* [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)
- [ ] **CT13 · P3** Mechanical control wheel [S05-16 irrigation valve](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_16_irrigation_valve.png)
- [ ] **CT14 · P4** Portable diagnostic terminal — *Idea.* [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **CT15 · P4** Holographic map projector — *Idea.* [S02-09 court navigation](../../../assets/references/concept_art/v01/S02_central_atrium/S02_09_court_navigation.png)
- [ ] **CT16 · P4** Data cartridge reader — *Idea.* [S06-13 archive cartridge](../../../assets/references/concept_art/v01/S06_research_wing/S06_13_archive_cartridge.png)

## Lighting and signage

- [ ] **LT01 · P0** Recessed utility light [KIT-16 lamp diffuser](../../../assets/references/concept_art/v01/master_style/KIT_16_lamp_diffuser.png)
- [ ] **LT02 · P0** Floor guidance lamp [KIT-12 emergency light](../../../assets/references/concept_art/v01/master_style/KIT_12_emergency_light.png) · [S01-18 light transition](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_18_light_transition.png)
- [ ] **LT03 · P3** Industrial hanging lamp [S03-06 under gantry](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_06_under_gantry.png)
- [ ] **LT04 · P3** Warning beacon [S04-14 light housing](../../../assets/references/concept_art/v01/S04_security_transit/S04_14_light_housing.png)
- [ ] **LT05 · P3** Emergency light [KIT-12 emergency light](../../../assets/references/concept_art/v01/master_style/KIT_12_emergency_light.png)
- [ ] **LT06 · P3** Adjustable workbench lamp — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **LT07 · P3** Portable tripod floodlight — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **LT08 · P3** Garden pathway lamp [S05-17 leaf light](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_17_leaf_light.png)
- [ ] **LT09 · P3** Hanging sector sign — *Style cue.* [S02-03 cross hall](../../../assets/references/concept_art/v01/S02_central_atrium/S02_03_cross_hall.png)
- [ ] **LT10 · P3** Directional signpost — *Style cue.* [S02-09 court navigation](../../../assets/references/concept_art/v01/S02_central_atrium/S02_09_court_navigation.png)
- [ ] **LT11 · P3** Digital destination board — *Style cue.* [S04-08 checkpoint arrival](../../../assets/references/concept_art/v01/S04_security_transit/S04_08_checkpoint_arrival.png)
- [ ] **LT12 · P3** Equipment identification plate [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)
- [ ] **LT13 · P3** Hazard marking kit [S03-03 crossing profile](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_03_crossing_profile.png) · [S04-17 dock lip](../../../assets/references/concept_art/v01/S04_security_transit/S04_17_dock_lip.png)
- [ ] **LT14 · P3** Room identification sign [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)
- [ ] **LT15 · P4** Stacked power status light tower — *Idea.* [S04-14 light housing](../../../assets/references/concept_art/v01/S04_security_transit/S04_14_light_housing.png)

## Furniture

- [ ] **FR01 · P2** Industrial bench [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **FR02 · P3** Garden seating bench [S05-07 quiet pause](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_07_quiet_pause.png)
- [ ] **FR03 · P3** Laboratory stool — *Style cue.* [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **FR04 · P3** Rolling office chair — *Style cue.* [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **FR05 · P3** Engineer's desk [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **FR06 · P3** Laboratory table [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **FR07 · P3** Metal storage shelf [S06-06 archive aisle](../../../assets/references/concept_art/v01/S06_research_wing/S06_06_archive_aisle.png)
- [ ] **FR08 · P3** Personal locker — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **FR09 · P3** Filing cabinet [S06-06 archive aisle](../../../assets/references/concept_art/v01/S06_research_wing/S06_06_archive_aisle.png)
- [ ] **FR10 · P3** Waste container — *Style cue.* [S05-07 quiet pause](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_07_quiet_pause.png)
- [ ] **FR11 · P3** Recycling station — *Style cue.* [S02-09 court navigation](../../../assets/references/concept_art/v01/S02_central_atrium/S02_09_court_navigation.png)
- [ ] **FR12 · P3** Drinking water dispenser — *Style cue.* [S05-07 quiet pause](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_07_quiet_pause.png)
- [ ] **FR13 · P3** Vending machine — *Style cue.* [S02-09 court navigation](../../../assets/references/concept_art/v01/S02_central_atrium/S02_09_court_navigation.png)
- [ ] **FR14 · P3** Equipment charging rack — *Style cue.* [S01-14 cradle back](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_14_cradle_back.png)
- [ ] **FR15 · P3** Notice board — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **FR16 · P3** Cleaning trolley — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **FR17 · P4** Foldable maintenance seat — *Idea.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **FR18 · P4** Staff break table — *Idea.* [S05-07 quiet pause](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_07_quiet_pause.png)

## Garden and vegetation

- [ ] **GR01 · P3** Centerpiece tree (trunk, branches and crown) [S05-01 tree anchor](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_01_tree_anchor.png) · [S05-05 under canopy](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_05_under_canopy.png)
- [ ] **GR02 · P2** Medium broadleaf tree [S05-06 north return](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_06_north_return.png) · [S05-12 roof study](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_12_roof_study.png)
- [ ] **GR03 · P3** Young tree — *Style cue.* [S05-06 north return](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_06_north_return.png)
- [ ] **GR04 · P3** Exposed root cluster [S05-13 root collar](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_13_root_collar.png)
- [ ] **GR05 · P3** Hanging vines [S05-05 under canopy](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_05_under_canopy.png)
- [ ] **GR06 · P3** Climbing ivy [S05-15 glass footing](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_15_glass_footing.png)
- [ ] **GR07 · P2** Fern cluster [S05-13 root collar](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_13_root_collar.png) · [S05-17 leaf light](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_17_leaf_light.png)
- [ ] **GR08 · P3** Broadleaf understory plant [S05-17 leaf light](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_17_leaf_light.png)
- [ ] **GR09 · P3** Grass clump (short and tall) [S05-03 path profile](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_03_path_profile.png)
- [ ] **GR10 · P3** Moss patch [S05-13 root collar](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_13_root_collar.png)
- [ ] **GR11 · P3** Flower cluster [S05-17 leaf light](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_17_leaf_light.png)
- [ ] **GR12 · P3** Bush (round and irregular) [S05-06 north return](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_06_north_return.png)
- [ ] **GR13 · P3** Fallen branch — *Style cue.* [S05-13 root collar](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_13_root_collar.png)
- [ ] **GR14 · P3** Fallen leaf scatter [S05-17 leaf light](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_17_leaf_light.png)
- [ ] **GR15 · P2** Circular planter (reusable curved sections) [S05-03 path profile](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_03_path_profile.png) · [S05-13 root collar](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_13_root_collar.png)
- [ ] **GR16 · P3** Rectangular planter [S05-02 garden reverse](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_02_garden_reverse.png)
- [ ] **GR17 · P3** Irrigation sprinkler — *Style cue.* [S05-09 irrigation flowing](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_09_irrigation_flowing.png)
- [ ] **GR18 · P3** Water outlet (flow state separate) [S05-08 irrigation dormant](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_08_irrigation_dormant.png) · [S05-09 irrigation flowing](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_09_irrigation_flowing.png)
- [ ] **GR19 · P3** Garden drainage grate [S05-14 channel corner](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_14_channel_corner.png)
- [ ] **GR20 · P3** Irrigation valve station [S05-16 irrigation valve](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_16_irrigation_valve.png)
- [ ] **GR21 · P3** Garden rock cluster — *Style cue.* [S05-13 root collar](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_13_root_collar.png)
- [ ] **GR22 · P4** Root-covered machinery — *Idea.* [S05-13 root collar](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_13_root_collar.png) · [S05-16 irrigation valve](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_16_irrigation_valve.png)
- [ ] **GR23 · P4** Gardening robot — *Idea.* [S05-16 irrigation valve](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_16_irrigation_valve.png)
- [ ] **GR24 · P4** Hydroponic growing rack — *Idea.* [S05-10 lab approach](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_10_lab_approach.png)

## Research and lab equipment

- [ ] **LB01 · P2** Glass research chamber [S06-03 glass profile](../../../assets/references/concept_art/v01/S06_research_wing/S06_03_glass_profile.png) · [S06-09 observation interior](../../../assets/references/concept_art/v01/S06_research_wing/S06_09_observation_interior.png)
- [ ] **LB02 · P3** Robot examination table — *Style cue.* [S06-09 observation interior](../../../assets/references/concept_art/v01/S06_research_wing/S06_09_observation_interior.png) · [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **LB03 · P3** Precision diagnostic arm — *Style cue.* [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png) · [S03-13 arm pedestal](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_13_arm_pedestal.png)
- [ ] **LB04 · P3** Scanning ring — *Style cue.* [S06-09 observation interior](../../../assets/references/concept_art/v01/S06_research_wing/S06_09_observation_interior.png)
- [ ] **LB05 · P3** Laboratory microscope — *Style cue.* [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **LB06 · P3** Instrument rack [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **LB07 · P3** Server rack [S06-06 archive aisle](../../../assets/references/concept_art/v01/S06_research_wing/S06_06_archive_aisle.png)
- [ ] **LB08 · P3** Data storage cabinet [S06-06 archive aisle](../../../assets/references/concept_art/v01/S06_research_wing/S06_06_archive_aisle.png) · [S06-13 archive cartridge](../../../assets/references/concept_art/v01/S06_research_wing/S06_13_archive_cartridge.png)
- [ ] **LB09 · P3** Sample container — *Style cue.* [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **LB10 · P3** Laboratory computer [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **LB11 · P3** Decontamination unit [S06-04 decon entry](../../../assets/references/concept_art/v01/S06_research_wing/S06_04_decon_entry.png) · [S06-16 decon ceiling](../../../assets/references/concept_art/v01/S06_research_wing/S06_16_decon_ceiling.png)
- [ ] **LB12 · P3** Glass equipment cabinet [S06-03 glass profile](../../../assets/references/concept_art/v01/S06_research_wing/S06_03_glass_profile.png) · [S06-14 glass mullion](../../../assets/references/concept_art/v01/S06_research_wing/S06_14_glass_mullion.png)
- [ ] **LB13 · P3** Research transport case — *Style cue.* [S06-06 archive aisle](../../../assets/references/concept_art/v01/S06_research_wing/S06_06_archive_aisle.png)
- [ ] **LB14 · P3** Cooling cylinder — *Style cue.* [S06-09 observation interior](../../../assets/references/concept_art/v01/S06_research_wing/S06_09_observation_interior.png)
- [ ] **LB15 · P4** Robot calibration platform — *Idea.* [S06-09 observation interior](../../../assets/references/concept_art/v01/S06_research_wing/S06_09_observation_interior.png)
- [ ] **LB16 · P4** Collectible memory cartridge — *Idea.* [S06-13 archive cartridge](../../../assets/references/concept_art/v01/S06_research_wing/S06_13_archive_cartridge.png)
- [ ] **LB17 · P4** Mechanical assembly cradle — *Idea.* [S06-09 observation interior](../../../assets/references/concept_art/v01/S06_research_wing/S06_09_observation_interior.png) · [S01-13 cradle base](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_13_cradle_base.png)

## Sector landmarks and hero assemblies

- [ ] **HR01 · P0** Rave’s activation cradle [S01-01 cradle anchor](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_01_cradle_anchor.png) · [S01-03 cradle profile](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_03_cradle_profile.png) · [S01-13 cradle base](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_13_cradle_base.png) · [S01-14 cradle back](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_14_cradle_back.png). Modeled and exported for [viewer review](../../../asset-viewer.html) with [Blender source](../../../assets/blender/facility/rave_activation_cradle.blend) and [GLB](../../../assets/models/facility/rave_activation_cradle.glb). World placement and clearance playtest pending.
- [ ] **HR02 · P3** Cradle restraint arms [S01-03 cradle profile](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_03_cradle_profile.png) · [S01-13 cradle base](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_13_cradle_base.png)
- [ ] **HR03 · P3** Activation diagnostic console (CT01 variant) [S01-15 console face](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_15_console_face.png) · [S01-16 console side](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_16_console_side.png)
- [ ] **HR04 · P3** Cradle charging connector [S01-14 cradle back](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_14_cradle_back.png)
- [ ] **HR05 · P3** Atrium tower equipment assembly (collar and service hardware) [S02-10 tower underside](../../../assets/references/concept_art/v01/S02_central_atrium/S02_10_tower_underside.png) · [S02-13 tower collar](../../../assets/references/concept_art/v01/S02_central_atrium/S02_13_tower_collar.png)
- [ ] **HR06 · P3** Atrium lift carriage (TR01 family) — *Style cue.* [S02-17 freight sill](../../../assets/references/concept_art/v01/S02_central_atrium/S02_17_freight_sill.png) · [S04-16 lift shoe](../../../assets/references/concept_art/v01/S04_security_transit/S04_16_lift_shoe.png)
- [ ] **HR07 · P3** Main manufacturing assembly (IN01–IN04) [S03-01 assembly anchor](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_01_assembly_anchor.png)
- [ ] **HR08 · P3** Overhead cargo crane installation (IN05–IN06) [S03-06 under gantry](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_06_under_gantry.png) · [S03-17 gantry joint](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_17_gantry_joint.png)
- [ ] **HR09 · P3** Transit shuttle installation (TR08) — *Style cue.* [S04-01 transit anchor](../../../assets/references/concept_art/v01/S04_security_transit/S04_01_transit_anchor.png) · [S04-17 dock lip](../../../assets/references/concept_art/v01/S04_security_transit/S04_17_dock_lip.png)
- [ ] **HR10 · P3** Garden centerpiece tree installation (GR01 and GR04) [S05-01 tree anchor](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_01_tree_anchor.png) · [S05-13 root collar](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_13_root_collar.png)
- [ ] **HR11 · P3** Central irrigation mechanism (GR18–GR20) [S05-08 irrigation dormant](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_08_irrigation_dormant.png) · [S05-09 irrigation flowing](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_09_irrigation_flowing.png) · [S05-16 irrigation valve](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_16_irrigation_valve.png)
- [ ] **HR12 · P3** Research observation apparatus (LB01 family) [S06-01 observation anchor](../../../assets/references/concept_art/v01/S06_research_wing/S06_01_observation_anchor.png) · [S06-09 observation interior](../../../assets/references/concept_art/v01/S06_research_wing/S06_09_observation_interior.png)
- [ ] **HR13 · P3** Precision inspection chamber (LB01 and LB04) — *Style cue.* [S06-09 observation interior](../../../assets/references/concept_art/v01/S06_research_wing/S06_09_observation_interior.png)
- [ ] **HR14 · P3** Central Core machinery [S07-01 core anchor](../../../assets/references/concept_art/v01/S07_central_core/S07_01_core_anchor.png) · [S07-13 spine base](../../../assets/references/concept_art/v01/S07_central_core/S07_13_spine_base.png)
- [ ] **HR15 · P3** Core conduit crown [S07-15 conduit crown](../../../assets/references/concept_art/v01/S07_central_core/S07_15_conduit_crown.png)
- [ ] **HR16 · P3** Final gate mechanism [S07-17 gate segmentation](../../../assets/references/concept_art/v01/S07_central_core/S07_17_gate_segmentation.png) · [S07-12 exit unlocked](../../../assets/references/concept_art/v01/S07_central_core/S07_12_exit_unlocked.png)

## Autonomous robots and robot parts

- [ ] **RB01 · P4** Floor cleaning robot — *Idea.* [S02-09 court navigation](../../../assets/references/concept_art/v01/S02_central_atrium/S02_09_court_navigation.png)
- [ ] **RB02 · P4** Cargo delivery robot (TR12 family) — *Idea.* [S03-04 freight reverse](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_04_freight_reverse.png)
- [ ] **RB03 · P4** Maintenance drone — *Idea.* [S03-06 under gantry](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_06_under_gantry.png)
- [ ] **RB04 · P4** Gardening robot (GR23 family) — *Idea.* [S05-16 irrigation valve](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_16_irrigation_valve.png)
- [ ] **RB05 · P4** Inspection robot — *Idea.* [S06-09 observation interior](../../../assets/references/concept_art/v01/S06_research_wing/S06_09_observation_interior.png)
- [ ] **RB06 · P4** Wall-climbing repair robot — *Idea.* [S07-08 gantry underside](../../../assets/references/concept_art/v01/S07_central_core/S07_08_gantry_underside.png)
- [ ] **RB07 · P4** Small wheeled assistant — *Idea.* [S01-12 atrium threshold](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_12_atrium_threshold.png)
- [ ] **RB08 · P4** Robot charging dock (CT11 family) — *Idea.* [S01-13 cradle base](../../../assets/references/concept_art/v01/S01_activation_chamber/S01_13_cradle_base.png)
- [ ] **RB09 · P4** Damaged maintenance robot (PH18 family) — *Idea.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **RB10 · P4** Disassembled robot parts — *Idea.* [S03-13 arm pedestal](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_13_arm_pedestal.png) · [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)

## Clutter and surface details

- [ ] **DT01 · P3** Coffee mug — *Style cue.* [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **DT02 · P3** Maintenance manual — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **DT03 · P3** Clipboard — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **DT04 · P3** Loose papers — *Style cue.* [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **DT05 · P3** Identification card — *Style cue.* [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)
- [ ] **DT06 · P3** Small hand tools — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **DT07 · P3** Tool cases (PH10 family) — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **DT08 · P3** Spare robot fingers — *Style cue.* [S03-13 arm pedestal](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_13_arm_pedestal.png)
- [ ] **DT09 · P3** Replacement joints — *Style cue.* [S03-13 arm pedestal](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_13_arm_pedestal.png)
- [ ] **DT10 · P3** Circuit board — *Style cue.* [S06-17 instrument surface](../../../assets/references/concept_art/v01/S06_research_wing/S06_17_instrument_surface.png)
- [ ] **DT11 · P3** Loose bolts and washers [KIT-14 panel fastening](../../../assets/references/concept_art/v01/master_style/KIT_14_panel_fastening.png)
- [ ] **DT12 · P3** Discarded gloves — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **DT13 · P3** Open equipment drawer — *Style cue.* [S06-06 archive aisle](../../../assets/references/concept_art/v01/S06_research_wing/S06_06_archive_aisle.png)
- [ ] **DT14 · P3** Broken display screen — *Style cue.* [S06-08 evidence active](../../../assets/references/concept_art/v01/S06_research_wing/S06_08_evidence_active.png)
- [ ] **DT15 · P3** Disconnected cable [KIT-17 cable bend](../../../assets/references/concept_art/v01/master_style/KIT_17_cable_bend.png)
- [ ] **DT16 · P3** Coiled hose — *Style cue.* [S05-16 irrigation valve](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_16_irrigation_valve.png)
- [ ] **DT17 · P3** Damaged light fixture — *Style cue.* [KIT-16 lamp diffuser](../../../assets/references/concept_art/v01/master_style/KIT_16_lamp_diffuser.png)
- [ ] **DT18 · P3** Empty component packaging — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **DT19 · P3** Small metal fragments — *Style cue.* [KIT-18 wear sample](../../../assets/references/concept_art/v01/master_style/KIT_18_wear_sample.png)
- [ ] **DT20 · P3** Dust decals [KIT-18 wear sample](../../../assets/references/concept_art/v01/master_style/KIT_18_wear_sample.png)
- [ ] **DT21 · P3** Puddle decals [S05-09 irrigation flowing](../../../assets/references/concept_art/v01/S05_forgotten_gardens/S05_09_irrigation_flowing.png)
- [ ] **DT22 · P3** Scratch and scuff decals [KIT-18 wear sample](../../../assets/references/concept_art/v01/master_style/KIT_18_wear_sample.png)
- [ ] **DT23 · P3** Oil stain decals — *Style cue.* [S03-09 maintenance bay](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_09_maintenance_bay.png)
- [ ] **DT24 · P3** Inspection stickers — *Style cue.* [KIT-11 interface family](../../../assets/references/concept_art/v01/master_style/KIT_11_interface_family.png)
- [ ] **DT25 · P3** Faded floor markings [KIT-18 wear sample](../../../assets/references/concept_art/v01/master_style/KIT_18_wear_sample.png) · [S03-03 crossing profile](../../../assets/references/concept_art/v01/S03_industrial_zone/S03_03_crossing_profile.png)

## Exterior props and landscape

- [ ] **EX01 · P3** Pine trees [S08-16 tree grouping](../../../assets/references/concept_art/v01/S08_exterior/S08_16_tree_grouping.png)
- [ ] **EX02 · P3** Broadleaf trees [S08-09 canopy edge](../../../assets/references/concept_art/v01/S08_exterior/S08_09_canopy_edge.png) · [S08-16 tree grouping](../../../assets/references/concept_art/v01/S08_exterior/S08_16_tree_grouping.png)
- [ ] **EX03 · P3** Distant forest clusters [S08-11 valley plate](../../../assets/references/concept_art/v01/S08_exterior/S08_11_valley_plate.png)
- [ ] **EX04 · P3** Wild grass [S08-15 forest floor](../../../assets/references/concept_art/v01/S08_exterior/S08_15_forest_floor.png)
- [ ] **EX05 · P3** Wildflowers [S08-15 forest floor](../../../assets/references/concept_art/v01/S08_exterior/S08_15_forest_floor.png)
- [ ] **EX06 · P3** Shrubs [S08-09 canopy edge](../../../assets/references/concept_art/v01/S08_exterior/S08_09_canopy_edge.png)
- [ ] **EX07 · P3** Moss-covered rocks [S08-14 rock contact](../../../assets/references/concept_art/v01/S08_exterior/S08_14_rock_contact.png)
- [ ] **EX08 · P3** Large boulders [S08-14 rock contact](../../../assets/references/concept_art/v01/S08_exterior/S08_14_rock_contact.png) · [S08-17 cliff material](../../../assets/references/concept_art/v01/S08_exterior/S08_17_cliff_material.png)
- [ ] **EX09 · P3** Fallen logs — *Style cue.* [S08-15 forest floor](../../../assets/references/concept_art/v01/S08_exterior/S08_15_forest_floor.png)
- [ ] **EX10 · P3** Exposed roots [S08-15 forest floor](../../../assets/references/concept_art/v01/S08_exterior/S08_15_forest_floor.png) · [S08-16 tree grouping](../../../assets/references/concept_art/v01/S08_exterior/S08_16_tree_grouping.png)
- [ ] **EX11 · P3** Gravel clusters [S08-15 forest floor](../../../assets/references/concept_art/v01/S08_exterior/S08_15_forest_floor.png)
- [ ] **EX12 · P3** Outdoor utility box — *Style cue.* [S08-06 exit profile](../../../assets/references/concept_art/v01/S08_exterior/S08_06_exit_profile.png)
- [ ] **EX13 · P3** Exterior drainage grate [S08-13 sill drainage](../../../assets/references/concept_art/v01/S08_exterior/S08_13_sill_drainage.png)
- [ ] **EX14 · P3** Outdoor pathway lights [S08-07 terrace crossing](../../../assets/references/concept_art/v01/S08_exterior/S08_07_terrace_crossing.png)
- [ ] **EX15 · P3** Weathered safety railing (SF01 variant) [S08-07 terrace crossing](../../../assets/references/concept_art/v01/S08_exterior/S08_07_terrace_crossing.png)
- [ ] **EX16 · P3** Exterior ventilation unit — *Style cue.* [EXT-16 industrial eave](../../../assets/references/concept_art/v01/S08_exterior/EXT_16_industrial_eave.png)
- [ ] **EX17 · P3** Rooftop cooling machinery — *Style cue.* [EXT-09 roof survey](../../../assets/references/concept_art/v01/S08_exterior/EXT_09_roof_survey.png)
- [ ] **EX18 · P3** Solar panel assembly — *Style cue.* [EXT-09 roof survey](../../../assets/references/concept_art/v01/S08_exterior/EXT_09_roof_survey.png)
- [ ] **EX19 · P3** Exterior maintenance bridge — *Style cue.* [EXT-17 transit step](../../../assets/references/concept_art/v01/S08_exterior/EXT_17_transit_step.png)
- [ ] **EX20 · P3** Outdoor service vehicle — *Style cue.* [EXT-16 industrial eave](../../../assets/references/concept_art/v01/S08_exterior/EXT_16_industrial_eave.png)
