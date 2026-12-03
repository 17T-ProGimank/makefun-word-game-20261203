// EMBERLEX game state: modes, score, chain, level, embers, quench, clock,
// and the bank / burn / game-over rules. Rendering lives in render.js;
// input lives in input.js; this file only decides what happens.
import { CONFIG } from './config.js';
import { WORDS } from './words.js';
import { createTray } from './tiles.js';
import { chainAfter, scoreWord } from './scoring.js';
import { createSoundBank } from './audio.js';

export const BEST_KEY = 'emberlex-best-score';

export function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Private mode or no storage: the best score just lives for the session.
  }
}

export function createGame(onEvent) {
  const sounds = createSoundBank();
  const game = {
    phase: 'title', // title | playing | over
    mode: CONFIG.modes.rush,
    tray: null,
    score: 0,
    best: loadBest(),
    chain: 1,
    bestChain: 1,
    level: 1,
    wordsBanked: 0,
    wordsThisLevel: 0,
    embers: CONFIG.modes.rush.embers,
    quenchCharges: CONFIG.quenchPerLevel,
    quenchUntil: 0, // performance.now() ms while frozen
    clockLeft: 0, // seconds left in Calm Forge; 0 means no clock
    history: [], // { word, points, chain } newest first
    lastWord: '',
    bestWord: '',
    bestWordPoints: 0,
    newBest: false,
    seed: (Date.now() % 2147483647) || 1,
    startedAt: 0,
    frozen() {
      return performance.now() < this.quenchUntil;
    },
    clockRunning() {
      return this.mode.clockSeconds > 0 && this.phase === 'playing';
    },
    start(modeKey) {
      this.mode = CONFIG.modes[modeKey] ?? CONFIG.modes.rush;
      this.tray = createTray(this.mode, this.seed);
      this.phase = 'playing';
      this.score = 0;
      this.chain = 1;
      this.bestChain = 1;
      this.level = 1;
      this.wordsBanked = 0;
      this.wordsThisLevel = 0;
      this.embers = this.mode.embers;
      this.quenchCharges = CONFIG.quenchPerLevel;
      this.quenchUntil = 0;
      this.clockLeft = this.mode.clockSeconds;
      this.history = [];
      this.lastWord = '';
      this.bestWord = '';
      this.bestWordPoints = 0;
      this.newBest = false;
      this.startedAt = performance.now();
      onEvent({ type: 'start', mode: this.mode });
    },
    restart() {
      this.seed = (this.seed * 9301 + 49297) % 233280 + 1;
      this.start(this.mode.key);
    },
    // One frame of time passing: drain fuses, tick the clock.
    tick(dt) {
      if (this.phase !== 'playing' || !this.tray) return;
      if (this.clockRunning()) {
        this.clockLeft -= dt;
        if (this.clockLeft <= 0) {
          this.clockLeft = 0;
          this.endGame('time');
          return;
        }
      }
      if (this.mode.fuseStartSeconds > 0) {
        const burned = this.tray.drain(dt, this.frozen());
        for (const tile of burned) this.burnTile(tile);
      }
      onEvent({ type: 'tick' });
    },
    burnTile(tile) {
      if (this.phase !== 'playing') return;
      tile.burning = true;
      sounds.burn();
      this.tray.replaceBurned(tile, this.level);
      if (this.mode.burnCostsEmber) {
        this.embers -= 1;
        this.chain = 1;
        onEvent({ type: 'burn', embers: this.embers });
        if (this.embers <= 0) {
          this.endGame('embers');
          return;
        }
      } else {
        onEvent({ type: 'burn', embers: this.embers });
      }
    },
    currentWord() {
      if (!this.tray) return '';
      return this.tray.pickedLetters().join('');
    },
    pickLetter(letter) {
      if (this.phase !== 'playing' || !this.tray) return false;
      if (this.currentWord().length >= CONFIG.maxWordLength) return false;
      const tile = this.tray.findUnpicked(letter);
      if (!tile) return false;
      this.tray.pick(tile);
      sounds.pick();
      onEvent({ type: 'pick', word: this.currentWord() });
      return true;
    },
    pickTile(tile) {
      if (this.phase !== 'playing' || !this.tray) return false;
      if (tile.selected) {
        // Clicking a picked tile unpicks it only if it is the last letter.
        if (this.tray.lastPicked() === tile) {
          this.tray.unpick(tile);
          sounds.unpick();
          onEvent({ type: 'pick', word: this.currentWord() });
          return true;
        }
        return false;
      }
      if (this.currentWord().length >= CONFIG.maxWordLength) return false;
      this.tray.pick(tile);
      sounds.pick();
      onEvent({ type: 'pick', word: this.currentWord() });
      return true;
    },
    clearWord() {
      if (!this.tray) return;
      this.tray.clearPicks();
      onEvent({ type: 'pick', word: '' });
    },
    backspace() {
      if (!this.tray) return;
      const last = this.tray.lastPicked();
      if (last) {
        this.tray.unpick(last);
        sounds.unpick();
        onEvent({ type: 'pick', word: this.currentWord() });
      }
    },
    bankWord() {
      if (this.phase !== 'playing' || !this.tray) return { ok: false, reason: 'not-playing' };
      const word = this.currentWord().toLowerCase();
      if (word.length < CONFIG.minWordLength) {
        sounds.invalid();
        onEvent({ type: 'invalid', reason: 'short', word });
        return { ok: false, reason: 'short', word };
      }
      if (!WORDS.has(word)) {
        this.chain = 1;
        sounds.invalid();
        onEvent({ type: 'invalid', reason: 'not-a-word', word });
        return { ok: false, reason: 'not-a-word', word };
      }
      const nextChain = chainAfter(this.lastWord, word, this.chain);
      const chained = nextChain > this.chain;
      this.chain = nextChain;
      this.bestChain = Math.max(this.bestChain, this.chain);
      const points = scoreWord(word, this.chain);
      this.score += points;
      this.wordsBanked += 1;
      this.wordsThisLevel += 1;
      this.lastWord = word;
      if (points > this.bestWordPoints) {
        this.bestWord = word;
        this.bestWordPoints = points;
      }
      this.history.unshift({ word, points, chain: this.chain });
      if (this.history.length > 12) this.history.length = 12;
      if (this.score > this.best) {
        this.best = this.score;
        this.newBest = true;
        saveBest(this.score);
      }
      // Banking a word rekindles the board: every fuse gains time, more for
      // longer words.
      if (this.mode.coolSeconds > 0) this.tray.coolAll(this.mode.coolSeconds + word.length);
      this.tray.replaceUsed(this.level);
      sounds.bank(this.chain);
      onEvent({ type: 'bank', word, points, chain: this.chain, chained });
      if (this.wordsThisLevel >= CONFIG.wordsPerLevel && this.level < CONFIG.maxLevel) {
        this.level += 1;
        this.wordsThisLevel = 0;
        this.quenchCharges = CONFIG.quenchPerLevel;
        sounds.levelUp();
        onEvent({ type: 'level', level: this.level });
      }
      return { ok: true, word, points, chain: this.chain };
    },
    quench() {
      if (this.phase !== 'playing') return false;
      if (this.quenchCharges <= 0) return false;
      if (this.frozen()) return false;
      this.quenchCharges -= 1;
      this.quenchUntil = performance.now() + CONFIG.quenchSeconds * 1000;
      sounds.quench();
      onEvent({ type: 'quench', charges: this.quenchCharges });
      return true;
    },
    toggleSound() {
      const on = sounds.toggle();
      onEvent({ type: 'sound', enabled: on });
      return on;
    },
    endGame(reason) {
      if (this.phase !== 'playing') return;
      this.phase = 'over';
      this.tray.clearPicks();
      sounds.gameOver();
      onEvent({
        type: 'over',
        reason,
        score: this.score,
        words: this.wordsBanked,
        bestWord: this.bestWord,
        bestWordPoints: this.bestWordPoints,
        bestChain: this.bestChain,
        level: this.level,
        newBest: this.newBest,
      });
    },
    // Deterministic staged states for screenshots (?shot=...): the game
    // itself renders these, so every screenshot is a real frame of the app.
    stage(kind) {
      if (kind === 'play') {
        this.start('rush');
        // A lively mid-game: score, chain and a half-built word on the tray.
        this.score = 342;
        this.chain = 3;
        this.bestChain = 3;
        this.level = 2;
        this.wordsBanked = 7;
        this.wordsThisLevel = 2;
        this.history = [
          { word: 'ember', points: 96, chain: 3 },
          { word: 'flame', points: 84, chain: 2 },
          { word: 'forge', points: 71, chain: 1 },
          { word: 'spark', points: 63, chain: 1 },
        ];
        this.lastWord = 'ember';
        this.bestWord = 'ember';
        this.bestWordPoints = 96;
        // Stage the tray: one tile nearly burnt, two picked spelling "FI".
        const letters = ['F', 'I', 'R', 'E', 'A', 'S', 'T', 'O', 'N'];
        this.tray.tiles.forEach((tile, i) => {
          tile.letter = letters[i];
          tile.value = CONFIG.letterValues[letters[i]] ?? 1;
          tile.fuseMax = 16;
          tile.fuse = i === 3 ? 1.8 : 6 + i;
          tile.selected = i === 0 || i === 1;
          tile.pickedSeq = tile.selected ? i + 1 : 0;
        });
        onEvent({ type: 'staged', kind, message: 'FIRE +96! Chain x3 — banked EMBER' });
      } else if (kind === 'chain') {
        this.start('rush');
        // A hot streak: chain x5, a long word half-built, embers full.
        this.score = 890;
        this.chain = 5;
        this.bestChain = 5;
        this.level = 3;
        this.wordsBanked = 14;
        this.wordsThisLevel = 4;
        this.history = [
          { word: 'quench', points: 210, chain: 5 },
          { word: 'hazard', points: 148, chain: 4 },
          { word: 'danger', points: 96, chain: 3 },
          { word: 'rescue', points: 88, chain: 2 },
        ];
        this.lastWord = 'quench';
        this.bestWord = 'quench';
        this.bestWordPoints = 210;
        const letters = ['Q', 'U', 'E', 'N', 'C', 'H', 'A', 'I', 'R'];
        this.tray.tiles.forEach((tile, i) => {
          tile.letter = letters[i];
          tile.value = CONFIG.letterValues[letters[i]] ?? 1;
          tile.fuseMax = 14;
          tile.fuse = i === 7 ? 2.4 : 5 + i;
          tile.selected = i === 0 || i === 1 || i === 2;
          tile.pickedSeq = tile.selected ? i + 1 : 0;
        });
        onEvent({ type: 'staged', kind, message: 'QUENCH +210! Chain x5 — the forge is roaring' });
      } else if (kind === 'over') {
        this.start('rush');
        this.score = 1240;
        this.wordsBanked = 23;
        this.bestWord = 'quench';
        this.bestWordPoints = 210;
        this.bestChain = 5;
        this.level = 5;
        this.newBest = true;
        this.best = 1240;
        this.endGame('embers');
      } else {
        // 'title' and anything else: the plain title screen.
        this.phase = 'title';
        this.tray = createTray(CONFIG.modes.rush, 7);
        onEvent({ type: 'staged', kind: 'title' });
      }
    },
  };
  return game;
}
