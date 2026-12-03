# 06 · First walk from cradle to overlook

**Reversible layout V01** — One mounted world, one input, one opening, one view. This is a construction test. Place all dimensions in a single layout description so widening a bend or moving a sightline does not require editing unrelated camera and collision constants.

## Plan

North is −Z, east is +X. Coordinates are game units. Y = 0 is the finished walking surface throughout. Diagram is schematic, the interval table governs. C is the console, P the cradle, S spawn, D the opening and E the endpoint.

```text
                        −Z ↑
                    far galleries
                          ║ tower (13,−48)
                    ══════╬══ bridge below
               x4                      x16
 z −28          ┌───── framed screen ───┐
                │         E             │
                │      overlook         │
 z −20          └──────┐     ┌──────────┘
                       │  ↑  │  x8…12
                       │     │
 z −14      ┌──────────┘     │
            │   →     →   ↗  │
 z −10      │    ┌───────────┘
            │ ↑  │    opaque return
 z  −6  ┌───┴─D──┴───┐
        │  C         │
        │     ↑      │
        │     S   P  │
        │  camera    │
 z  +6  └────────────┘
       x−6          x6
```

| Clear floor or object | X interval | Z interval | Vertical extent and role |
|---|---|---|---|
| S01, 12 × 12 | −6…6 | −6…6 | 4 clear. Recess lights. South wall leaves 0.6 behind reset eye. |
| Cradle | 2…5 | 0…2 | Y 0…2.5. West face toward spawn, offset from boom. Solid block with surface marks only. |
| Console | −3.5…−2.5 | −4.75…−4 | Y 0…1.6. Screen faces +Z. Keep left approach open. |
| Door at north wall | −1.5…1.5 | centered −6 | Clear Y 0…4, no sill. Solid jambs on either side. |
| Near leg, 4 × 4 | −2…2 | −10…−6 | 4 clear. Face a softly lit blank turning wall. |
| Cross passage, 14 × 4 | −2…12 | −14…−10 | 4 clear. Turn right, then left. Continuous ceiling. |
| Far leg, 4 × 6 | 8…12 | −20…−14 | 4 clear. A narrow tower fragment becomes visible here. |
| S02, 12 × 8 | 4…16 | −28…−20 | Open up to the roof. Side wings backed by a solid south wall outside the 4-wide entry. |
| Endpoint zone | 8…12 | −26…−24 | Feet on deck, no button. First entry changes objective once. Leave exploration and return available. |

### Section along the bent centerline

```text
 Y +24                              ┌──── opaque truss roof ──────┐
   +20                              │                ╔══╗         │
    +8                              │ upper bays     ║  ║         │
    +6                              │       screen   ║  ║         │
    +4  ┌──────────┬────────────────┘         │      ║  ║         │
     0  │ P  S  C  D   two turns      E       │      ║  ║         │
        └──────────┴──────────────────────────┘      ║  ║         │
    −8                               │    bridge ════╣  ║         │
   −20                               │               ╚══╝         │
   −24                               └──── closed lower plant ─────┘
               S01        link        balcony       S02 volume
```

## Build from the inside out

