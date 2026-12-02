// manager.js — Shared mini-game lifecycle state machine, input/camera isolation, and hub return

import { controls } from '../scene.js';
import { clearEffects } from '../effects.js';
import { clearWorldArrays } from '../worlds/worldState.js';
import { clearHeldObject, getRave, setThrowObserver, setCombatObserver } from '../player.js';
import { getMinigameById, getAllMinigames, getSelectedGameIds } from './registry.js';
import {
  getGameProgress,
  getAllProgress,
  getTotalTokens,
  recordGameResult,
  resetAllProgress,
  formatBestResult,
} from './progress.js';

export const LIFECYCLE = {
  HUB: 'HUB',
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  RESULT: 'RESULT',
};

class MinigameManager {
  constructor() {
    this.state = LIFECYCLE.HUB;
    this.activeGame = null;
    this.activeInstance = null;
    this.activeDisposers = [];
    this.lastPortalReturn = null;
    this.modalOpen = false;
    this.pausedByControls = false;
    this.elapsedSeconds = 0;

    this.ui = null;
    this.switchWorldFn = null;
    this.resetPlayerToWorldFn = null;
  }

  init({ ui, switchWorld, resetPlayerToWorld, clearInput }) {
    this.ui = ui;
    this.switchWorldFn = switchWorld;
    this.resetPlayerToWorldFn = resetPlayerToWorld;
    this.clearInput = clearInput;

    if (this.ui && this.ui.bindMinigameModals) {
      this.ui.bindMinigameModals({
        onPortalEnter: (gameId) => this.enterMinigame(gameId, this.pendingPortalReturn),
        onPortalCancel: () => this.closeModals(),
        onPauseResume: () => this.resumeMinigame(),
        onPauseRetry: () => this.retryMinigame(),
        onPauseHub: () => this.returnToHub(),
        onResultRetry: () => this.retryMinigame(),
        onResultHub: () => this.returnToHub(),
        onKioskResetProgress: () => {
          resetAllProgress();
          this.refreshKioskModal();
          this.ui.showToast('Progress reset.', 2.5);
        },
        onKioskEnterGame: (gameId) => {
          this.closeModals();
          this.enterMinigame(gameId);
        },
        onModalOpened: () => {
          this.modalOpen = true;
        },
        onModalClosed: () => {
          this.modalOpen = false;
        },
        onControlsToggle: () => this.toggleControlsModal(),
        onControlsClosed: () => this.onControlsClosed(),
      });
    }
  }

  isInMinigame() {
    return this.activeGame !== null && this.state !== LIFECYCLE.HUB;
  }

  isPlaying() {
    return this.state === LIFECYCLE.PLAYING;
  }

  isPaused() {
    return this.state === LIFECYCLE.PAUSED;
  }

  isInputSuppressed() {
    if (this.modalOpen || this.ui?.isTerminalModalOpen?.() || this.ui?.isMainMenuOpen?.()) return true;
    return (
      this.state === LIFECYCLE.READY ||
      this.state === LIFECYCLE.PAUSED ||
      this.state === LIFECYCLE.RESULT
    );
  }

  setModalOpen(open) {
    this.modalOpen = open;
  }

  closeModals() {
    this.modalOpen = false;
    this.pendingPortalReturn = null;
    if (this.ui) {
      this.ui.closeTerminalModal?.();
      this.ui.closePortalModal?.();
      this.ui.closeKioskModal?.();
      this.ui.closeVaultKeypadModal?.();
      this.ui.closeVaultClueModal?.();
      this.ui.closeControlsModal?.();
    }
  }

