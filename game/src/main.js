// EMBERLEX bootstrap: wires the game state, the renderer and the input
// together, runs the frame loop, and turns game events into visible feedback.
import { CONFIG } from './config.js';
import { createGame } from './game.js';
import { createRenderer } from './render.js';
import { bindInput } from './input.js';
import { readShotParams } from './shots.js';

let renderer = null;
let pickedMode = 'rush';
let shotFrozen = false;

function render() {
  if (!game || !renderer) return;
  renderer.renderAll();
}

function bank() {
  if (!game || !renderer) return;
  const result = game.bankWord();
  if (result.ok) {
    renderer.flashWordBar('good');
    const bar = renderer.els.currentWord.getBoundingClientRect();
    const area = document.getElementById('play-area').getBoundingClientRect();
    renderer.showPopup(
      `+${result.points}${result.chain > 1 ? `  ×${result.chain} CHAIN` : ''}`,
      bar.left - area.left + 12,
      bar.top - area.top - 30,
    );
  } else {
    renderer.flashWordBar('invalid');
  }
}

function onEvent(event) {
  if (!game || !renderer) return;
  switch (event.type) {
    case 'start':
      renderer.hideOverlays();
      renderer.setStatus(`${event.mode.label} — forge words before the letters burn!`);
      renderer.setFeedback('', 'info');
      renderer.buildTray();
      render();
      break;
    case 'pick':
      render();
      break;
    case 'bank':
      renderer.setFeedback(
        event.chained
          ? `<b>${event.word.toUpperCase()}</b> +${event.points} — chained! Chain now ×${event.chain}`
          : `<b>${event.word.toUpperCase()}</b> +${event.points} points`,
        'good',
      );
      renderer.setStatus(
        event.chained
          ? `Chained! Next word must start with ${event.word[event.word.length - 1].toUpperCase()} to keep ×${event.chain}.`
          : `Banked ${event.word.toUpperCase()}. Next word starting with ${event.word[event.word.length - 1].toUpperCase()} chains.`,
      );
      render();
      break;
    case 'invalid':
      if (event.reason === 'short') {
        renderer.setFeedback('Too short — words need at least 3 letters.', 'bad');
      } else {
        renderer.setFeedback(`<b>${event.word.toUpperCase()}</b> is not in the forge book. Chain reset.`, 'bad');
      }
      renderer.setStatus('That word did not bank — try another.');
      render();
      break;
    case 'burn':
      renderer.setFeedback(
        event.embers > 0
          ? `A letter burned to ash! ${event.embers} ember${event.embers === 1 ? '' : 's'} left.`
          : 'A letter burned to ash!',
        'bad',
      );
      renderer.setStatus('A fuse ran out — bank words faster to cool the board.');
      render();
      break;
    case 'level':
      renderer.setFeedback(`LEVEL ${event.level}! Fuses burn faster — quench refilled.`, 'info');
      renderer.setStatus(`Level ${event.level} — the forge burns hotter now.`);
      render();
      break;
    case 'quench':
      renderer.setFeedback(`QUENCHED — every fuse frozen for ${CONFIG.quenchSeconds} seconds.`, 'info');
      render();
      break;
    case 'sound':
      renderer.els.btnSound.textContent = event.enabled ? '♪ SOUND ON' : '♪ SOUND OFF';
      break;
    case 'tick':
      render();
      break;
    case 'over':
      renderer.showGameOver(event);
      renderer.setFeedback('', 'info');
      renderer.setStatus('Round over. Press R or FORGE AGAIN to play again.');
      render();
      break;
    case 'staged':
      if (event.kind === 'play' || event.kind === 'chain') {
        renderer.hideOverlays();
        renderer.setFeedback(event.message, 'good');
        renderer.setStatus(
          event.kind === 'chain'
            ? 'Chained! Next word must start with H to keep ×5.'
            : 'Chained! Next word must start with R to keep ×3.',
        );
        renderer.buildTray();
        render();
      } else if (event.kind === 'over') {
        renderer.showGameOver({
          reason: 'embers',
          score: game.score,
          words: game.wordsBanked,
          bestWord: game.bestWord,
          bestWordPoints: game.bestWordPoints,
          bestChain: game.bestChain,
          level: game.level,
          newBest: game.newBest,
        });
        render();
      } else {
        renderer.showTitle();
        renderer.buildTray();
        render();
      }
      break;
    default:
      render();
      break;
  }
}

function startGame() {
  game.start(pickedMode);
}

function restartGame() {
  game.restart();
  renderer.hideOverlays();
  renderer.buildTray();
  render();
}

// The game is created first (it fires no events until started), then the
// renderer that its events draw through.
const game = createGame(onEvent);
renderer = createRenderer(game);
renderer.els.btnSound.textContent = '♪ SOUND ON';

bindInput(game, renderer, {
  bank,
  quench: () => {
    if (game.quench()) render();
  },
  restart: restartGame,
  toggleSound: () => {
    game.toggleSound();
  },
  pickMode: (modeKey) => {
    pickedMode = modeKey;
    document.getElementById('mode-rush').classList.toggle('mode-selected', modeKey === 'rush');
    document.getElementById('mode-calm').classList.toggle('mode-selected', modeKey === 'calm');
  },
  start: startGame,
});

// Frame loop: fuse drain and clock tick.
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.5, (now - lastTime) / 1000);
  lastTime = now;
  if (game.phase === 'playing' && !shotFrozen) game.tick(dt);
  requestAnimationFrame(frame);
}

// Title screen first: a live tray behind the overlay so the game is visible.
game.stage('title');
renderer.showTitle();
render();
requestAnimationFrame(frame);

// Screenshot staging: ?shot=play / ?shot=over / ?shot=title.
const shot = readShotParams();
if (shot) {
  game.seed = shot.seed;
  shotFrozen = shot.freeze;
  game.stage(shot.shot);
}
