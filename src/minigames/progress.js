// progress.js — LocalStorage persistence for mini-game completion tokens and personal bests

const STORAGE_KEY = 'rave_explorer_progress_v1';

function createEmptyEntry() {
  return {
    completed: false,
    bestTime: null,
    bestScore: null,
    attempts: 0,
    lastPlayedAt: null,
  };
}

function loadRaw() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { version: 1, games: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.games !== 'object') {
      return { version: 1, games: {} };
    }
    return { version: 1, games: { ...parsed.games } };
  } catch {
    return { version: 1, games: {} };
  }
}

let state = loadRaw();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}

export function getGameProgress(gameId) {
  const entry = state.games[gameId];
  return entry ? { ...createEmptyEntry(), ...entry } : createEmptyEntry();
}

export function getAllProgress() {
  return { ...state.games };
}

export function getTotalTokens(gameIds) {
  let count = 0;
  for (const id of gameIds) {
    if (state.games[id]?.completed) count += 1;
  }
  return count;
}

/**
 * Record a validated terminal mini-game result.
 * @param {string} gameId
 * @param {{ outcome: 'win'|'lose', elapsedSeconds?: number, score?: number, scoreType?: 'time'|'score' }} result
 * @returns {{ tokenNewlyEarned: boolean, isNewBest: boolean, entry: object }}
 */
export function recordGameResult(gameId, result) {
  const prev = getGameProgress(gameId);
  const next = { ...prev };
  next.attempts += 1;
  next.lastPlayedAt = Date.now();

  let tokenNewlyEarned = false;
  let isNewBest = false;

  if (result.outcome === 'win') {
    if (!next.completed) {
      next.completed = true;
      tokenNewlyEarned = true;
    }

    if (result.scoreType === 'time' && typeof result.elapsedSeconds === 'number') {
      if (next.bestTime === null || result.elapsedSeconds < next.bestTime) {
        next.bestTime = Number(result.elapsedSeconds.toFixed(2));
        isNewBest = true;
      }
    } else if (result.scoreType === 'score' && typeof result.score === 'number') {
      if (next.bestScore === null || result.score > next.bestScore) {
        next.bestScore = Math.round(result.score);
        isNewBest = true;
      }
    }
  }

  state.games[gameId] = next;
  save();
  return { tokenNewlyEarned, isNewBest, entry: { ...next } };
}

export function resetAllProgress() {
  state = { version: 1, games: {} };
  save();
}

export function formatBestResult(game, entry) {
  if (game.scoreType === 'time') {
    if (entry?.completed && typeof entry.bestTime === 'number') {
      return `Best: ${entry.bestTime.toFixed(2)}s`;
    }
    return 'Best: --';
  }
  if (game.scoreType === 'score') {
    if (entry?.completed && typeof entry.bestScore === 'number') {
      return `Best: ${entry.bestScore} pts`;
    }
    return 'Best: --';
  }
  return entry?.completed ? 'Cleared' : 'Not cleared';
}