  openControlsModal() {
    if (!this.ui) return;
    if (this.isInMinigame() && this.state === LIFECYCLE.PLAYING) {
      this.pausedByControls = true;
      this.state = LIFECYCLE.PAUSED;
      this.clearGameplayInput();
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
    this.modalOpen = true;
    this.ui.openControlsModal?.(this.isInMinigame() ? this.activeGame : null);
  }

  closeControlsModal() {
    this.ui?.closeControlsModal?.();
  }

  toggleControlsModal() {
    if (this.ui?.isControlsModalOpen?.()) {
      this.closeControlsModal();
    } else {
      this.openControlsModal();
    }
  }

  onControlsClosed() {
    this.modalOpen = false;
    if (this.pausedByControls) {
      this.pausedByControls = false;
      if (this.isInMinigame() && this.state === LIFECYCLE.PAUSED) {
        this.state = LIFECYCLE.PLAYING;
      }
    }
  }

  openPortalPrompt(gameId, returnSpawn = null) {
    const game = getMinigameById(gameId);
    if (!game || !this.ui) return;
    this.pendingPortalReturn = returnSpawn ? {
      position: returnSpawn.position.clone(),
      yaw: returnSpawn.yaw ?? 0,
    } : null;
    const entry = getGameProgress(gameId);
    const bestLabel = formatBestResult(game, entry);
    this.modalOpen = true;
    this.ui.openPortalModal(game, entry, bestLabel);
  }

  openKioskModal() {
    if (!this.ui) return;
    this.modalOpen = true;
    this.refreshKioskModal();
    this.ui.openKioskModal();
  }

  refreshKioskModal() {
    if (!this.ui || !this.ui.renderKioskModal) return;
    const games = getAllMinigames();
    const progressMap = getAllProgress();
    const totalTokens = getTotalTokens(getSelectedGameIds());
    this.ui.renderKioskModal(games, progressMap, totalTokens);
  }

  createScopedContext() {
    const addScopedListener = (target, type, handler, options) => {
      target.addEventListener(type, handler, options);
      this.activeDisposers.push(() => target.removeEventListener(type, handler, options));
    };

    return {
      ui: this.ui,
      manager: this,
      getRave,
      addScopedListener,
      finish: (result) => this.finishMinigame(result),
    };
  }

  enterMinigame(gameId, returnSpawn = null) {
    const game = getMinigameById(gameId);
    if (!game) return;
    this.closeModals();
    this.ui?.closeMainMenu?.();

    if (!game.implemented || typeof game.worldFactory !== 'function') {
      this.ui?.showToast(`${game.name} (${game.subtitle}) is scheduled in a later step!`, 3.2);
      return;
    }

    this.disposeActiveMinigame();
    this.activeGame = game;
    this.lastPortalReturn = returnSpawn;
    this.elapsedSeconds = 0;
    this.state = LIFECYCLE.READY;

    try {
      const instance = game.worldFactory(this.createScopedContext());
      this.activeInstance = instance;
      this.switchWorldFn?.(game.id, instance);
      instance.start?.();
      this.state = LIFECYCLE.PLAYING;
    } catch (error) {
      console.error(`Could not start ${game.name}`, error);
      this.returnToHub();
      this.ui?.showToast(`Could not load ${game.name}. Try entering again.`, 4);
    }
  }

  clearGameplayInput() {
    this.clearInput?.();
    this.activeInstance?.clearModeInput?.();
  }

  pauseMinigame() {
    if (!this.isInMinigame() || this.state !== LIFECYCLE.PLAYING) return;
    this.state = LIFECYCLE.PAUSED;
    this.clearGameplayInput();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.ui?.openPauseModal?.(this.activeGame);
  }

  resumeMinigame() {
    if (!this.isInMinigame() || this.state !== LIFECYCLE.PAUSED) return;
    this.ui?.closePauseModal?.();
    this.state = LIFECYCLE.PLAYING;
  }

  retryMinigame() {
    if (!this.activeGame) return;
    const gameId = this.activeGame.id;
    this.ui?.closePauseModal?.();
    this.ui?.closeResultModal?.();
    this.enterMinigame(gameId, this.lastPortalReturn);
  }

  finishMinigame(result) {
    if (!this.activeGame || this.state === LIFECYCLE.RESULT) return;
    this.state = LIFECYCLE.RESULT;
    this.clearGameplayInput();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }

    const fullResult = {
      outcome: result.outcome || 'win',
      elapsedSeconds: result.elapsedSeconds ?? this.elapsedSeconds,
      score: result.score ?? null,
      scoreType: this.activeGame.scoreType,
      summary: result.summary || '',
    };

    const recorded = recordGameResult(this.activeGame.id, fullResult);
    this.ui?.openResultModal?.(this.activeGame, fullResult, recorded);
  }

  returnToHub() {
    this.ui?.closePauseModal?.();
    this.ui?.closeResultModal?.();
    this.closeModals();
    this.disposeActiveMinigame();
    this.state = LIFECYCLE.HUB;

    if (this.switchWorldFn) {
      this.switchWorldFn('hub');
    }
    if (this.lastPortalReturn && this.resetPlayerToWorldFn) {
      this.resetPlayerToWorldFn({
        spawnPosition: this.lastPortalReturn.position,
        spawnYaw: this.lastPortalReturn.yaw,
      });
    }
    this.lastPortalReturn = null;
  }

  disposeActiveMinigame() {
    this.pausedByControls = false;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    for (const disposeFn of this.activeDisposers) {
      try {
        disposeFn();
      } catch {
        // Ignore cleanup errors
      }
    }
    this.activeDisposers.length = 0;

    if (this.activeInstance) {
      if (typeof this.activeInstance.dispose === 'function') {
        this.activeInstance.dispose();
      } else if (typeof this.activeInstance.unmount === 'function') {
        this.activeInstance.unmount();
      }
      this.activeInstance = null;
    }
    this.activeGame = null;
    this.elapsedSeconds = 0;

    // Restore shared player, world arrays, effects & camera state
    setThrowObserver(null);
    setCombatObserver(null);
    clearHeldObject();
    clearWorldArrays();
    clearEffects();
    const raveObj = getRave();
    if (raveObj) raveObj.visible = true;
    controls.enabled = true;
    controls.enableZoom = true;
    controls.enablePan = false;
  }

  onSandboxWorldSwitch() {
    // Called when user manually switches to hub/arena/scifi/outpost via dropdown
    this.closeModals();
    this.ui?.closePauseModal?.();
    this.ui?.closeResultModal?.();
    this.disposeActiveMinigame();
    this.lastPortalReturn = null;
    this.state = LIFECYCLE.HUB;
  }

  update(dt) {
    if (this.state === LIFECYCLE.PLAYING) {
      this.elapsedSeconds += dt;
    }
  }
}

export const minigameManager = new MinigameManager();
