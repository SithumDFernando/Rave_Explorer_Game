// ui.js — Encapsulated DOM / HUD / Modal / Toast / Loading interface

const animStateEl      = document.getElementById('anim-state');
const statLabel1El     = document.getElementById('stat-label-1');
const statLabel2El     = document.getElementById('stat-label-2');
const carriedCountEl   = document.getElementById('carried-count');
const coreCountEl      = document.getElementById('core-count');
const objectiveEl      = document.getElementById('objective');
const victoryBannerEl  = document.getElementById('victory-banner');
const aimReticleEl     = document.getElementById('aim-reticle');
const aimChargeFillEl  = document.getElementById('aim-charge-fill');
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

// Mini-game & Hub modals
const portalModalEl    = document.getElementById('portal-modal');
const portalBoxEl      = document.getElementById('portal-box');
const portalTitleEl    = document.getElementById('portal-title');
const portalSubtitleEl = document.getElementById('portal-subtitle');
const portalObjEl      = document.getElementById('portal-objective');
const portalControlsEl = document.getElementById('portal-controls');
const portalBestEl     = document.getElementById('portal-best');
const portalStatusEl   = document.getElementById('portal-status');
const btnClosePortal   = document.getElementById('btn-close-portal');
const btnPortalCancel  = document.getElementById('btn-portal-cancel');
const btnPortalEnter   = document.getElementById('btn-portal-enter');

const kioskModalEl     = document.getElementById('kiosk-modal');
const kioskTokenEl     = document.getElementById('kiosk-token-count');
const kioskGameListEl  = document.getElementById('kiosk-game-list');
const btnCloseKiosk    = document.getElementById('btn-close-kiosk');
const btnKioskClose    = document.getElementById('btn-kiosk-close');
const btnKioskReset    = document.getElementById('btn-kiosk-reset');

const pauseModalEl     = document.getElementById('pause-modal');
const pauseTitleEl     = document.getElementById('pause-title');

// The Vault Keypad & Security Modals
const vaultKeypadModalEl  = document.getElementById('vault-keypad-modal');
const vaultPowerStatusEl  = document.getElementById('vault-power-status');
const vaultLockStatusEl   = document.getElementById('vault-lock-status');
const vaultCodeDisplayEl  = document.getElementById('vault-code-display');
const vaultKeypadMsgEl    = document.getElementById('vault-keypad-msg');
const btnCloseVaultKeypad = document.getElementById('btn-close-vault-keypad');
const btnVaultKeypadExit  = document.getElementById('btn-vault-keypad-exit');
const btnVaultHint        = document.getElementById('btn-vault-hint');
const vaultClueModalEl    = document.getElementById('vault-clue-modal');
const btnCloseVaultClue   = document.getElementById('btn-close-vault-clue');
const btnVaultClueOk      = document.getElementById('btn-vault-clue-ok');

let vaultEnteredCode = '';
let onVaultCodeSubmit = null;
let onVaultHintRequest = null;
const pauseObjEl       = document.getElementById('pause-objective');
const btnPauseResume   = document.getElementById('btn-pause-resume');
const btnPauseRetry    = document.getElementById('btn-pause-retry');
const btnPauseHub      = document.getElementById('btn-pause-hub');

const resultModalEl    = document.getElementById('result-modal');
const resultTitleEl    = document.getElementById('result-title');
const resultOutcomeEl  = document.getElementById('result-outcome');
const resultMetricEl   = document.getElementById('result-metric');
const resultBadgeEl    = document.getElementById('result-badge');
const btnResultRetry   = document.getElementById('btn-result-retry');
const btnResultHub     = document.getElementById('btn-result-hub');

let toastTimer = 0;
let onTerminalDoorToggle = null;
let pendingPortalGameId = null;
let modalCallbacks = {};

