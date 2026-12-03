# Rave Explorer

A 3D character pipeline and interactive browser adventure featuring **Rave**, built for **Robogames 2027** with **Blender 5.0** and **Three.js** (`v0.170.0`). Currently transitioning from the playable Central Hub & mini-games prototype into a story-driven sci-fi facility exploration game.

## Quick Start

Serve the repository over a local HTTP server (required for ES modules and `.glb`/`.gltf` assets):

```bash
python -m http.server 8080
# or: npx serve .
```

- Main game: `http://localhost:8080`
- Character preview routes (Practice Arena): `/rebuilt/`, `/shape-test/`, `/texture-test/`, `/low-poly/`

## Verification

```bash
node --test tests/module-integrity.test.mjs
python tests/e2e-browser.py
```

## Project Layout

- `src/` — Browser runtime modules (see [docs/spec/runtime-architecture.md](docs/spec/runtime-architecture.md))
- `tests/` — Static module/asset integrity checks and headless Chromium E2E suite
- `assets/` — Blender sources, runtime GLBs, curated kits, and references (see [assets/README.md](assets/README.md))
- `docs/` — Technical specs, storyline production docs, character rebuild notes, and mini-game designs (see [docs/README.md](docs/README.md))
- `AGENTS.md` — Binding rules and workflow conventions for AI agents and contributors
