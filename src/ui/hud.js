const hudWorldNameEl   = document.getElementById('hud-world-name');
const animStateEl      = document.getElementById('anim-state');
const statLabel1El     = document.getElementById('stat-label-1');
const statLabel2El     = document.getElementById('stat-label-2');
const carriedCountEl   = document.getElementById('carried-count');
const coreCountEl      = document.getElementById('core-count');
const objectiveEl      = document.getElementById('objective');
const tutorialPanelEl  = document.getElementById('tutorial-panel');
const tutorialProgressEl = document.getElementById('tutorial-progress');
const tutorialListEl   = document.getElementById('tutorial-list');
const victoryBannerEl  = document.getElementById('victory-banner');
const aimReticleEl     = document.getElementById('aim-reticle');
const aimChargeFillEl  = document.getElementById('aim-charge-fill');
const countdownOverlayEl = document.getElementById('countdown-overlay');
const countdownNumberEl  = document.getElementById('countdown-number');
const countdownSubtextEl = document.getElementById('countdown-subtext');
const interactPromptEl = document.getElementById('interact-prompt');
const toastEl          = document.getElementById('toast');
const terminalModalEl  = document.getElementById('terminal-modal');
const doorStatusBadge  = document.getElementById('terminal-door-status');
const btnCloseTerminal = document.getElementById('btn-close-terminal');
const btnTerminalClose = document.getElementById('btn-terminal-close');
const btnTerminalDoor  = document.getElementById('btn-terminal-door');
const btnMenu          = document.getElementById('btn-menu');
const btnWave          = document.getElementById('btn-wave');
const btnReset         = document.getElementById('btn-reset');
const btnResetLabel    = document.getElementById('btn-reset-label');
const loadingEl        = document.getElementById('loading');
const loadingTextEl    = document.getElementById('loading-text');
const loadingBarFillEl = document.getElementById('loading-bar-fill');
let toastTimer = 0;
let onTerminalDoorToggle = null;