export const ui = {
  setAnimState(label) {
    if (animStateEl && animStateEl.textContent !== label) {
      animStateEl.textContent = label;
    }
  },

  setStats({ carried, cores, carriedLabel, coresLabel, objective, victory = false }) {
    if (statLabel1El) {
      statLabel1El.textContent = carriedLabel ?? 'Carried:';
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

  setInteractPrompt(label) {
    if (!interactPromptEl) return;
    if (label) {
      interactPromptEl.textContent = label;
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

  setWorldSelection(worldId, resetButtonLabel) {
    if (btnReset && resetButtonLabel) btnReset.textContent = resetButtonLabel;
    if (worldSelectEl) {
      const hasOption = Array.from(worldSelectEl.options).some((o) => o.value === worldId);
      if (hasOption && worldSelectEl.value !== worldId) {
        worldSelectEl.value = worldId;
      }
    }
  },

  openPortalModal(game, entry, bestLabel) {
    pendingPortalGameId = game.id;
    if (portalBoxEl) portalBoxEl.style.borderColor = game.colorHex;
    if (portalTitleEl) {
      portalTitleEl.textContent = game.name.toUpperCase();
      portalTitleEl.style.color = game.colorHex;
    }
    if (portalSubtitleEl) portalSubtitleEl.textContent = `${game.subtitle} • Wave ${game.wave}`;
    if (portalObjEl) portalObjEl.textContent = game.objective;
    if (portalControlsEl) portalControlsEl.textContent = game.controlsHint;
    if (portalBestEl) portalBestEl.textContent = bestLabel;
    if (portalStatusEl) {
      portalStatusEl.textContent = game.implemented
        ? (entry?.completed ? 'CLEARED ★' : 'READY')
        : 'IN DEVELOPMENT (COMING SOON)';
      portalStatusEl.style.color = game.implemented ? '#22d3ee' : '#fbbf24';
    }
    if (btnPortalEnter) {
      btnPortalEnter.disabled = !game.implemented;
      btnPortalEnter.textContent = game.implemented ? 'Enter Portal' : 'Coming Soon';
    }
    if (portalModalEl) portalModalEl.classList.remove('hidden');
  },

  closePortalModal() {
    pendingPortalGameId = null;
    if (portalModalEl) portalModalEl.classList.add('hidden');
    modalCallbacks.onModalClosed?.();
  },

  openKioskModal() {
    if (kioskModalEl) kioskModalEl.classList.remove('hidden');
  },

  closeKioskModal() {
    if (kioskModalEl) kioskModalEl.classList.add('hidden');
    modalCallbacks.onModalClosed?.();
  },

  renderKioskModal(games, progressMap, totalTokens) {
    if (kioskTokenEl) kioskTokenEl.textContent = `${totalTokens} / ${games.length}`;
    if (!kioskGameListEl) return;
    kioskGameListEl.innerHTML = '';

    for (const game of games) {
      const entry = progressMap[game.id];
      const cleared = Boolean(entry?.completed);
      let bestText = 'Not cleared';
      if (cleared) {
        if (game.scoreType === 'time' && entry.bestTime !== null) {
          bestText = `Best: ${entry.bestTime.toFixed(2)}s`;
        } else if (game.scoreType === 'score' && entry.bestScore !== null) {
          bestText = `Best: ${entry.bestScore} pts`;
        } else {
          bestText = 'Cleared';
        }
      }

      const card = document.createElement('div');
      card.className = 'kiosk-card';
      card.style.borderLeftColor = game.colorHex;

      const head = document.createElement('div');
      head.className = 'kiosk-card-head';
      head.innerHTML = `<span>${game.name}</span><span>${cleared ? '★' : (game.implemented ? 'READY' : `W${game.wave}`)}</span>`;

      const meta = document.createElement('div');
      meta.className = 'kiosk-card-meta';
      meta.textContent = `${game.subtitle} • ${bestText}`;

      const actions = document.createElement('div');
      actions.className = 'kiosk-card-actions';
      const btn = document.createElement('button');
      btn.textContent = game.implemented ? 'Enter' : 'Coming Soon';
      btn.disabled = !game.implemented;
      btn.addEventListener('click', () => {
        if (game.implemented) modalCallbacks.onKioskEnterGame?.(game.id);
      });
      actions.appendChild(btn);

      card.append(head, meta, actions);
      kioskGameListEl.appendChild(card);
    }
  },

  openPauseModal(game) {
    if (pauseTitleEl) pauseTitleEl.textContent = `${game.name.toUpperCase()} — PAUSED`;
    if (pauseObjEl) pauseObjEl.textContent = game.objective;
    if (pauseModalEl) pauseModalEl.classList.remove('hidden');
  },

  closePauseModal() {
    if (pauseModalEl) pauseModalEl.classList.add('hidden');
  },

  openResultModal(game, result, recorded) {
    const won = result.outcome === 'win';
    if (resultTitleEl) resultTitleEl.textContent = `${game.name.toUpperCase()} — RESULT`;
    if (resultOutcomeEl) {
      resultOutcomeEl.textContent = won ? 'CHALLENGE CLEARED!' : 'CHALLENGE FAILED';
      resultOutcomeEl.style.color = won ? '#22d3ee' : '#f87171';
    }
    if (resultMetricEl) {
      const parts = [];
      if (typeof result.elapsedSeconds === 'number') {
        parts.push(`Time: ${result.elapsedSeconds.toFixed(2)}s`);
      }
      if (typeof result.score === 'number') {
        parts.push(`Score: ${Math.round(result.score)} pts`);
      }
      if (result.summary) parts.push(result.summary);
      resultMetricEl.textContent = parts.join(' • ');
    }
    if (resultBadgeEl) {
      const badges = [];
      if (recorded?.tokenNewlyEarned) badges.push('★ COMPLETION TOKEN EARNED!');
      if (recorded?.isNewBest) badges.push('NEW PERSONAL BEST!');
      resultBadgeEl.textContent = badges.join('  ');
      resultBadgeEl.classList.toggle('hidden', badges.length === 0);
    }
    if (resultModalEl) resultModalEl.classList.remove('hidden');
  },

  closeResultModal() {
    if (resultModalEl) resultModalEl.classList.add('hidden');
  },

  openVaultKeypadModal({ powerCount, maxPower = 2, isUnlocked, onSubmitCode, onHint }) {
    vaultEnteredCode = '';
    onVaultCodeSubmit = onSubmitCode;
    onVaultHintRequest = onHint;
    if (vaultPowerStatusEl) {
      vaultPowerStatusEl.textContent = `${powerCount} / ${maxPower} CELLS`;
      vaultPowerStatusEl.style.color = powerCount >= maxPower ? '#34d399' : '#f87171';
    }
    if (vaultLockStatusEl) {
      vaultLockStatusEl.textContent = isUnlocked ? 'DISENGAGED' : 'ENGAGED';
      vaultLockStatusEl.style.color = isUnlocked ? '#34d399' : '#f87171';
    }
    if (vaultCodeDisplayEl) vaultCodeDisplayEl.textContent = '____';
    if (vaultKeypadMsgEl) {
      vaultKeypadMsgEl.textContent = isUnlocked ? 'VAULT ALREADY UNLOCKED' : (powerCount < maxPower ? 'AUX POWER REQUIRED' : 'ENTER 4-DIGIT SECURITY CODE');
      vaultKeypadMsgEl.style.color = '#94a3b8';
    }
    if (vaultKeypadModalEl) vaultKeypadModalEl.classList.remove('hidden');
    modalCallbacks.onModalOpened?.();
  },

  setVaultKeypadFeedback(msg, isError = false) {
    if (vaultKeypadMsgEl) {
      vaultKeypadMsgEl.textContent = msg;
      vaultKeypadMsgEl.style.color = isError ? '#f87171' : '#34d399';
    }
  },

  closeVaultKeypadModal() {
    vaultEnteredCode = '';
    onVaultCodeSubmit = null;
    onVaultHintRequest = null;
    if (vaultKeypadModalEl) vaultKeypadModalEl.classList.add('hidden');
    modalCallbacks.onModalClosed?.();
  },

  openVaultClueModal() {
    if (vaultClueModalEl) vaultClueModalEl.classList.remove('hidden');
    modalCallbacks.onModalOpened?.();
  },

  closeVaultClueModal() {
    if (vaultClueModalEl) vaultClueModalEl.classList.add('hidden');
    modalCallbacks.onModalClosed?.();
  },

  bindMinigameModals(callbacks) {
    modalCallbacks = callbacks || {};
    btnClosePortal?.addEventListener('click', () => ui.closePortalModal());
    btnPortalCancel?.addEventListener('click', () => modalCallbacks.onPortalCancel?.());
    btnPortalEnter?.addEventListener('click', () => {
      if (pendingPortalGameId) modalCallbacks.onPortalEnter?.(pendingPortalGameId);
    });

    btnCloseKiosk?.addEventListener('click', () => ui.closeKioskModal());
    btnKioskClose?.addEventListener('click', () => ui.closeKioskModal());
    btnKioskReset?.addEventListener('click', () => modalCallbacks.onKioskResetProgress?.());

    btnPauseResume?.addEventListener('click', () => modalCallbacks.onPauseResume?.());
    btnPauseRetry?.addEventListener('click', () => modalCallbacks.onPauseRetry?.());
    btnPauseHub?.addEventListener('click', () => modalCallbacks.onPauseHub?.());

    btnResultRetry?.addEventListener('click', () => modalCallbacks.onResultRetry?.());
    btnResultHub?.addEventListener('click', () => modalCallbacks.onResultHub?.());

    // Vault keypad buttons & inputs
    btnCloseVaultKeypad?.addEventListener('click', () => ui.closeVaultKeypadModal());
    btnVaultKeypadExit?.addEventListener('click', () => ui.closeVaultKeypadModal());
    btnVaultHint?.addEventListener('click', () => onVaultHintRequest?.());

    document.querySelectorAll('.keypad-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.key;
        if (key === 'clear') {
          vaultEnteredCode = '';
          if (vaultCodeDisplayEl) vaultCodeDisplayEl.textContent = '____';
          if (vaultKeypadMsgEl) {
            vaultKeypadMsgEl.textContent = 'ENTER 4-DIGIT SECURITY CODE';
            vaultKeypadMsgEl.style.color = '#94a3b8';
          }
        } else if (key === 'enter') {
          if (onVaultCodeSubmit) onVaultCodeSubmit(vaultEnteredCode);
        } else if (key && vaultEnteredCode.length < 4) {
          vaultEnteredCode += key;
          const displayStr = vaultEnteredCode.padEnd(4, '_');
          if (vaultCodeDisplayEl) vaultCodeDisplayEl.textContent = displayStr;
          if (vaultEnteredCode.length === 4 && onVaultCodeSubmit) {
            onVaultCodeSubmit(vaultEnteredCode);
          }
        }
      });
    });

    btnCloseVaultClue?.addEventListener('click', () => ui.closeVaultClueModal());
    btnVaultClueOk?.addEventListener('click', () => ui.closeVaultClueModal());

    window.addEventListener('keydown', (e) => {
      if (!vaultKeypadModalEl || vaultKeypadModalEl.classList.contains('hidden')) return;

      if (e.code === 'Escape') {
        ui.closeVaultKeypadModal();
        return;
      }

      if (e.code === 'Backspace') {
        e.preventDefault();
        if (vaultEnteredCode.length > 0) {
          vaultEnteredCode = vaultEnteredCode.slice(0, -1);
          if (vaultCodeDisplayEl) vaultCodeDisplayEl.textContent = vaultEnteredCode.padEnd(4, '_');
        }
        return;
      }

      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        if (onVaultCodeSubmit) onVaultCodeSubmit(vaultEnteredCode);
        return;
      }

      let digit = null;
      if (e.code.startsWith('Digit')) digit = e.code.replace('Digit', '');
      else if (e.code.startsWith('Numpad') && e.code.length === 7) digit = e.code.replace('Numpad', '');

      if (digit && /^[0-9]$/.test(digit) && vaultEnteredCode.length < 4) {
        e.preventDefault();
        vaultEnteredCode += digit;
        if (vaultCodeDisplayEl) vaultCodeDisplayEl.textContent = vaultEnteredCode.padEnd(4, '_');
        if (vaultEnteredCode.length === 4 && onVaultCodeSubmit) {
          onVaultCodeSubmit(vaultEnteredCode);
        }
      }
    });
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
    if (btnCloseTerminal) btnCloseTerminal.addEventListener('click', () => ui.closeTerminalModal());
    if (btnTerminalClose) btnTerminalClose.addEventListener('click', () => ui.closeTerminalModal());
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
