import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');

function listFiles(dir, ext) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFiles(full, ext));
    } else if (!ext || entry.name.endsWith(ext)) {
      out.push(full);
    }
  }
  return out;
}

function toRel(filePath) {
  return path.relative(ROOT, filePath).replaceAll('\\', '/');
}

function parseModuleRelations(source) {
  const imports = [];
  const exports = new Set();

  // Strip comments and string-only false positives minimally while preserving import/export lines
  const clean = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');

  const importRe = /(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  for (const m of clean.matchAll(importRe)) {
    const spec = m[1];
    const stmt = m[0];
    const namedMatch = stmt.match(/\{([\s\S]*?)\}/);
    const names = [];
    if (namedMatch) {
      for (const part of namedMatch[1].split(',')) {
        const trimmed = part.trim();
        if (!trimmed) continue;
        const [orig, alias] = trimmed.split(/\s+as\s+/).map((s) => s.trim());
        names.push({ orig, local: alias || orig });
      }
    }
    const isReexport = stmt.startsWith('export');
    if (isReexport) {
      for (const n of names) exports.add(n.local);
    }
    imports.push({ spec, names, isReexport });
  }

  for (const m of clean.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/g)) {
    exports.add(m[1]);
  }
  for (const m of clean.matchAll(/export\s*\{([^}]*)\}(?!\s*from)/g)) {
    for (const part of m[1].split(',')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const [orig, alias] = trimmed.split(/\s+as\s+/).map((s) => s.trim());
      exports.add(alias || orig);
    }
  }

  return { imports, exports };
}

test('all JS module imports resolve, export symbols exist, and module graph is acyclic', () => {
  const jsFiles = listFiles(SRC_DIR, '.js');
  const graph = new Map();
  const exportMap = new Map();

  for (const file of jsFiles) {
    const rel = toRel(file);
    const source = fs.readFileSync(file, 'utf8');
    const relData = parseModuleRelations(source);
    graph.set(rel, relData);
    exportMap.set(rel, relData.exports);
  }

  // Resolve transitive re-exports so barrel modules expose re-exported symbols cleanly
  let changed = true;
  while (changed) {
    changed = false;
    for (const [file, data] of graph) {
      for (const imp of data.imports) {
        if (!imp.isReexport || !imp.spec.startsWith('.')) continue;
        const target = toRel(path.resolve(ROOT, path.dirname(file), imp.spec));
        const targetExports = exportMap.get(target);
        assert.ok(targetExports, `Missing re-export target ${target} referenced by ${file}`);
        for (const n of imp.names) {
          assert.ok(targetExports.has(n.orig), `${file} re-exports missing symbol "${n.orig}" from ${target}`);
          if (!exportMap.get(file).has(n.local)) {
            exportMap.get(file).add(n.local);
            changed = true;
          }
        }
      }
    }
  }

  // Verify every relative import resolves to a file and exported symbol
  const adj = new Map();
  for (const [file, data] of graph) {
    const deps = [];
    for (const imp of data.imports) {
      if (!imp.spec.startsWith('.')) continue;
      const target = toRel(path.resolve(ROOT, path.dirname(file), imp.spec));
      assert.ok(exportMap.has(target), `${file} imports missing module ${target}`);
      deps.push(target);
      for (const n of imp.names) {
        assert.ok(
          exportMap.get(target).has(n.orig),
          `${file} imports missing symbol "${n.orig}" from ${target}`
        );
      }
    }
    adj.set(file, deps);
  }

  // Cycle detection
  const visited = new Set();
  const visiting = new Set();
  function dfs(node, trail) {
    if (visiting.has(node)) {
      const cycle = [...trail.slice(trail.indexOf(node)), node].join(' -> ');
      assert.fail(`Circular module dependency detected: ${cycle}`);
    }
    if (visited.has(node)) return;
    visiting.add(node);
    for (const dep of adj.get(node) || []) {
      dfs(dep, [...trail, node]);
    }
    visiting.delete(node);
    visited.add(node);
  }
  for (const file of adj.keys()) {
    dfs(file, []);
  }
});

