// RANSOM NOTE — input. One delegated click handler plus one keydown handler.
// After every action the game is re-rendered. Buttons are driven by
// data-action attributes, tiles by data-tile-id, demands by
// data-demand-index, so the renderer and the input never drift apart.
import { render } from './render.js';
import {
  pickTile,
  returnTile,
  returnLastTile,
  clearWord,
  submitWord,
  useHint,
  targetDemand,
  restart,
} from './state.js';

function startGame(state) {
  if (state.status !== 'title') return;
  state.showHowto = false;
  state.status = 'play';
  state.message = 'Click letters from the pile to spell the targeted word.';
}

function doAction(state, action, callbacks) {
  switch (action) {
    case 'start':
      startGame(state);
      break;
    case 'howto':
      state.showHowto = true;
      break;
    case 'close-howto':
      state.showHowto = false;
      break;
    case 'submit':
      submitWord(state);
      break;
    case 'hint':
      useHint(state);
      break;
    case 'restart':
      state.showHowto = false;
      restart(state);
      break;
    default:
      return;
  }
  if (callbacks && typeof callbacks.afterAction === 'function') callbacks.afterAction(state, action);
  render(state);
}

function handleKey(state, event, callbacks) {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key;

  // The how-to panel swallows keys except the ones that close it.
  if (state.showHowto) {
    if (key === 'Escape' || key === 'h' || key === 'H') {
      event.preventDefault();
      state.showHowto = false;
      render(state);
    }
    return;
  }

  if (state.status === 'title') {
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      doAction(state, 'start', callbacks);
    } else if (key === 'h' || key === 'H') {
      doAction(state, 'howto', callbacks);
    }
    return;
  }

  if (state.status === 'over') {
    if (key === 'r' || key === 'R' || key === 'Enter') {
      event.preventDefault();
      doAction(state, 'restart', callbacks);
    }
    return;
  }

  // Playing.
  if (key >= '1' && key <= '6') {
    targetDemand(state, Number(key) - 1);
    render(state);
    return;
  }
  if (key === 'Enter') {
    event.preventDefault();
    submitWord(state);
    render(state);
    return;
  }
  if (key === 'Backspace') {
    event.preventDefault();
    returnLastTile(state);
    render(state);
    return;
  }
  if (key === 'Escape') {
    clearWord(state);
    render(state);
    return;
  }
  if (key === 'h' || key === 'H') {
    useHint(state);
    render(state);
    return;
  }
  if (key === 'r' || key === 'R') {
    doAction(state, 'restart', callbacks);
    return;
  }
  if (/^[a-zA-Z]$/.test(key)) {
    const letter = key.toUpperCase();
    const tile = state.pile.find((t) => t.where === 'pile' && t.letter === letter);
    if (tile) {
      pickTile(state, tile.id);
      render(state);
    }
  }
}

/**
 * Wire all input for a game. `callbacks.afterAction(state, action)` runs
 * after any button action, before the render. Returns a teardown function.
 */
export function bindInput(state, callbacks) {
  function onClick(event) {
    const actionEl = event.target.closest('[data-action]');
    if (actionEl) {
      doAction(state, actionEl.dataset.action, callbacks);
      return;
    }
    if (state.status !== 'play' || state.showHowto) return;
    const tileEl = event.target.closest('[data-tile-id]');
    if (tileEl) {
      if (tileEl.dataset.where === 'pile') pickTile(state, tileEl.dataset.tileId);
      else if (tileEl.dataset.where === 'word') returnTile(state, tileEl.dataset.tileId);
      render(state);
      return;
    }
    const demandEl = event.target.closest('[data-demand-index]');
    if (demandEl) {
      targetDemand(state, Number(demandEl.dataset.demandIndex));
      render(state);
    }
  }

  function onKey(event) {
    handleKey(state, event, callbacks);
  }

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  return function unbindInput() {
    document.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
  };
}
