// BLENDSMITH shots: deterministic ?shot= staging for screenshots.
//
// Every shot is produced by the game's own code paths — newBlendGame,
// selectBlendCard and tryBlendFuse — never by poking the DOM directly.
// ?seed= picks the deal; it defaults to 1 when absent.

import { findBlendByWord } from './deck.js';
import {
  findAvailableBlendPairs,
  newBlendGame,
  redealRackWithBlend,
  restartBlendGame,
  selectBlendCard,
  tryBlendFuse,
} from './state.js';

// readBlendShotParams — ?shot=play|fuse|howto|over and ?seed= from the URL.
export function readBlendShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || '1') || 1;
  return { shot, seed };
}

// brewOneRealBlend — fuse the first fusable pair on the rack, for real.
function brewOneRealBlend(state) {
  const pairs = findAvailableBlendPairs(state);
  if (pairs.length === 0) return false;
  const pair = pairs[0];
  selectBlendCard(state, pair.first);
  selectBlendCard(state, pair.second);
  const result = tryBlendFuse(state);
  return result.ok;
}

// stageBlendShot — drive the game into one fixed, screenshot-ready state.
export function stageBlendShot(state, renderer, shot) {
  restartBlendGame(state, shot.seed);

  if (shot.shot === 'play') {
    // Mid-game: three blends brewed, score above zero, rack full, and one
    // fusable pair left selected so the FUSE button reads as armed.
    for (let i = 0; i < 3; i += 1) brewOneRealBlend(state);
    const pairs = findAvailableBlendPairs(state);
    if (pairs.length > 0) {
      selectBlendCard(state, pairs[0].first);
      selectBlendCard(state, pairs[0].second);
    }
    state.feedback = {
      text: 'Three blends brewed — the forge is warming up. Keep fusing!',
      kind: 'good',
    };
    renderer.hideEnd();
    renderer.renderAll();
    return { kind: 'play', brewed: state.brewed.length, score: state.score };
  }

  if (shot.shot === 'fuse') {
    // The moment just after a successful fuse: SMOG glows in the forge
    // with its clue visible. Falls back to the first catalog blend if the
    // data file ever drops SMOG.
    const smog = findBlendByWord('SMOG');
    redealRackWithBlend(state, smog ? 'SMOG' : smog);
    const pairs = findAvailableBlendPairs(state);
    const target =
      pairs.find((pair) => pair.blend.word === 'SMOG') || pairs[0];
    if (target) {
      selectBlendCard(state, target.first);
      selectBlendCard(state, target.second);
      tryBlendFuse(state);
    }
    renderer.hideEnd();
    renderer.renderAll();
    renderer.flashForge();
    return { kind: 'fuse', word: state.lastFuse ? state.lastFuse.word : null };
  }

  if (shot.shot === 'howto') {
    // A fresh rack with the how-to panel open over it.
    renderer.hideEnd();
    renderer.renderAll();
    renderer.showHowTo();
    return { kind: 'howto' };
  }

  if (shot.shot === 'over') {
    // A won round: brew eight blends through the real fuse path, then show
    // the end screen with the final score.
    let guard = 0;
    while (state.brewed.length < 8 && state.phase === 'playing' && guard < 40) {
      guard += 1;
      if (!brewOneRealBlend(state)) break;
    }
    renderer.renderAll();
    renderer.showEnd();
    return {
      kind: 'over',
      brewed: state.brewed.length,
      score: state.score,
      phase: state.phase,
    };
  }

  // Unknown shot: just show a fresh rack.
  renderer.hideEnd();
  renderer.renderAll();
  return { kind: 'fresh' };
}

// expose for tests: a fresh game object without touching the live one.
export function freshShotGame(seed) {
  return newBlendGame(seed || 1);
}