test('public player API preserves all expected exports and CSS imports resolve', () => {
  const playerSrc = fs.readFileSync(path.join(SRC_DIR, 'player.js'), 'utf8');
  const { exports } = parseModuleRelations(playerSrc);
  const expectedMinimumExports = [
    'GRAVITY', 'PLAYER_RADIUS', 'PLAYER_HEIGHT', 'MAX_STEP_HEIGHT',
    'getSupportHeight', 'resolveHorizontalCollisions', 'resolveDynamicObjectCollisions',
    'updateDynamicObjects', 'loadRave', 'resetPlayer', 'updatePlayer',
    'getRave', 'getAnimStateLabel', 'isHoldingObject', 'isAimingSlingshot',
    'getThrowPower', 'isPlayerGrounded', 'getCameraShakeOffset',
    'triggerWave', 'triggerVictory', 'triggerPunch', 'triggerSpinKick',
    'triggerGroundSlam', 'setGuard', 'setCombatObserver', 'triggerJump', 'triggerDash', 'triggerDodgeRoll',
    'launchPlayer', 'setThrowObserver', 'clearHeldObject', 'detachHeldObject',
    'releaseSlingshotThrow', 'triggerInteractOrThrow', 'startSlingshotAim',
    'updateSlingshotDrag', 'adjustAimPitch', 'cancelSlingshotAim', 'updateTrajectoryArc',
  ];
  for (const sym of expectedMinimumExports) {
    assert.ok(exports.has(sym), `src/player.js missing expected export "${sym}"`);
  }

  const styleCss = fs.readFileSync(path.join(SRC_DIR, 'style.css'), 'utf8');
  const cssImports = [...styleCss.matchAll(/@import\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
  assert.ok(cssImports.length >= 6, 'src/style.css should import ordered sections from src/styles/');
  for (const rawSpec of cssImports) {
    const cleanSpec = rawSpec.split('?')[0];
    const target = path.resolve(SRC_DIR, cleanSpec);
    assert.ok(fs.existsSync(target), `src/style.css imports missing stylesheet: ${rawSpec}`);
  }
});

test('asset kit paths, cache-busting query params, and doc paths comply with AGENTS.md', () => {
  const assetPathsSrc = fs.readFileSync(path.join(SRC_DIR, 'worlds', 'assetPaths.js'), 'utf8');
  for (const m of assetPathsSrc.matchAll(/['"](\.\/assets\/kits\/[^'"]+)['"]/g)) {
    const dir = path.resolve(ROOT, m[1]);
    assert.ok(fs.existsSync(dir), `ASSET_KITS directory missing: ${m[1]}`);
  }

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(indexHtml, /\.\/src\/style\.css\?v=\d+/, 'index.html must cache-bust style.css');
  assert.match(indexHtml, /\.\/src\/game\.js\?v=\d+/, 'index.html must cache-bust game.js');

  const modelJs = fs.readFileSync(path.join(SRC_DIR, 'player', 'model.js'), 'utf8');
  assert.match(modelJs, /\.\/assets\/models\/Rave_Rebuilt_V1\.glb\?v=\d+/, 'model.js must cache-bust Rave_Rebuilt_V1.glb');

  // Verify no machine-specific paths in markdown docs (except negative example rule line in AGENTS.md)
  const mdFiles = [
    path.join(ROOT, 'AGENTS.md'),
    path.join(ROOT, 'README.md'),
    ...listFiles(path.join(ROOT, 'docs'), '.md'),
  ];
  for (const md of mdFiles) {
    const rel = toRel(md);
    const lines = fs.readFileSync(md, 'utf8').split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (rel === 'AGENTS.md' && line.includes('Documentation Paths')) return;
      assert.ok(
        !/([A-Za-z]:\\|\/Users\/|file:\/\/\/)/.test(line),
        `Forbidden absolute path in ${rel}:${idx + 1}: ${line}`
      );
    });
  }
});

test('Skybound and Catapult data configs are structurally valid', async () => {
  const { LAYOUTS } = await import('../src/minigames/catapult/layouts.js');
  assert.equal(LAYOUTS.length, 3, 'Catapult should have 3 authored layouts');
  for (const layout of LAYOUTS) {
    assert.ok(layout.targets.length > 0, `${layout.name} must define targets`);
    for (const t of layout.targets) {
      assert.ok(t.id && Number.isFinite(t.x) && Number.isFinite(t.y) && Number.isFinite(t.z));
    }
  }

  const skyConfig = await import('../src/minigames/skybound/config.js');
  assert.equal(skyConfig.CHECKPOINT_DEFS.length, 5, 'Skybound should have 5 sequential checkpoints');
  skyConfig.CHECKPOINT_DEFS.forEach((cp, idx) => {
    assert.equal(cp.index, idx + 1, 'Skybound checkpoints must be sequentially indexed 1..5');
  });

  const odConfig = await import('../src/minigames/overdrive/config.js');
  assert.ok(odConfig.COURSE_ELEMENTS.length > 20, 'Overdrive should define an authored course');
  for (const el of odConfig.COURSE_ELEMENTS) {
    assert.ok(el.z < 0 && el.z > -odConfig.COURSE_LENGTH, `Overdrive element z=${el.z} out of bounds`);
    if (el.type === 'gap') {
      assert.ok(Array.isArray(el.lanes) && el.lanes.length > 0);
      for (const l of el.lanes) assert.ok(l >= 0 && l <= 2);
    } else {
      assert.ok(el.lane >= 0 && el.lane <= 2, `Invalid Overdrive lane ${el.lane}`);
    }
  }

  const deConfig = await import('../src/minigames/deadeye/config.js');
  assert.ok(deConfig.TARGET_SLOTS.length >= 8, 'Deadeye should define target gallery slots');
  assert.equal(deConfig.MAX_AMMO, 20, 'Deadeye should have 20 shots per round');
  assert.ok(deConfig.CHAMBER.maxZ >= 17.5, 'Deadeye firing bay rear wall must leave room for spawn camera');
  for (const slot of deConfig.TARGET_SLOTS) {
    assert.ok(slot.id && Number.isFinite(slot.x) && Number.isFinite(slot.y) && Number.isFinite(slot.z));
    assert.ok(slot.z < deConfig.CHAMBER.bayMinZ && slot.z > deConfig.CHAMBER.minZ);
  }

  const rpConfig = await import('../src/minigames/rampage/config.js');
  assert.equal(rpConfig.TARGET_DEFS.length, 24, 'Rampage should define 24 authored destructible targets');
  assert.ok(rpConfig.WALL_SEGMENTS.length >= 2, 'Rampage should define interior partition bulkheads');
  assert.ok(rpConfig.THROWABLE_SPAWNS.length >= 4, 'Rampage should define throwable scrap spawns');
  const seenRampageIds = new Set();
  for (const t of rpConfig.TARGET_DEFS) {
    assert.ok(t.id && !seenRampageIds.has(t.id), `Duplicate or missing Rampage target id: ${t.id}`);
    seenRampageIds.add(t.id);
    assert.ok(t.x > rpConfig.ARENA.minX && t.x < rpConfig.ARENA.maxX);
    assert.ok(t.z > rpConfig.ARENA.minZ && t.z < rpConfig.ARENA.maxZ);
  }
});
