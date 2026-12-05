// RANSOM NOTE — game state and rules.
// Pure logic: no DOM here, only state transitions. Every rule in this file
// matches the bounty spec exactly (see README in the entry root, owned by
// another builder). Imports the data builders through the shared contract:
// config.js, random.js, words.js, scoring.js.
import {
  DEMAND_COUNT,
  TIME_LIMIT_SECONDS,
  DECOY_LETTERS,
  POINTS_PER_LETTER,
  WRONG_PENALTY_SECONDS,
  HINT_COST_POINTS,
  WIN_BONUS_PER_SECOND,
  WORD_MIN_LEN,
  WORD_MAX_LEN,
} from './config.js';
import { mulberry32 } from './random.js';
import { dealDemands, buildPile } from './words.js';
import { pointsForWord, hintCost, winBonus } from './scoring.js';

/** Build a fresh game for `seed`. Status starts on the title screen. */
export function createGame(seed) {
  const rng = mulberry32(seed);
  const dealt = dealDemands(seed);
  const pileLetters = buildPile(dealt, rng);
  const demands = dealt.slice(0, DEMAND_COUNT).map((pair) => ({
    word: pair.word.toUpperCase(),
    clue: pair.clue,
    paid: false,
    revealed: new Array(pair.word.length).fill(false),
  }));
  const pile = pileLetters.map((tile) => ({
    id: tile.id,
    letter: tile.letter.toUpperCase(),
    where: 'pile',
  }));
  return {
    seed,
    demands,
    pile,
    current: [],
    target: 0,
    score: 0,
    timeLeft: TIME_LIMIT_SECONDS,
    status: 'title',
    won: false,
    message: 'Six words are demanded. Spell them all before the clock runs out.',
    hintsUsed: 0,
    timeBonus: 0,
    showHowto: false,
    shake: false,
  };
}

/** The word currently spelled on the note, as a string. */
export function currentWord(state) {
  return state.current
    .map((id) => state.pile.find((tile) => tile.id === id).letter)
    .join('');
}

function clearShake(state) {
  state.shake = false;
}

/** Move a pile tile onto the note (append to the current word). */
export function pickTile(state, id) {
  if (state.status !== 'play') return;
  clearShake(state);
  if (state.current.length >= WORD_MAX_LEN) return;
  const tile = state.pile.find((t) => t.id === id);
  if (!tile || tile.where !== 'pile') return;
  tile.where = 'word';
  state.current.push(id);
}

/** Return one note tile to the pile. */
export function returnTile(state, id) {
  if (state.status !== 'play') return;
  clearShake(state);
  const tile = state.pile.find((t) => t.id === id);
  if (!tile || tile.where !== 'word') return;
  tile.where = 'pile';
  state.current = state.current.filter((t) => t !== id);
}

/** Return the most recently placed note tile to the pile. */
export function returnLastTile(state) {
  if (state.status !== 'play') return;
  clearShake(state);
  const id = state.current[state.current.length - 1];
  if (id === undefined) return;
  const tile = state.pile.find((t) => t.id === id);
  if (tile) tile.where = 'pile';
  state.current.pop();
}

/** Return every note tile to the pile. */
export function clearWord(state) {
  if (state.status !== 'play') return;
  clearShake(state);
  for (const id of state.current) {
    const tile = state.pile.find((t) => t.id === id);
    if (tile) tile.where = 'pile';
  }
  state.current = [];
}

/** Target a demand by index (0-based). */
export function targetDemand(state, index) {
  if (state.status !== 'play') return;
  clearShake(state);
  if (index < 0 || index >= state.demands.length) return;
  state.target = index;
}

/**
 * Submit the current word. If it matches ANY unpaid demand's answer, that
 * demand is PAID: its letters are spent forever and the score grows by
 * 10 points per letter. Otherwise the tiles go back to the pile and the
 * clock loses 10 seconds. Paying the last demand wins the game.
 */
export function submitWord(state) {
  if (state.status !== 'play') return;
  clearShake(state);
  const word = currentWord(state);
  if (word.length < WORD_MIN_LEN) {
    state.message = 'Nothing to send yet — spell a word first.';
    return;
  }
  const demand = state.demands.find((d) => !d.paid && d.word === word);
  if (demand) {
    demand.paid = true;
    demand.revealed = demand.revealed.map(() => true);
    for (const id of state.current) {
      const tile = state.pile.find((t) => t.id === id);
      if (tile) tile.where = 'spent';
    }
    state.current = [];
    const gained = pointsForWord(word);
    state.score += gained;
    state.message = `PAID! ${word} — +${gained} pts`;
    if (state.demands.every((d) => d.paid)) {
      state.won = true;
      state.status = 'over';
      state.timeBonus = winBonus(Math.ceil(state.timeLeft));
      state.score += state.timeBonus;
    }
    return;
  }
  // Wrong word: letters return to the pile, clock loses 10 seconds.
  for (const id of state.current) {
    const tile = state.pile.find((t) => t.id === id);
    if (tile) tile.where = 'pile';
  }
  state.current = [];
  state.timeLeft = Math.max(0, state.timeLeft - WRONG_PENALTY_SECONDS);
  state.message = 'Not on the note. −10s';
  state.shake = true;
  if (state.timeLeft <= 0) {
    state.status = 'over';
    state.won = false;
  }
}

/**
 * Hint: reveal the next unrevealed letter of the targeted demand, for
 * 15 points. Does nothing (and charges nothing) when the demand is paid
 * or already fully revealed.
 */
export function useHint(state) {
  if (state.status !== 'play') return;
  clearShake(state);
  const demand = state.demands[state.target];
  if (!demand) return;
  if (demand.paid) {
    state.message = 'That demand is already paid — pick another.';
    return;
  }
  const next = demand.revealed.findIndex((shown) => !shown);
  if (next === -1) {
    state.message = 'Every letter of that word is already showing.';
    return;
  }
  demand.revealed[next] = true;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - hintCost());
  state.message = `Hint: letter ${next + 1} of demand ${state.target + 1} is ${demand.word[next]}. −${HINT_COST_POINTS} pts`;
}

/** Re-deal the same seed and start playing again immediately. */
export function restart(state) {
  const fresh = createGame(state.seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.status = 'play';
  state.message = 'Same note, fresh pile. Spell all six words.';
}

/** Advance the countdown. Only runs while playing. */
export function tick(state, dtSeconds) {
  if (state.status !== 'play') return;
  state.timeLeft -= dtSeconds;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.status = 'over';
    state.won = false;
  }
}

// Re-exported so other modules can use the contract values without
// importing config.js themselves.
export { POINTS_PER_LETTER, WRONG_PENALTY_SECONDS, HINT_COST_POINTS, WIN_BONUS_PER_SECOND, DECOY_LETTERS, WORD_MIN_LEN, WORD_MAX_LEN };
