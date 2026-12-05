// RANSOM NOTE — boot. Parses ?shot= and ?seed=, builds the game, then
// either stages a frozen screenshot scene or starts the live loop.
import { createGame, tick } from './state.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

function parseQuery() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot') || '';
  const rawSeed = params.get('seed');
  const seed = rawSeed === null || rawSeed === '' ? 1 : Number(rawSeed);
  return { shot, seed: Number.isFinite(seed) ? Math.floor(seed) : 1 };
}

const { shot, seed } = parseQuery();
const state = createGame(seed);

if (shot) {
  // Staged scene: play the scripted moves, render once, never tick.
  stageShot(shot, state);
  render(state);
} else {
  bindInput(state, {});
  render(state);
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(1, Math.max(0, (now - last) / 1000));
    last = now;
    tick(state, dt);
    render(state);
    window.requestAnimationFrame(loop);
  };
  window.requestAnimationFrame(loop);
}
