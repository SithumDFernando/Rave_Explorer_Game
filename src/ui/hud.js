const animStateEl      = document.getElementById('anim-state');
const statLabel1El     = document.getElementById('stat-label-1');
const statLabel2El     = document.getElementById('stat-label-2');
const carriedCountEl   = document.getElementById('carried-count');
const coreCountEl      = document.getElementById('core-count');
const objectiveEl      = document.getElementById('objective');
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
const worldSelectEl    = document.getElementById('world-select');
const btnWave          = document.getElementById('btn-wave');
const btnReset         = document.getElementById('btn-reset');
const loadingEl        = document.getElementById('loading');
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
    if (btnReset && resetButtonLabel) btnReset.textContent = resetButtonLabel;
    if (worldSelectEl) {
      worldSelectEl.querySelector('[data-active-minigame]')?.remove();
      if (!Array.from(worldSelectEl.options).some((option) => option.value === worldId)) {
        const active = new Option(worldName, worldId);
        active.dataset.activeMinigame = '';
        active.disabled = true;
        worldSelectEl.prepend(active);
      }
      worldSelectEl.value = worldId;
    }
  },

  bindControls({ onWave, onReset, onWorldChange }) {
    if (btnWave && onWave) btnWave.addEventListener('click', onWave);
    if (btnReset && onReset) btnReset.addEventListener('click', onReset);
    if (worldSelectEl && onWorldChange) {
      worldSelectEl.addEventListener('change', (e) => {
        onWorldChange(e.target.value);
        worldSelectEl.blur();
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
      loadingEl.textContent = `Loading Rave_Rigged.glb (${pct}%)...`;
    } else if (xhr.loaded > 0) {
      const mb = (xhr.loaded / (1024 * 1024)).toFixed(1);
      loadingEl.textContent = `Loading Rave_Rigged.glb (${mb} MB)...`;
    }
  },

  hideLoading() {
    if (loadingEl) loadingEl.style.display = 'none';
  },

  showLoadingError(err) {
    if (!loadingEl) return;
    loadingEl.innerHTML =
      '<div style="text-align:center;padding:20px;background:#1e293b;border:1px solid #ef4444;border-radius:12px;">' +
      '<div style="color:#ef4444;font-weight:bold;margin-bottom:8px;">Error loading Rave_Rigged.glb</div>' +
      '<div style="font-size:13px;color:#cbd5e1;margin-bottom:14px;">' + (err?.message || 'Network error') + '</div>' +
      '<button onclick="location.reload()" style="background:#ef4444;color:#fff;border:none;padding:8px 16px;border-radius:6px;cursor:pointer;">Retry</button>' +
      '</div>';
  },
};
