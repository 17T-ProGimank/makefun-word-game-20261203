// The letter tray: nine tiles, each with a letter, a point value and a
// burning fuse. Tiles are dealt from a weighted bag, drain while the round
// runs, burn out when their fuse hits zero, and are replaced when spent.
import { CONFIG, makeRng, weightedPick } from './config.js';

// One tile on the tray.
export function makeTile(letter, fuseSeconds, rng) {
  return {
    id: Math.floor(rng() * 1e9).toString(36) + letter,
    letter,
    value: CONFIG.letterValues[letter] ?? 1,
    fuse: fuseSeconds, // seconds left on the fuse
    fuseMax: fuseSeconds, // fuse length when this tile was dealt
    selected: false, // picked into the current word
    pickedSeq: 0, // pick order: 0 means not picked; the word reads in this order
    burning: false, // animation flag, set when the fuse runs out
  };
}

export function createTray(mode, seed) {
  const rng = makeRng(seed);
  const tray = {
    tiles: [],
    rng,
    mode,
    seq: 0, // counts picks so the word reads in pick order, not tray order
    fuseSecondsForLevel(level) {
      if (mode.fuseStartSeconds <= 0) return Infinity;
      const seconds = mode.fuseStartSeconds + mode.fuseStepSeconds * (level - 1);
      return Math.max(mode.fuseMinSeconds, seconds);
    },
    dealOne(level) {
      const letter = weightedPick(CONFIG.letterWeights, this.rng);
      return makeTile(letter, this.fuseSecondsForLevel(level), this.rng);
    },
    fill(level) {
      // The opening tray staggers its fuses (shortest first) so the board
      // does not all burn at once if a new player hesitates: the first tile
      // burns at about half the fuse time, the last at the full time.
      const base = this.fuseSecondsForLevel(level);
      while (this.tiles.length < CONFIG.traySize) {
        const tile = this.dealOne(level);
        if (base !== Infinity) {
          const i = this.tiles.length;
          tile.fuseMax = base;
          tile.fuse = base * (0.5 + (0.5 * i) / (CONFIG.traySize - 1));
        }
        this.tiles.push(tile);
      }
      this.ensureVowels(level);
    },
    // Replace the spent tiles (the ones picked into a banked word) with fresh
    // ones, keeping the tray full.
    replaceUsed(level) {
      for (let i = 0; i < this.tiles.length; i++) {
        if (this.tiles[i].selected) this.tiles[i] = this.dealOne(level);
      }
      this.ensureVowels(level);
    },
    // A playable tray always holds at least three vowels and three
    // consonants: without vowels a player can stare at nine consonants
    // while the fuses burn, and without consonants the vowels alone spell
    // nothing either. Neither is a puzzle; both are punishments.
    ensureVowels(level) {
      const vowels = new Set(['A', 'E', 'I', 'O', 'U']);
      const consonants = 'BCDFGHJKLMNPQRSTVWXYZ';
      let vowelCount = this.tiles.filter((t) => vowels.has(t.letter)).length;
      while (vowelCount < 3) {
        const others = this.tiles.filter((t) => !vowels.has(t.letter) && !t.selected);
        if (others.length === 0) break;
        const old = others[Math.floor(this.rng() * others.length)];
        const vowel = 'AEIOU'[Math.floor(this.rng() * 5)];
        this.tiles[this.tiles.indexOf(old)] = makeTile(vowel, this.fuseSecondsForLevel(level), this.rng);
        vowelCount++;
      }
      let consonantCount = this.tiles.filter((t) => !vowels.has(t.letter)).length;
      while (consonantCount < 3) {
        const others = this.tiles.filter((t) => vowels.has(t.letter) && !t.selected);
        if (others.length === 0) break;
        const old = others[Math.floor(this.rng() * others.length)];
        const letter = consonants[Math.floor(this.rng() * consonants.length)];
        this.tiles[this.tiles.indexOf(old)] = makeTile(letter, this.fuseSecondsForLevel(level), this.rng);
        consonantCount++;
      }
    },
    // Cool every tile's fuse by `seconds` (banking a word rekindles the board).
    coolAll(seconds) {
      for (const tile of this.tiles) {
        if (tile.fuse !== Infinity) tile.fuse = Math.min(tile.fuseMax, tile.fuse + seconds);
      }
    },
    // Drain fuses by `dt` seconds. Returns the tiles whose fuse just ran out.
    drain(dt, frozen) {
      const burned = [];
      if (frozen) return burned;
      for (const tile of this.tiles) {
        if (tile.fuse === Infinity || tile.selected) continue;
        tile.fuse -= dt;
        if (tile.fuse <= 0) burned.push(tile);
      }
      return burned;
    },
    // Swap a burned tile for a fresh one, in place.
    replaceBurned(tile, level) {
      const index = this.tiles.indexOf(tile);
      if (index !== -1) {
        this.tiles[index] = this.dealOne(level);
        this.ensureVowels(level);
      }
    },
    // The letters currently picked into the word, in the order picked.
    pickedLetters() {
      return this.tiles
        .filter((t) => t.selected)
        .sort((a, b) => a.pickedSeq - b.pickedSeq)
        .map((t) => t.letter);
    },
    // The most recently picked tile (what Backspace unpicks).
    lastPicked() {
      let last = null;
      for (const tile of this.tiles) {
        if (tile.selected && (!last || tile.pickedSeq > last.pickedSeq)) last = tile;
      }
      return last;
    },
    pick(tile) {
      tile.selected = true;
      tile.pickedSeq = ++this.seq;
    },
    unpick(tile) {
      tile.selected = false;
      tile.pickedSeq = 0;
    },
    clearPicks() {
      for (const tile of this.tiles) {
        tile.selected = false;
        tile.pickedSeq = 0;
      }
    },
    // Find an unpicked tile showing `letter` (keyboard play).
    findUnpicked(letter) {
      return this.tiles.find((t) => t.letter === letter && !t.selected);
    },
  };
  tray.fill(1);
  return tray;
}
