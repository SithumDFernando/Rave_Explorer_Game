import { getAllProgress, getTotalTokens } from '../minigames/progress.js';
import { getSelectedGameIds, MINIGAME_LIST } from '../minigames/registry.js';

const mainMenuEl        = document.getElementById('main-menu');
const menuRaveStateEl   = document.getElementById('menu-rave-state');
const menuTokenCountEl  = document.getElementById('menu-token-count');
const menuTokenPipsEl   = document.getElementById('menu-token-pips');
const btnMenuPlay       = document.getElementById('btn-menu-play');
const btnMenuResume     = document.getElementById('btn-menu-resume');
const btnMenuWave       = document.getElementById('btn-menu-wave');
const btnMenuControls   = document.getElementById('btn-menu-controls');
const btnMenuDirectory  = document.getElementById('btn-menu-directory');
const worldCards        = Array.from(document.querySelectorAll('#menu-world-cards .world-card'));

let menuCallbacks = {};
let canResumeSession = false;

export const mainMenu = {
  isMainMenuOpen() {
    return Boolean(mainMenuEl && !mainMenuEl.classList.contains('hidden'));
  },

  canResumeFromMenu() {
    return canResumeSession;
  },

  setMenuRaveState(label) {
    if (menuRaveStateEl && label && menuRaveStateEl.textContent !== label) {
      menuRaveStateEl.textContent = label;
    }
  },

  refreshMenuState(activeWorldId = 'hub') {
    const coreIds = getSelectedGameIds();
    const coreGames = MINIGAME_LIST.filter((g) => !g.optional);
    const progressMap = getAllProgress();
    const totalTokens = getTotalTokens(coreIds);

    if (menuTokenCountEl) {
      menuTokenCountEl.textContent = `${totalTokens} / ${coreGames.length}`;
    }

    if (menuTokenPipsEl) {
      menuTokenPipsEl.replaceChildren(
        ...coreGames.map((game) => {
          const pip = document.createElement('span');
          const earned = Boolean(progressMap[game.id]?.completed);
          pip.className = earned ? 'token-pip earned' : 'token-pip';
          pip.style.setProperty('--pip-color', game.colorHex);
          pip.title = `${game.name}: ${earned ? 'Token Earned' : 'Not Cleared'}`;
          return pip;
        })
      );
    }

    for (const card of worldCards) {
      const worldId = card.dataset.world;
      const isCurrent = canResumeSession && worldId === activeWorldId;
      card.classList.toggle('is-active', isCurrent);
      const foot = card.querySelector('.world-card-action');
      if (foot) {
        foot.textContent = isCurrent ? 'Current World →' : 'Launch World →';
      }
    }

    if (btnMenuResume) {
      btnMenuResume.classList.toggle('hidden', !canResumeSession);
    }
    if (btnMenuPlay) {
      btnMenuPlay.classList.toggle('hidden', canResumeSession);
    }
  },

  openMainMenu({ canResume = false, activeWorldId = 'hub' } = {}) {
    canResumeSession = canResume;
    mainMenu.refreshMenuState(activeWorldId);
    document.body.classList.add('menu-open');
    if (mainMenuEl) mainMenuEl.classList.remove('hidden');
  },

  closeMainMenu() {
    document.body.classList.remove('menu-open');
    if (!mainMenuEl || mainMenuEl.classList.contains('hidden')) return;
    mainMenuEl.classList.add('hidden');
  },

  bindMainMenu(callbacks) {
    menuCallbacks = callbacks || {};

    btnMenuPlay?.addEventListener('click', () => {
      menuCallbacks.onSelectWorld?.('hub');
    });

    btnMenuResume?.addEventListener('click', () => {
      menuCallbacks.onResume?.();
    });

    btnMenuWave?.addEventListener('click', () => {
      menuCallbacks.onWave?.();
    });

    btnMenuControls?.addEventListener('click', () => {
      menuCallbacks.onControls?.();
    });

    btnMenuDirectory?.addEventListener('click', () => {
      menuCallbacks.onDirectory?.();
    });

    for (const card of worldCards) {
      card.addEventListener('click', () => {
        const worldId = card.dataset.world;
        if (worldId) menuCallbacks.onSelectWorld?.(worldId);
      });
    }
  },
};
