// RANSOM NOTE — staged screenshot scenes for ?shot=howto|play|pay|over.
// Each scene plays the real rules forward from a fresh seed-1 game with
// scripted moves only: no Math.random, no Date, no localStorage. The timer
// is frozen at the staged value because main.js renders once and never
// starts the loop for a shot.
import { pickTile, submitWord, targetDemand } from './state.js';

/** Spell one demand's answer from the pile and submit it. */
function payDemand(state, index) {
  targetDemand(state, index);
  const word = state.demands[index].word;
  for (const letter of word) {
    const tile = state.pile.find((t) => t.where === 'pile' && t.letter === letter);
    if (!tile) return false;
    pickTile(state, tile.id);
  }
  submitWord(state);
  return state.demands[index].paid;
}

/** Build (but do not submit) the first `count` letters of a demand. */
function buildPartial(state, index, count) {
  targetDemand(state, index);
  const word = state.demands[index].word;
  for (let i = 0; i < count && i < word.length; i += 1) {
    const tile = state.pile.find((t) => t.where === 'pile' && t.letter === word[i]);
    if (!tile) return;
    pickTile(state, tile.id);
  }
}

/**
 * Set `state` to the named scene and return the screen to show and the
 * score on display. Unknown names fall back to the title scene.
 */
export function stageShot(name, state) {
  if (name === 'howto') {
    state.status = 'title';
    state.showHowto = true;
    return { screen: 'title', best: 0 };
  }

  state.status = 'play';
  state.showHowto = false;

  if (name === 'play') {
    payDemand(state, 0);
    payDemand(state, 1);
    buildPartial(state, 2, 3);
    state.timeLeft = 96;
    state.message = 'Two demands paid. Keep spelling — every letter is gone for good.';
    return { screen: 'play', best: state.score };
  }

  if (name === 'pay') {
    payDemand(state, 0);
    payDemand(state, 1);
    payDemand(state, 2);
    state.timeLeft = 121;
    return { screen: 'play', best: state.score };
  }

  if (name === 'over') {
    payDemand(state, 0);
    payDemand(state, 1);
    payDemand(state, 2);
    payDemand(state, 3);
    payDemand(state, 4);
    state.timeLeft = 41;
    payDemand(state, 5);
    return { screen: 'over', best: state.score };
  }

  state.status = 'title';
  state.showHowto = true;
  return { screen: 'title', best: 0 };
}
