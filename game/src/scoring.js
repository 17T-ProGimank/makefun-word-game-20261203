// Scoring for RANSOM NOTE. All numbers come from config.js so tuning in one
// place changes every score in the game.

import {
  POINTS_PER_LETTER,
  HINT_COST_POINTS,
  WIN_BONUS_PER_SECOND,
} from './config.js';

/** Points for completing a word: 10 per letter. */
export function pointsForWord(word) {
  return POINTS_PER_LETTER * word.length;
}

/** Points a hint costs. */
export function hintCost() {
  return HINT_COST_POINTS;
}

/** Win bonus: 2 points per second left on the clock. */
export function winBonus(secondsLeft) {
  return WIN_BONUS_PER_SECOND * secondsLeft;
}