export const hud = {
  setAnimState(label) {
    if (animStateEl && animStateEl.textContent !== label) {
      animStateEl.textContent = label;
    }
  },

  setStats({ carried, cores, carriedLabel, coresLabel, objective, victory = false }) {
    if (statLabel1El) {
      statLabel1El.textContent = carriedLabel ?? 'Carried:';
      statLabel1El.parentElement.hidden = carriedLabel === '';
    }
    if (statLabel2El) {
      statLabel2El.textContent = coresLabel ?? 'Deposited:';
      statLabel2El.parentElement.hidden = coresLabel === '' && cores === '';
    }
    if (carriedCountEl && carried !== undefined) {
      carriedCountEl.textContent = `${carried}`;
    }
    if (coreCountEl && cores !== undefined) {
      coreCountEl.textContent = `${cores}`;
    }
    if (objectiveEl && objective !== undefined) {
      objectiveEl.textContent = objective;
    }
    if (victoryBannerEl) {
      victoryBannerEl.classList.toggle('hidden', !victory);
    }
  },

  setAimReticle(visible, chargeRatio = 0) {
    if (!aimReticleEl) return;
    aimReticleEl.classList.toggle('hidden', !visible);
    if (aimChargeFillEl) {
      aimChargeFillEl.style.width = `${Math.round(chargeRatio * 100)}%`;
    }
  },

  showCountdown(text, subtext = '', isGo = false) {
    if (!countdownOverlayEl || !countdownNumberEl) return;
    countdownOverlayEl.classList.remove('hidden');
    countdownNumberEl.textContent = text;
    countdownNumberEl.classList.toggle('go', isGo);
    countdownNumberEl.style.animation = 'none';
    countdownNumberEl.offsetHeight; // trigger reflow
    countdownNumberEl.style.animation = '';
    if (countdownSubtextEl) {
      if (subtext) {
        countdownSubtextEl.textContent = subtext;
        countdownSubtextEl.classList.remove('hidden');
      } else {
        countdownSubtextEl.classList.add('hidden');
      }
    }
  },

  hideCountdown() {
    if (countdownOverlayEl) {
      countdownOverlayEl.classList.add('hidden');
    }
  },

  setInteractPrompt(label) {
    if (!interactPromptEl) return;
    if (label) {
      const prompt = document.body.classList.contains('touch-ui') ? label.replace(/^\[T\]/, 'Use ·') : label;
      if (interactPromptEl.textContent !== prompt) interactPromptEl.textContent = prompt;
      interactPromptEl.classList.remove('hidden');
    } else {
      interactPromptEl.classList.add('hidden');
    }
  },

  showToast(msg, duration = 3.5) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    toastTimer = duration;
  },

  hideToast() {
    toastTimer = 0;
    if (toastEl) toastEl.classList.add('hidden');
  },

  updateToast(dt) {
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) {
        toastTimer = 0;
        if (toastEl) toastEl.classList.add('hidden');
      }
    }
  },

  setDoorStatus(open) {
    if (!doorStatusBadge) return;
    doorStatusBadge.textContent = open ? 'OPEN' : 'LOCKED / CLOSED';
    doorStatusBadge.style.color = open ? '#22d3ee' : '#fbbf24';
  },

  openTerminalModal(doorToggleHandler = null) {
    onTerminalDoorToggle = doorToggleHandler;
    if (terminalModalEl) terminalModalEl.classList.remove('hidden');
  },

  closeTerminalModal() {
    if (terminalModalEl) terminalModalEl.classList.add('hidden');
  },

  isTerminalModalOpen() {
    return terminalModalEl && !terminalModalEl.classList.contains('hidden');
  },

  setWorldSelection(worldId, resetButtonLabel, worldName) {
    if (hudWorldNameEl && (worldName || worldId)) {
      hudWorldNameEl.textContent = worldName || worldId;
    }
    if (resetButtonLabel) {
      if (btnResetLabel) btnResetLabel.textContent = resetButtonLabel;
      else if (btnReset) btnReset.textContent = resetButtonLabel;
    }
  },

  setTutorialChecklist(steps = []) {
    if (!tutorialPanelEl || !tutorialListEl) return;
    tutorialPanelEl.classList.remove('hidden');
    const doneCount = steps.filter((s) => s.done).length;
    if (tutorialProgressEl) {
      tutorialProgressEl.textContent = `${doneCount} / ${steps.length}`;
    }
    tutorialListEl.replaceChildren(
      ...steps.map((step) => {
        const li = document.createElement('li');
        li.className = step.done ? 'tutorial-step done' : 'tutorial-step';
        const check = document.createElement('span');
        check.className = 'tutorial-check';
        check.textContent = step.done ? '✓' : '';
        const text = document.createElement('span');
        text.textContent = step.label;
        li.append(check, text);
        return li;
      })
    );
  },

  hideTutorialChecklist() {
    if (tutorialPanelEl) tutorialPanelEl.classList.add('hidden');
    if (tutorialListEl) tutorialListEl.replaceChildren();
  },

  bindControls({ onWave, onReset, onMenu }) {
    if (btnMenu && onMenu) {
      btnMenu.addEventListener('click', () => {
        btnMenu.blur();
        onMenu();
      });
    }
    if (btnWave && onWave) {
      btnWave.addEventListener('click', () => {
        btnWave.blur();
        onWave();
      });
    }
    if (btnReset && onReset) {
      btnReset.addEventListener('click', () => {
        btnReset.blur();
        onReset();
      });
    }
    if (btnCloseTerminal) btnCloseTerminal.addEventListener('click', () => hud.closeTerminalModal());
    if (btnTerminalClose) btnTerminalClose.addEventListener('click', () => hud.closeTerminalModal());
    if (btnTerminalDoor) {
      btnTerminalDoor.addEventListener('click', () => {
        if (onTerminalDoorToggle) onTerminalDoorToggle();
      });
    }
  },

  setLoadingProgress(xhr) {
    if (!loadingEl) return;
    if (xhr.lengthComputable && xhr.total > 0) {
      const pct = Math.round((xhr.loaded / xhr.total) * 100);
      if (loadingBarFillEl) loadingBarFillEl.style.width = `${Math.max(12, pct)}%`;
      if (loadingTextEl) loadingTextEl.textContent = `Loading Rave Rig (${pct}%)...`;
    } else if (xhr.loaded > 0) {
      const mb = (xhr.loaded / (1024 * 1024)).toFixed(1);
      if (loadingTextEl) loadingTextEl.textContent = `Loading Rave Rig (${mb} MB)...`;
    }
  },

  hideLoading() {
    if (loadingEl) loadingEl.style.display = 'none';
  },

  showLoadingError(err) {
    if (!loadingEl) return;
    loadingEl.innerHTML =
      '<div style="text-align:center;padding:20px;background:#1e293b;border:1px solid #ef4444;border-radius:12px;">' +
      '<div style="color:#ef4444;font-weight:bold;margin-bottom:8px;">Error loading Rave_Rebuilt_V1.glb</div>' +
      '<div style="font-size:13px;color:#cbd5e1;margin-bottom:14px;">' + (err?.message || 'Network error') + '</div>' +
      '<button onclick="location.reload()" style="background:#ef4444;color:#fff;border:none;padding:8px 16px;border-radius:6px;cursor:pointer;">Retry</button>' +
      '</div>';
  },
};
