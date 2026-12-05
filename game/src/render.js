// RANSOM NOTE — renderer. Draws the whole DOM from state on every change.
// Full re-render, deterministic, textContent only (never innerHTML with
// game data). Tile look (font / rotation / paper tint) is derived from the
// tile id, so the same seed always looks the same.
import { TIME_LIMIT_SECONDS } from './config.js';

const TILE_FONTS = [
  "'Courier New', Courier, monospace",
  "Georgia, 'Times New Roman', serif",
  "'Trebuchet MS', Verdana, sans-serif",
  "'Comic Sans MS', 'Comic Sans', cursive",
  "Impact, 'Arial Black', sans-serif",
];
const TILE_TINTS = ['#fffdf4', '#fdf3d0', '#f7f3e8', '#fff6f0', '#f2f7ee'];

/** Deterministic cut-out look for a tile, from its numeric id. */
function tileStyle(tile) {
  const n = parseInt(String(tile.id).replace(/\D/g, ''), 10) || 0;
  const rotation = ((n * 37) % 11) - 5;
  return {
    transform: `rotate(${rotation}deg)`,
    fontFamily: TILE_FONTS[n % TILE_FONTS.length],
    background: TILE_TINTS[n % TILE_TINTS.length],
  };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function makeTile(tile, where) {
  const node = el('button', `tile tile-${where}`);
  node.type = 'button';
  node.dataset.tileId = tile.id;
  node.dataset.where = where;
  const style = tileStyle(tile);
  node.style.transform = style.transform;
  node.style.fontFamily = style.fontFamily;
  node.style.background = style.background;
  node.textContent = tile.letter;
  node.setAttribute('aria-label', `Letter ${tile.letter}`);
  return node;
}

function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

function renderDemands(state) {
  const box = document.getElementById('demands');
  box.replaceChildren();
  state.demands.forEach((demand, index) => {
    const card = el('article', 'demand');
    if (demand.paid) card.classList.add('paid');
    if (index === state.target && !demand.paid) card.classList.add('targeted');
    card.dataset.demandIndex = String(index);

    const head = el('div', 'demand-head');
    head.appendChild(el('span', 'demand-num', `DEMAND ${index + 1}`));
    if (demand.paid) head.appendChild(el('span', 'demand-paid-tag', 'PAID'));
    card.appendChild(head);

    card.appendChild(el('p', 'demand-clue', demand.clue));

    const pattern = el('div', 'pattern');
    demand.word.split('').forEach((letter, i) => {
      const shown = demand.paid || demand.revealed[i];
      pattern.appendChild(el('span', shown ? 'slot shown' : 'slot', shown ? letter : '_'));
    });
    card.appendChild(pattern);

    if (demand.paid) card.appendChild(el('div', 'stamp', 'PAID'));
    box.appendChild(card);
  });
}

function renderNote(state) {
  const note = document.getElementById('note');
  note.replaceChildren();
  if (state.current.length === 0) {
    note.appendChild(el('span', 'note-empty', '— click letters from the pile —'));
    return;
  }
  for (const id of state.current) {
    const tile = state.pile.find((t) => t.id === id);
    if (tile) note.appendChild(makeTile(tile, 'word'));
  }
}

function renderPile(state) {
  const pile = document.getElementById('pile');
  pile.replaceChildren();
  const inPile = state.pile.filter((tile) => tile.where === 'pile');
  if (inPile.length === 0) {
    pile.appendChild(el('span', 'pile-empty', 'The pile is empty.'));
    return;
  }
  for (const tile of inPile) pile.appendChild(makeTile(tile, 'pile'));
}

function renderTargetLine(state) {
  const line = document.getElementById('target-line');
  const demand = state.demands[state.target];
  if (!demand) {
    line.textContent = '';
    return;
  }
  line.textContent = demand.paid
    ? `Demand ${state.target + 1} is PAID — pick another.`
    : `Targeting demand ${state.target + 1}: ${demand.clue}`;
}

function howtoPanel() {
  const panel = el('div', 'panel howto-panel');
  panel.appendChild(el('h2', 'panel-title', 'HOW TO PLAY'));
  const rules = el('ul', 'howto-list');
  const items = [
    'Six words are demanded. Spell them all before the clock runs out.',
    'Click letters from the pile to build the targeted word on the note.',
    'Every letter you use is gone for good — spent letters never come back.',
    'Submit a word that matches any unpaid demand and it is PAID: +10 points per letter.',
    'A wrong word sends the letters back to the pile and costs 10 seconds.',
    'Pay all six demands to win. Seconds left are worth +2 points each.',
  ];
  for (const item of items) rules.appendChild(el('li', null, item));
  panel.appendChild(rules);
  const controls = el('ul', 'howto-list howto-controls');
  const keys = [
    'Click a demand (or press 1–6) to target it.',
    'Click pile letters, or type A–Z, to spell.',
    'Click a note letter, or press Backspace, to send it back.',
    'Enter submits. Esc clears the word. H hints (−15 pts). R restarts.',
  ];
  for (const item of keys) controls.appendChild(el('li', null, item));
  panel.appendChild(controls);
  const close = el('button', 'btn btn-big', 'CLOSE');
  close.type = 'button';
  close.dataset.action = 'close-howto';
  panel.appendChild(close);
  return panel;
}

function titlePanel() {
  const panel = el('div', 'panel title-panel');
  panel.appendChild(el('div', 'title-kicker', 'SIX WORDS ARE DEMANDED'));
  panel.appendChild(el('h1', 'title-main', 'RANSOM NOTE'));
  panel.appendChild(el('p', 'title-tag', 'One pile of cut-out magazine letters. Spell all six words before the clock runs out — every letter you use is gone for good.'));
  const row = el('div', 'panel-row');
  const start = el('button', 'btn btn-big btn-red', 'START — 3:00');
  start.type = 'button';
  start.dataset.action = 'start';
  row.appendChild(start);
  const howto = el('button', 'btn btn-big', 'HOW TO PLAY');
  howto.type = 'button';
  howto.dataset.action = 'howto';
  row.appendChild(howto);
  panel.appendChild(row);
  return panel;
}

function endPanel(state) {
  const panel = el('div', 'panel end-panel');
  const paidCount = state.demands.filter((d) => d.paid).length;
  panel.appendChild(el('h2', 'panel-title', state.won ? 'RANSOM PAID' : "TIME'S UP — THE NOTE GOES UNPAID"));
  const scoreLine = state.won
    ? `Score ${state.score} — words ${state.score - state.timeBonus} + time bonus ${state.timeBonus} (${Math.ceil(state.timeLeft)}s × 2)`
    : `Score ${state.score} — ${paidCount} of 6 words paid.`;
  panel.appendChild(el('p', 'end-score', scoreLine));
  const list = el('ul', 'end-words');
  for (const demand of state.demands) {
    list.appendChild(el('li', demand.paid ? 'paid' : 'unpaid', `${demand.paid ? '✓' : '✗'} ${demand.word} — ${demand.clue}`));
  }
  panel.appendChild(list);
  const again = el('button', 'btn btn-big btn-red', 'PLAY AGAIN (R)');
  again.type = 'button';
  again.dataset.action = 'restart';
  panel.appendChild(again);
  return panel;
}

function renderOverlay(state) {
  const overlay = document.getElementById('overlay');
  overlay.replaceChildren();
  if (state.showHowto) {
    overlay.classList.add('visible');
    overlay.appendChild(howtoPanel());
    return;
  }
  if (state.status === 'title') {
    overlay.classList.add('visible');
    overlay.appendChild(titlePanel());
    return;
  }
  if (state.status === 'over') {
    overlay.classList.add('visible');
    overlay.appendChild(endPanel(state));
    return;
  }
  overlay.classList.remove('visible');
}

/** Draw the whole game from state. Safe to call on every change. */
export function render(state) {
  const timer = document.getElementById('timer');
  timer.textContent = formatTime(state.timeLeft);
  timer.classList.toggle('low', state.timeLeft <= 30 && state.status === 'play');

  const score = document.getElementById('score');
  score.textContent = `SCORE ${state.score}`;

  const board = document.getElementById('board');
  board.classList.toggle('shake', Boolean(state.shake));

  renderDemands(state);
  renderTargetLine(state);
  renderNote(state);
  renderPile(state);

  const message = document.getElementById('message');
  message.textContent = state.message;

  const submitBtn = document.getElementById('submit-btn');
  submitBtn.disabled = state.status !== 'play' || state.current.length === 0;
  const hintBtn = document.getElementById('hint-btn');
  hintBtn.disabled = state.status !== 'play';

  renderOverlay(state);
}

export { formatTime };
