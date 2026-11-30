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
let modalCallbacks = {};

export const vaultDialogs = {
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

};

export function bindVaultInputs(callbacks) {
  modalCallbacks = callbacks || {};
  // Vault keypad buttons & inputs
  btnCloseVaultKeypad?.addEventListener('click', () => vaultDialogs.closeVaultKeypadModal());
  btnVaultKeypadExit?.addEventListener('click', () => vaultDialogs.closeVaultKeypadModal());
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

  btnCloseVaultClue?.addEventListener('click', () => vaultDialogs.closeVaultClueModal());
  btnVaultClueOk?.addEventListener('click', () => vaultDialogs.closeVaultClueModal());

  window.addEventListener('keydown', (e) => {
    if (!vaultKeypadModalEl || vaultKeypadModalEl.classList.contains('hidden')) return;

    if (e.code === 'Escape') {
      e.stopImmediatePropagation?.();
      vaultDialogs.closeVaultKeypadModal();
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
}