1. **Spawn and reset.** Feet (0,0,1), yaw π, looking −Z. Initial camera (0,3,5.4), target (0,0.8,1). The cradle sits beside Rave so the camera never starts inside machinery. Leave the central lane empty. Use a warm standby strip on the left console and a matching seam on the door. Check that the console reads on portrait screens after a small look turn. Move it inward if necessary without reducing the door width.
2. **Approach.** Prompt anchor (−3,0.9,−3.9), radius 1.8 in 3D. At (−3,0,−3) distance ≈ 1.27. At spawn it is out of range. Use “[T] Open access door” and the existing touch equivalent. One activation changes the indicator shape, gives a short cue and starts the slide. No clue hunt or modal.
3. **Door.** Leaf centers start at X ±0.75, Y 2, Z −6. Each is 1.5 × 4 × 0.20. Move outward along ±X by 1.60 over a trial 0.9 s, ending at ±2.35. Inner edges finish at ±1.60 behind jambs. Reserve cavities to |X| 3.25, with solid front and back jamb skins around the travel plane. Use wall returns to close the 0.5 shoulders between opening and passage. Put header above Y 4. Avoid a second wall across the opening. Keep one full blocker until both leaves clear |X| 1.5, then remove it once. Ray targets track the actual moving leaves. A brief conservative delay while partly open is intentional. Hold open until reset.
4. **Link.** Follow (0,−6) → (0,−12) → (10,−12) → (10,−20) in X,Z. The 24-unit centerline trades a short walk for two occluding returns. A sightline from the door would have to stay at X ≤ 2 at Z −10 and reach X ≥ 8 by Z −14, impossible from the opening. Light the right wall return, then wash the last ceiling with cool reflected light. No additional doors. Test shortening the lateral stretch if the turns feel slow.
5. **Reveal.** Use an enclosed 48 × 48 plan at X −14…34, Z −68…−20, Y −24…24. Cut the south wall for the approach. Center the tower at (13,0,−48), with 6 × 40 × 6 extents. Run a bridge at Y −8 from the west wall to the tower's west face near Z −48. Set back repeating galleries on the far wall. Use a closed roof and lower basin. The first sliver should expand into readable foreground rail, middle bridge and distant bays. Keep the tower slightly right of Rave and clear of the HUD. Trial fog near 18 and far 75 against the default 16/42. Aim shadows at the route. Do not light the entire void with shadow casters.
6. **Endpoint.** Let the player look up and down. No forced cinematic or teleport. A quiet “Atrium reached” objective suffices. Keep the route back visible. If the normal downward camera angle hides the upper volume, lower the tower collar or adjust lighting first. Compare the view after a deliberate upward orbit.

## Collision and recovery map

- Build the union of the five walking rectangles. Adjacent edges meet exactly. Generate wall runs only along exposed boundaries, subtract the door and passage openings, and close all outside corners. Make the floor slabs contiguous with tops at 0. Use 0.25 walls and decks, 0.5 balcony deck. Set world baseFloorY to −30 so there is no invisible floor across the void. Use non-overlapping ceiling plates above the three legs and room.
- Register solid slabs, walls, ceiling, jambs, leaf blocker, console, cradle, rail assemblies, tower, bridge, backing masses and enclosure in `src/worlds/worldState.js`. Match all opaque camera faces with actual mesh entries, including undersides, moving leaves and the rear wall. Never use one filled bounding box for a hollow room. Test the single-ray minimum distance. If needed, use a facility-only post-follow clearance correction via the existing camera hook, including near-plane corner checks. Check showcase mode separately.
- Guard the north edge at Z −28 and sides X 4 and 16 for the full balcony depth. Join the two south wall returns at Z −20 to the entry. Use 0.20-thick framed transparent screens from deck to Y 6 with a visible 1.1 rail integrated into the same barrier. Place thickness outward. No separate low support box to mantle. Keep the pane out of opaque camera tests if looking through it is intentional. Test at rail contact looking back toward Rave. Avoid layered glass in greybox, show posts and top edge with a faint single pane.
- Test legal player centers against the inset union, allowing the radius through shared seams. Use grounded fallback only as recovery, never as a substitute for barriers. On Y < −1 or confirmed escape beyond the floor outline, invoke the normal player/camera reset path once, clear transient motion and preserve earned door access. Explicit Reset instead restores the closed start and clears endpoint state. Do not reseal around the player.
- **Accept after testing** when a novice can follow the light, use either input, cross both ways without snagging, and see the tower only after the turn. Attempt double jump plus dash from atop each prop, mantle against every barrier, reverse through the frame and orbit in corners. Repair any escape, camera penetration, premature vista or blank background before dressing.
