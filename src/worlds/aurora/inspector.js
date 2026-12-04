import { AURORA_AREAS, AURORA_LAYERS } from './config.js';

const STYLE_ID = 'aurora-inspector-style';

const INSPECTOR_CSS = `
#aurora-inspector {
  position: fixed;
  top: 62px;
  right: max(12px, env(safe-area-inset-right));
  width: min(304px, calc(100vw - 24px));
  max-height: calc(100vh - 88px);
  overflow-y: auto;
  background: rgba(15, 23, 34, 0.90);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(56, 189, 248, 0.35);
  border-radius: 12px;
  color: #e2e8f0;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 12px;
  z-index: 30;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
}
body.menu-open #aurora-inspector { display: none; }
#aurora-inspector.collapsed .aurora-insp-body { display: none; }
.aurora-insp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 12px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #38bdf8;
}
.aurora-insp-toggle {
  background: rgba(56, 189, 248, 0.16);
  color: #e0f2fe;
  border: 1px solid rgba(56, 189, 248, 0.4);
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 11px;
  cursor: pointer;
}
.aurora-insp-body {
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.aurora-insp-section-title {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #94a3b8;
  margin-bottom: 4px;
}
.aurora-mode-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.aurora-btn {
  background: rgba(30, 41, 59, 0.85);
  color: #cbd5e1;
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 7px;
  padding: 6px 8px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  text-align: center;
  transition: background 0.15s, border-color 0.15s;
}
.aurora-btn:hover { border-color: rgba(56, 189, 248, 0.65); color: #fff; }
.aurora-btn.active {
  background: rgba(14, 165, 233, 0.26);
  border-color: #38bdf8;
  color: #fff;
}
.aurora-btn-accent {
  background: rgba(245, 158, 11, 0.2);
  border-color: rgba(245, 158, 11, 0.55);
  color: #fde68a;
}
.aurora-layer-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 8px;
}
.aurora-layer-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  cursor: pointer;
  user-select: none;
}
.aurora-layer-item input { accent-color: #38bdf8; margin: 0; }
.aurora-area-grid {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.aurora-area-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  padding: 5px 8px;
}
.aurora-area-tag {
  font-size: 10px;
  color: #94a3b8;
  font-weight: 700;
}
`;

export function createAuroraInspector(callbacks) {
  let styleEl = document.getElementById(STYLE_ID);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    styleEl.textContent = INSPECTOR_CSS;
    document.head.appendChild(styleEl);
  }

  const root = document.createElement('aside');
  root.id = 'aurora-inspector';
  root.setAttribute('aria-label', 'Project Aurora Viewer & Cutaway');

  let currentMode = 'explore';
  let currentAreaId = 'activation_chamber';

  root.innerHTML = `
    <div class="aurora-insp-head">
      <span>PROJECT AURORA // INSPECTOR</span>
      <button type="button" class="aurora-insp-toggle" data-toggle>Hide</button>
    </div>
    <div class="aurora-insp-body">
      <div>
        <div class="aurora-insp-section-title">View Mode (Tab)</div>
        <div class="aurora-mode-row">
          <button type="button" class="aurora-btn active" data-mode="explore">Explore (Rave)</button>
          <button type="button" class="aurora-btn" data-mode="orbit">Free Orbit</button>
        </div>
      </div>

      <label class="aurora-layer-item" style="padding: 2px 0;">
        <input type="checkbox" data-autocutaway checked />
        <span>Auto-Cutaway Floors Above Rave</span>
      </label>

      <div>
        <div class="aurora-insp-section-title">Cutaway Layers</div>
        <div class="aurora-layer-grid" data-layers></div>
      </div>

      <div>
        <div class="aurora-insp-section-title">Interactive Doors</div>
        <div class="aurora-mode-row">
          <button type="button" class="aurora-btn" data-doors="open">Open All</button>
          <button type="button" class="aurora-btn" data-doors="close">Close All</button>
        </div>
      </div>

      <div>
        <div class="aurora-insp-section-title">Check Each Area</div>
        <div class="aurora-area-grid" data-areas></div>
      </div>

      <button type="button" class="aurora-btn aurora-btn-accent" data-teleport>Move Rave to Selected Area</button>
    </div>
  `;

  const layerWrap = root.querySelector('[data-layers]');
  const layerCheckboxes = new Map();
  for (const layer of AURORA_LAYERS) {
    const label = document.createElement('label');
    label.className = 'aurora-layer-item';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = true;
    cb.addEventListener('change', () => {
      callbacks.onToggleLayer?.(layer.id, cb.checked);
    });
    label.append(cb, document.createTextNode(layer.label));
    layerWrap.appendChild(label);
    layerCheckboxes.set(layer.id, cb);
  }

  const autoCutCb = root.querySelector('[data-autocutaway]');
  autoCutCb.addEventListener('change', () => {
    callbacks.onAutoCutawayChange?.(autoCutCb.checked);
  });

  const areaWrap = root.querySelector('[data-areas]');
  const areaButtons = new Map();
  for (const area of AURORA_AREAS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aurora-btn aurora-area-btn';
    btn.innerHTML = `<span>${area.name}</span><span class="aurora-area-tag">${area.floor}</span>`;
    btn.addEventListener('click', () => {
      setSelectedArea(area.id);
      callbacks.onFocusArea?.(area);
    });
    areaWrap.appendChild(btn);
    areaButtons.set(area.id, btn);
  }

  const toggleBtn = root.querySelector('[data-toggle]');
  toggleBtn.addEventListener('click', () => {
    const collapsed = root.classList.toggle('collapsed');
    toggleBtn.textContent = collapsed ? 'Show' : 'Hide';
  });

  const modeBtns = Array.from(root.querySelectorAll('[data-mode]'));
  for (const btn of modeBtns) {
    btn.addEventListener('click', () => {
      setMode(btn.dataset.mode);
      callbacks.onModeChange?.(btn.dataset.mode);
    });
  }

  root.querySelector('[data-doors="open"]').addEventListener('click', () => callbacks.onSetAllDoors?.(true));
  root.querySelector('[data-doors="close"]').addEventListener('click', () => callbacks.onSetAllDoors?.(false));
  root.querySelector('[data-teleport]').addEventListener('click', () => {
    const area = AURORA_AREAS.find((a) => a.id === currentAreaId) || AURORA_AREAS[0];
    callbacks.onTeleportRave?.(area);
  });

  function setMode(mode) {
    currentMode = mode;
    for (const btn of modeBtns) {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    }
  }

  function setSelectedArea(areaId) {
    currentAreaId = areaId;
    for (const [id, btn] of areaButtons) {
      btn.classList.toggle('active', id === areaId);
    }
  }

  function syncLayers(visibilityMap) {
    for (const [id, cb] of layerCheckboxes) {
      if (Object.hasOwn(visibilityMap, id)) {
        cb.checked = Boolean(visibilityMap[id]);
      }
    }
  }

  function setAutoCutaway(enabled) {
    autoCutCb.checked = Boolean(enabled);
  }

  function onKeyDown(e) {
    if (e.code === 'Tab' && !document.body.classList.contains('menu-open')) {
      e.preventDefault();
      const next = currentMode === 'explore' ? 'orbit' : 'explore';
      setMode(next);
      callbacks.onModeChange?.(next);
    }
  }

  window.addEventListener('keydown', onKeyDown);
  document.body.appendChild(root);
  setSelectedArea(currentAreaId);

  return {
    setMode,
    setSelectedArea,
    syncLayers,
    setAutoCutaway,
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      root.remove();
      document.getElementById(STYLE_ID)?.remove();
    },
  };
}
