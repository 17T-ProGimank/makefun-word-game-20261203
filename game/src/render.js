// Rendering for EMBERLEX: every DOM update the game makes, in one place.
// The tray is rebuilt only when its tiles change; fuse bars update in place
// so the drain animation stays smooth.
import { CONFIG } from './config.js';

const $ = (id) => document.getElementById(id);

export function createRenderer(game) {
  const els = {
    score: $('score'),
    best: $('best'),
    level: $('level'),
    chainValue: $('chain-value'),
    tray: $('tray'),
    currentWord: $('current-word'),
    btnBank: $('btn-bank'),
    btnClear: $('btn-clear'),
    btnRestart: $('btn-restart'),
    feedback: $('feedback'),
    btnQuench: $('btn-quench'),
    quenchCount: $('quench-count'),
    btnSound: $('btn-sound'),
    embers: $('embers'),
    levelFill: $('level-fill'),
    wordsBanked: $('words-banked'),
    wordsToLevel: $('words-to-level'),
    history: $('history'),
    historyEmpty: $('history-empty'),
    modeLabel: $('mode-label'),
    clock: $('clock'),
    clockValue: $('clock-value'),
    statusLine: $('status-line'),
    overlay: $('overlay'),
    gameover: $('gameover'),
    gameoverTitle: $('gameover-title'),
    gameoverSub: $('gameover-sub'),
    finalScore: $('final-score'),
    finalWords: $('final-words'),
    finalBestWord: $('final-best-word'),
    finalChain: $('final-chain'),
    finalLevel: $('final-level'),
    finalNewbest: $('final-newbest'),
  };

  let tileNodes = new Map(); // tile id -> { root, fuseFill }
  let lastTraySignature = '';

  function traySignature() {
    if (!game.tray) return '';
    return game.tray.tiles.map((t) => `${t.id}:${t.letter}:${t.selected}`).join('|');
  }

  function buildTray() {
    els.tray.innerHTML = '';
    tileNodes = new Map();
    if (!game.tray) return;
    for (const tile of game.tray.tiles) {
      const node = document.createElement('div');
      node.className = 'tile';
      node.setAttribute('role', 'gridcell');
      node.dataset.tileId = tile.id;
      node.innerHTML =
        `<span class="value">${tile.value}</span>` +
        `<span class="letter">${tile.letter}</span>` +
        `<span class="fuse-track"><span class="fuse-fill"></span></span>`;
      node.addEventListener('click', () => game.pickTile(tile));
      els.tray.appendChild(node);
      tileNodes.set(tile.id, {
        root: node,
        fuseFill: node.querySelector('.fuse-fill'),
      });
    }
    lastTraySignature = traySignature();
  }

  function updateTray() {
    if (!game.tray) return;
    if (traySignature() !== lastTraySignature) buildTray();
    for (const tile of game.tray.tiles) {
      const entry = tileNodes.get(tile.id);
      if (!entry) continue;
      const { root, fuseFill } = entry;
      root.classList.toggle('selected', tile.selected);
      root.classList.toggle('calm-mode', game.mode.fuseStartSeconds <= 0);
      const frozen = game.frozen();
      const ratio = tile.fuse === Infinity ? 1 : Math.max(0, tile.fuse / tile.fuseMax);
      fuseFill.style.width = `${Math.round(ratio * 100)}%`;
      root.classList.toggle('fuse-low', tile.fuse !== Infinity && tile.fuse < 4 && !frozen);
      root.classList.toggle('fuse-frozen', frozen);
      if (tile.burning) {
        root.classList.add('burning');
        tile.burning = false;
      }
    }
  }

  function updateWordBar() {
    const word = game.currentWord();
    if (!word) {
      els.currentWord.innerHTML = '<span class="placeholder">type or click letters&hellip;</span>';
    } else {
      els.currentWord.textContent = word;
    }
    els.btnBank.disabled = word.length < CONFIG.minWordLength;
  }

  function flashWordBar(kind) {
    els.currentWord.classList.remove('invalid', 'good');
    void els.currentWord.offsetWidth; // restart the animation
    if (kind) els.currentWord.classList.add(kind);
  }

  function updateStats() {
    els.score.textContent = game.score;
    els.best.textContent = game.best;
    els.level.textContent = game.level;
    els.chainValue.textContent = `×${game.chain}`;
    els.chainValue.classList.toggle('chain-hot', game.chain >= 3);
    els.modeLabel.textContent = game.mode.label;
    els.embers.innerHTML = '';
    if (game.mode.embers > 0) {
      for (let i = 0; i < game.mode.embers; i++) {
        const span = document.createElement('span');
        span.textContent = '🔥';
        span.className = i < game.embers ? 'ember-lit' : 'ember-out';
        els.embers.appendChild(span);
      }
    } else {
      els.embers.textContent = '—';
    }
    const progress = Math.min(1, game.wordsThisLevel / CONFIG.wordsPerLevel);
    els.levelFill.style.width = `${Math.round(progress * 100)}%`;
    els.wordsBanked.textContent = game.wordsBanked;
    els.wordsToLevel.textContent = CONFIG.wordsPerLevel - game.wordsThisLevel;
    els.quenchCount.textContent = game.quenchCharges;
    els.btnQuench.disabled = game.quenchCharges <= 0 || game.phase !== 'playing';
    els.btnQuench.classList.toggle('frozen-active', game.frozen());
    if (game.clockRunning()) {
      els.clock.classList.remove('clock-hidden');
      const total = Math.ceil(game.clockLeft);
      els.clockValue.textContent = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
      els.clock.classList.toggle('clock-low', game.clockLeft < 15);
    } else {
      els.clock.classList.add('clock-hidden');
    }
    els.history.innerHTML = '';
    for (const entry of game.history) {
      const li = document.createElement('li');
      const word = document.createElement('span');
      word.className = 'hw';
      word.textContent = entry.word.toUpperCase();
      const points = document.createElement('span');
      points.className = 'hp';
      points.textContent = `+${entry.points}`;
      li.appendChild(word);
      if (entry.chain > 1) {
        const chain = document.createElement('span');
        chain.className = 'hc';
        chain.textContent = `chain ×${entry.chain}`;
        li.appendChild(chain);
      }
      li.appendChild(points);
      els.history.appendChild(li);
    }
    els.historyEmpty.style.display = game.history.length === 0 ? '' : 'none';
  }

  function setFeedback(html, tone) {
    els.feedback.innerHTML = html ? `<span class="fb-${tone}">${html}</span>` : '';
  }

  function setStatus(text) {
    els.statusLine.textContent = text;
  }

  function showPopup(text, x, y) {
    const pop = document.createElement('div');
    pop.className = 'score-pop';
    pop.textContent = text;
    pop.style.left = `${x}px`;
    pop.style.top = `${y}px`;
    document.getElementById('play-area').appendChild(pop);
    window.setTimeout(() => pop.remove(), 1150);
  }

  function showTitle() {
    els.overlay.classList.remove('overlay-hidden');
    els.overlay.classList.add('overlay-show');
    els.gameover.classList.add('overlay-hidden');
    els.gameover.classList.remove('overlay-show');
  }

  function showGameOver(result) {
    els.overlay.classList.add('overlay-hidden');
    els.gameover.classList.remove('overlay-hidden');
    els.gameover.classList.add('overlay-show');
    els.gameoverTitle.textContent =
      result.reason === 'time' ? 'TIME IN THE FORGE' : 'THE FORGE GOES COLD';
    els.gameoverSub.textContent =
      result.reason === 'time'
        ? 'Two minutes of forging, done — here is what you made.'
        : 'Your embers burned out.';
    els.finalScore.textContent = result.score;
    els.finalWords.textContent = result.words;
    els.finalBestWord.textContent = result.bestWord
      ? `${result.bestWord.toUpperCase()} (+${result.bestWordPoints})`
      : '—';
    els.finalChain.textContent = `×${result.bestChain}`;
    els.finalLevel.textContent = result.level;
    els.finalNewbest.textContent = result.newBest ? 'YES! 🔥' : 'No';
  }

  function hideOverlays() {
    els.overlay.classList.add('overlay-hidden');
    els.overlay.classList.remove('overlay-show');
    els.gameover.classList.add('overlay-hidden');
    els.gameover.classList.remove('overlay-show');
  }

  function renderAll() {
    updateTray();
    updateWordBar();
    updateStats();
  }

  return {
    els,
    buildTray,
    updateTray,
    updateWordBar,
    updateStats,
    renderAll,
    flashWordBar,
    setFeedback,
    setStatus,
    showPopup,
    showTitle,
    showGameOver,
    hideOverlays,
  };
}
