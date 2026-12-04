// BLENDSMITH state: the pure game state machine and rules.
//
// No DOM lives here. The state is a plain object; every rule is a function
// that takes the state and returns a small result describing what happened,
// so the same paths drive real play and the ?shot= staging in shots.js.

import { BLENDS } from './blends.js';
import {
  BLENDSMITH_RACK_SIZE,
  createSeededRng,
  dealFreshRack,
  dealRackWithBlend,
  findBlendForPair,
  findRackBlendPairs,
  refillRackSlots,
} from './deck.js';
import {
  applyHintCost,
  hintCostPoints,
  pointsForBlendFusion,
  winBonusForAttemptsLeft,
} from './scoring.js';

export const BLENDSMITH_TARGET_BLENDS = 8;
export const BLENDSMITH_TOTAL_ATTEMPTS = 12;

// newBlendGame — a fresh round: seeded rack, full attempts, empty brew book.
export function newBlendGame(seed) {
  const rng = createSeededRng(seed);
  const dealt = dealFreshRack(rng, []);
  return {
    seed,
    rng,
    rack: dealt.rack,
    usedBlendWords: dealt.usedBlendWords,
    selected: [],
    brewed: [],
    score: 0,
    attemptsLeft: BLENDSMITH_TOTAL_ATTEMPTS,
    phase: 'playing',
    consecutiveFuses: 0,
    feedback: {
      text: 'Pick two cards that fuse into one new word.',
      kind: 'info',
    },
    hint: null,
    lastFuse: null,
    winBonus: 0,
  };
}

// restartBlendGame — reset the same state object in place for PLAY AGAIN.
export function restartBlendGame(state, seed) {
  const fresh = newBlendGame(seed === undefined ? state.seed : seed);
  Object.keys(fresh).forEach((key) => {
    state[key] = fresh[key];
  });
  return state;
}

// redealRackWithBlend — re-deal the rack so it contains one named blend.
// Screenshot staging only; the deal still runs through the deck.
export function redealRackWithBlend(state, blendWord) {
  const dealt = dealRackWithBlend(state.rng, blendWord);
  state.rack = dealt.rack;
  state.usedBlendWords = dealt.usedBlendWords;
  state.selected = [];
  return state;
}

// selectBlendCard — toggle one rack card in the two-card selection.
export function selectBlendCard(state, index) {
  if (state.phase !== 'playing') return { ok: false, reason: 'over' };
  if (index < 0 || index >= BLENDSMITH_RACK_SIZE) {
    return { ok: false, reason: 'out-of-range' };
  }
  const at = state.selected.indexOf(index);
  if (at >= 0) {
    state.selected.splice(at, 1);
    return { ok: true, action: 'deselected', selected: state.selected.slice() };
  }
  if (state.selected.length >= 2) {
    state.selected = [state.selected[1], index];
  } else {
    state.selected.push(index);
  }
  return { ok: true, action: 'selected', selected: state.selected.slice() };
}

// clearBlendSelection — drop the current two-card pick (Esc).
export function clearBlendSelection(state) {
  state.selected = [];
  return state;
}

// findAvailableBlendPairs — fusable pairs on the rack right now.
export function findAvailableBlendPairs(state) {
  return findRackBlendPairs(state.rack);
}

// tryBlendFuse — fuse the two selected cards. A real blend brews: points,
// a fresh pair is dealt into the freed slots, and 8 brews wins the round.
// A miss shakes the cards and costs one of the 12 attempts.
export function tryBlendFuse(state) {
  if (state.phase !== 'playing') return { ok: false, reason: 'over' };
  if (state.selected.length !== 2) {
    state.feedback = {
      text: 'Pick two cards first — click two word cards, then FUSE.',
      kind: 'info',
    };
    return { ok: false, reason: 'need-two' };
  }
  const [first, second] = state.selected;
  const wordA = state.rack[first];
  const wordB = state.rack[second];
  const blend = findBlendForPair(wordA, wordB);
  if (!blend) {
    state.attemptsLeft -= 1;
    state.consecutiveFuses = 0;
    state.selected = [];
    state.hint = null;
    if (state.attemptsLeft <= 0) {
      state.phase = 'lost';
      state.feedback = {
        text: "Out of attempts — the forge goes cold.",
        kind: 'bad',
      };
      return { ok: false, reason: 'no-blend', lost: true };
    }
    state.feedback = {
      text: "No blend — those words don't fuse.",
      kind: 'bad',
    };
    return { ok: false, reason: 'no-blend', attemptsLeft: state.attemptsLeft };
  }
  const points = pointsForBlendFusion(blend, state.consecutiveFuses);
  state.consecutiveFuses += 1;
  state.score += points;
  const brewed = {
    a: blend.a,
    b: blend.b,
    word: blend.word,
    clue: blend.clue,
    points,
  };
  state.brewed.push(brewed);
  state.lastFuse = brewed;
  state.hint = null;
  state.selected = [];
  const refilled = refillRackSlots(state.rng, state.rack, [first, second], state.usedBlendWords);
  state.rack = refilled.rack;
  state.usedBlendWords = refilled.usedBlendWords;
  if (state.brewed.length >= BLENDSMITH_TARGET_BLENDS) {
    state.winBonus = winBonusForAttemptsLeft(state.attemptsLeft);
    state.score += state.winBonus;
    state.phase = 'won';
    state.feedback = {
      text: `Master Blend! All ${BLENDSMITH_TARGET_BLENDS} blends brewed — win bonus +${state.winBonus}.`,
      kind: 'good',
    };
    return { ok: true, blend: brewed, points, won: true };
  }
  state.feedback = {
    text: `${blend.word} — ${blend.clue} (+${points})`,
    kind: 'good',
  };
  return { ok: true, blend: brewed, points };
}

// useBlendHint — reveal the clue of one blend possible from the rack.
// Costs 5 points, never costs an attempt.
export function useBlendHint(state) {
  if (state.phase !== 'playing') return { ok: false, reason: 'over' };
  const pairs = findAvailableBlendPairs(state);
  if (pairs.length === 0) {
    state.feedback = {
      text: 'No blend is possible from this rack right now.',
      kind: 'info',
    };
    return { ok: false, reason: 'no-pair' };
  }
  const pair = pairs[Math.floor(state.rng() * pairs.length)];
  state.score = applyHintCost(state.score);
  state.hint = {
    clue: pair.blend.clue,
    cost: hintCostPoints(),
    first: pair.first,
    second: pair.second,
  };
  state.feedback = {
    text: `Hint (−${hintCostPoints()} pts): ${pair.blend.clue}`,
    kind: 'info',
  };
  return { ok: true, hint: state.hint };
}

// isBlendGameOver — true once the round is won or lost.
export function isBlendGameOver(state) {
  return state.phase === 'won' || state.phase === 'lost';
}

// bestBrewedBlends — the highest-scoring brews, for the end screen.
export function bestBrewedBlends(state, count) {
  return state.brewed
    .slice()
    .sort((x, y) => y.points - x.points)
    .slice(0, count || 3);
}

// blendCatalogSize — how many blends the data file ships (sanity check).
export function blendCatalogSize() {
  return BLENDS.length;
}
