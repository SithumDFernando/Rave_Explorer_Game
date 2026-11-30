import { bindVaultInputs } from './vaultDialogs.js';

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
let pendingPortalGameId = null;
let modalCallbacks = {};

export const minigameDialogs = {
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

  bindMinigameModals(callbacks) {
    modalCallbacks = callbacks || {};
    btnClosePortal?.addEventListener('click', () => minigameDialogs.closePortalModal());
    btnPortalCancel?.addEventListener('click', () => modalCallbacks.onPortalCancel?.());
    btnPortalEnter?.addEventListener('click', () => {
      if (pendingPortalGameId) modalCallbacks.onPortalEnter?.(pendingPortalGameId);
    });

    btnCloseKiosk?.addEventListener('click', () => minigameDialogs.closeKioskModal());
    btnKioskClose?.addEventListener('click', () => minigameDialogs.closeKioskModal());
    btnKioskReset?.addEventListener('click', () => modalCallbacks.onKioskResetProgress?.());

    btnPauseResume?.addEventListener('click', () => modalCallbacks.onPauseResume?.());
    btnPauseRetry?.addEventListener('click', () => modalCallbacks.onPauseRetry?.());
    btnPauseHub?.addEventListener('click', () => modalCallbacks.onPauseHub?.());

    btnResultRetry?.addEventListener('click', () => modalCallbacks.onResultRetry?.());
    btnResultHub?.addEventListener('click', () => modalCallbacks.onResultHub?.());

    bindVaultInputs(callbacks);
  },
};
