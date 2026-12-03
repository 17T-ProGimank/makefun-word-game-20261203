// Input for EMBERLEX: keyboard and mouse, one place. Typing a letter picks
// the first free tile showing it; Enter banks; Backspace unpicks the last
// letter; Q quenches; R restarts; M toggles sound.
import { CONFIG } from './config.js';

export function bindInput(game, renderer, actions) {
  const isLetter = (key) => /^[a-z]$/i.test(key);

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (game.phase === 'over' && (key === 'Enter' || key === 'r' || key === 'R')) {
      event.preventDefault();
      actions.restart();
      return;
    }
    if (game.phase === 'title' && key === 'Enter') {
      event.preventDefault();
      actions.start();
      return;
    }
    if (game.phase !== 'playing') return;
    if (isLetter(key)) {
      event.preventDefault();
      game.pickLetter(key.toUpperCase());
    } else if (key === 'Enter') {
      event.preventDefault();
      actions.bank();
    } else if (key === 'Backspace') {
      event.preventDefault();
      game.backspace();
    } else if (key === 'Escape') {
      game.clearWord();
    } else if (key === 'q' || key === 'Q') {
      actions.quench();
    } else if (key === 'r' || key === 'R') {
      actions.restart();
    } else if (key === 'm' || key === 'M') {
      actions.toggleSound();
    }
  });

  renderer.els.btnBank.addEventListener('click', () => actions.bank());
  renderer.els.btnClear.addEventListener('click', () => game.clearWord());
  renderer.els.btnQuench.addEventListener('click', () => actions.quench());
  renderer.els.btnRestart.addEventListener('click', () => actions.restart());
  renderer.els.btnSound.addEventListener('click', () => actions.toggleSound());

  // Mode buttons on the title screen.
  document.getElementById('mode-rush').addEventListener('click', () => {
    actions.pickMode('rush');
  });
  document.getElementById('mode-calm').addEventListener('click', () => {
    actions.pickMode('calm');
  });
  document.getElementById('btn-start').addEventListener('click', () => {
    actions.start();
  });
  document.getElementById('btn-again').addEventListener('click', () => {
    actions.restart();
  });
}
