# Main Menu & Presentation Transition Plan (Archived)

> **Status:** Archived — completed on 2 December 2026 (Phase 4 in `docs/worksummary.md` and `docs/rave-explorer-design/tasklist.md`). Retained for historical context.

Before adding storyline, custom 3D assets, or audio, the biggest jump in quality comes from **how the game introduces itself and frames the player's controls and worlds**. At the time of this plan, [index.html](../../index.html) and [src/game.js](../../src/game.js) dropped the player straight into the Hub with a debug-style state readout (`#anim-state`) and raw corner buttons (`#actions` + `#world-select`).

Here is a 4-stage presentation plan to turn the prototype into a cohesive, game-ready experience:

---

### Stage 1: Title & Main Menu (First Impression)

Replace the immediate drop-in boot with a proper **Main Menu** layered over a live 3D backdrop (Rave idling/waving in the Hub atrium with a slow orbit camera):

- **Primary CTA**: **Play / Enter Central Hub** (jumps straight into the main adventure).
- **Visual World Selector** (replaces the raw `#world-select` dropdown in [index.html](../../index.html)):
  - **Central Hub** — Main game area with the mini-game portals and token progression.
  - **Practice Arena (Tutorial)** — Repurposed from `arena` (`Arena Prototype`) as a guided control-practice space.
  - **Scrapyard Oasis** — Kept from `outpost` as a free-roam showcase/sandbox world.
  - **Sci-Fi Playground (`scifi`)** — Retire/hide from the player-facing menu so only cohesive, attractive environments are presented.
- **Rave Status & Token Summary**: Display collected tokens (from [src/minigames/progress.js](../../src/minigames/progress.js)) as visual badges/slots rather than plain text.
- **Quick Menu Actions**: Include **Wave / Emote** preview, **Controls**, and **Reset** cleanly inside the menu/pause flow instead of floating permanently in the bottom-right corner.

---

### Stage 2: Declutter the HUD & Upgrade Control Symbols

Right now, `#hud` looks like a developer telemetry box (`State: Idle`, `Carried: 0`, `Deposited: 0 / 5`), and `#controls-modal` in [src/styles/controls.css](../../src/styles/controls.css) is a dense text grid.

- **Minimalist Gameplay HUD**:
  - Remove the raw `State:` label from normal gameplay (or move it behind an optional debug toggle).
  - Replace the top-left panel with a compact **Objective + Token/Progress pill** and a **top-right icon bar** (Menu/Pause, Controls, Wave Emote, Reset).
- **Attractive Control Symbols**:
  - Replace plain `<kbd>` text lines with **grouped visual keycards** (Movement, Traversal, Combat, Carry/Slingshot, Interact) featuring styled keycaps and clean SVG icons for mouse clicks, scroll, and touch gestures.
  - Show **context-relevant controls first** (using `controlsHint` / `touchHint` from [src/minigames/registry.js](../../src/minigames/registry.js)) so players aren't overwhelmed by all 12 bindings at once.
  - Keep lightweight **contextual action pills** near the bottom-center (e.g., `[T] Interact`, `[G] Grab`, `[R-Click] Aim`).

---

### Stage 3: Turn `Arena Prototype` into a Guided Tutorial

Repurpose [src/worlds/arena/world.js](../../src/worlds/arena/world.js) from a generic core-collection prototype into the **Practice Arena**:

- **5 Bite-Sized Training Stations** using the existing pads, crates, and beacon:
  1. **Move & Jump / Double-Jump** (reach the first elevated deck)
  2. **Dash & Mantle** (cross the gap to a floating pad)
  3. **Grab & Slingshot Throw** (pick up a throwable cube and launch it)
  4. **Combat** (land a Punch, Spin Kick, or Ground Slam on practice crates)
  5. **Beacon Deposit** (bring an Energy Core to the central beacon)
- **Live Tutorial Checklist**: A small HUD checklist ticks off each skill as you perform it, ending with a **"Training Complete — Enter Central Hub"** prompt.

---

### Stage 4: Unified Visual Polish & Flow (Before Story & Audio)

- **Styled Loading Screen**: Upgrade `#loading` in [index.html](../../index.html) into a branded splash card with a progress bar that fades into the Main Menu once `Rave_Rigged.glb` finishes loading.
- **Unified Pause / World Switcher (`Esc`)**: Pressing `Esc` in any world opens a consistent overlay to Resume, Retry/Reset, open Controls, switch worlds, or return to the Main Menu—eliminating the need for permanent dropdowns on screen.
- **Consistent UI Theme**: Standardize typography, button hierarchy, spacing, and district accent colors across the Main Menu, Hub Kiosk, Portal modals, and Result screens so the interface feels intentional rather than ad-hoc.

---

### Recommended Order of Execution

1. **Main Menu + Loading Screen + Unified Pause/World Switcher** (immediately fixes the first impression and removes the raw `#actions` bar).
2. **HUD & Visual Control Symbols Overhaul** (replaces debug stats and text-heavy controls with clean icon cards).
3. **Arena → Guided Tutorial** (gives new players a structured place to learn Rave's movement and combat).
