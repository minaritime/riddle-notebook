/* 점수·코인·해금 규칙. 모든 함수는 새 상태를 돌려주고 원래 상태를 바꾸지 않는다. */
(function (root) {
  'use strict';

  const RULES = Object.freeze({
    POINTS: Object.freeze({ 1: 10, 2: 20, 3: 30, 4: 45, 5: 60 }),
    PENALTY_RATE: 0.2,
    FLOOR_RATE: 0.4,
    START_COINS: 3,
    COIN_PER_SOLVE: 1,
    HINT_COST: 1,
    HINT_LEVELS: 3,
    UNLOCK_EVERY: 5,
  });

  const STATE_VERSION = 1;

  function createState(openBundleIds) {
    return {
      version: STATE_VERSION,
      coins: RULES.START_COINS,
      unlocked: [...openBundleIds],
      puzzles: {},
    };
  }

  function basePoints(difficulty) {
    return RULES.POINTS[difficulty] || RULES.POINTS[1];
  }

  function currentPoints(difficulty, wrongCount) {
    const base = basePoints(difficulty);
    const reduced = Math.round(base * (1 - RULES.PENALTY_RATE * wrongCount));
    return Math.max(reduced, Math.round(base * RULES.FLOOR_RATE));
  }

  function progressOf(state, puzzleId) {
    return state.puzzles[puzzleId] || { wrong: 0, hints: 0, solved: false, earned: 0, rating: null };
  }

  function withProgress(state, puzzleId, patch) {
    const next = { ...progressOf(state, puzzleId), ...patch };
    return { ...state, puzzles: { ...state.puzzles, [puzzleId]: next } };
  }

  function applyWrong(state, puzzleId) {
    const p = progressOf(state, puzzleId);
    if (p.solved) return state;
    return withProgress(state, puzzleId, { wrong: p.wrong + 1 });
  }

  function applySolve(state, puzzle) {
    const p = progressOf(state, puzzle.id);
    if (p.solved) return state;
    const earned = currentPoints(puzzle.difficulty, p.wrong);
    const solvedState = withProgress(state, puzzle.id, { solved: true, earned });
    return { ...solvedState, coins: solvedState.coins + RULES.COIN_PER_SOLVE };
  }

  function canOpenHint(state, puzzleId) {
    const p = progressOf(state, puzzleId);
    if (p.hints >= RULES.HINT_LEVELS) return false;
    return p.solved || state.coins >= RULES.HINT_COST;
  }

  function openHint(state, puzzleId) {
    if (!canOpenHint(state, puzzleId)) return state;
    const p = progressOf(state, puzzleId);
    const cost = p.solved ? 0 : RULES.HINT_COST;
    const opened = withProgress(state, puzzleId, { hints: p.hints + 1 });
    return { ...opened, coins: opened.coins - cost };
  }

  function setRating(state, puzzleId, rating) {
    return withProgress(state, puzzleId, { rating });
  }

  function solvedCount(state) {
    return Object.values(state.puzzles).filter((p) => p.solved).length;
  }

  function totalScore(state) {
    return Object.values(state.puzzles).reduce((sum, p) => sum + (p.solved ? p.earned : 0), 0);
  }

  function unlockTokens(state, startOpenCount) {
    const earnedTokens = Math.floor(solvedCount(state) / RULES.UNLOCK_EVERY);
    const used = state.unlocked.length - startOpenCount;
    return Math.max(0, earnedTokens - used);
  }

  function solvesUntilNextToken(state) {
    const rest = solvedCount(state) % RULES.UNLOCK_EVERY;
    return RULES.UNLOCK_EVERY - rest;
  }

  function unlockBundle(state, bundleId, startOpenCount) {
    if (state.unlocked.includes(bundleId)) return state;
    if (unlockTokens(state, startOpenCount) < 1) return state;
    return { ...state, unlocked: [...state.unlocked, bundleId] };
  }

  function sanitizeState(raw, openBundleIds) {
    const fresh = createState(openBundleIds);
    if (!raw || typeof raw !== 'object' || raw.version !== STATE_VERSION) return fresh;
    const coins = Number.isFinite(raw.coins) && raw.coins >= 0 ? Math.floor(raw.coins) : fresh.coins;
    const unlocked = Array.isArray(raw.unlocked)
      ? [...new Set([...openBundleIds, ...raw.unlocked.filter((id) => typeof id === 'string')])]
      : fresh.unlocked;
    const puzzles = raw.puzzles && typeof raw.puzzles === 'object' ? raw.puzzles : {};
    return { version: STATE_VERSION, coins, unlocked, puzzles };
  }

  const api = {
    RULES, createState, basePoints, currentPoints, progressOf, applyWrong, applySolve,
    canOpenHint, openHint, setRating, solvedCount, totalScore, unlockTokens,
    solvesUntilNextToken, unlockBundle, sanitizeState,
  };
  root.RiddleGame = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
