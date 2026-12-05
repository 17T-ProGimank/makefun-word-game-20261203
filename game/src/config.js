// Every tuning number for RANSOM NOTE in one place.

/** How many words are demanded in one game. */
export const DEMAND_COUNT = 6;

/** Seconds on the clock for the whole game. */
export const TIME_LIMIT_SECONDS = 180;

/** Extra letters mixed into the pile that belong to no answer. */
export const DECOY_LETTERS = 12;

/** Points earned per letter of a completed word. */
export const POINTS_PER_LETTER = 10;

/** Seconds lost from the clock for a wrong answer. */
export const WRONG_PENALTY_SECONDS = 10;

/** Points a hint costs. */
export const HINT_COST_POINTS = 15;

/** Bonus points per second left when all six words are spelled. */
export const WIN_BONUS_PER_SECOND = 2;

/** Shortest word allowed in the bank. */
export const WORD_MIN_LEN = 4;

/** Longest word allowed in the bank. */
export const WORD_MAX_LEN = 8;
