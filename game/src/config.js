// EMBERLEX tuning: every number that shapes the game lives here, so the
// balance of one mode can be changed without touching the rules.
export const CONFIG = {
  traySize: 9, // 3 x 3 letter tray
  minWordLength: 3,
  maxWordLength: 9,

  // Letter values: common letters are cheap, rare letters pay.
  letterValues: {
    A: 1, E: 1, I: 1, O: 1, N: 1, R: 1, T: 1, L: 1, S: 1, U: 1,
    D: 2, G: 2,
    B: 3, C: 3, M: 3, P: 3,
    F: 4, H: 4, V: 4, W: 4, Y: 4,
    K: 5,
    J: 8, X: 8,
    Q: 10, Z: 10,
  },

  // How often each letter is dealt, as weights (English frequency, rounded).
  letterWeights: {
    A: 9, B: 2, C: 3, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1,
    K: 1, L: 4, M: 2, N: 7, O: 8, P: 2, Q: 1, R: 6, S: 6, T: 9,
    U: 3, V: 1, W: 2, X: 1, Y: 2, Z: 1,
  },

  // Length bonus: a word of N letters earns a flat bonus on top of its letters.
  lengthBonus: { 3: 0, 4: 5, 5: 12, 6: 22, 7: 35, 8: 50, 9: 70 },

  wordsPerLevel: 5, // bank this many words to level up
  maxLevel: 12,

  quenchSeconds: 5, // how long QUENCH freezes every fuse
  quenchPerLevel: 1, // charges refilled on each level up

  modes: {
    rush: {
      key: 'rush',
      label: 'EMBER RUSH',
      fuseStartSeconds: 28, // a fresh tile's fuse at level 1
      fuseStepSeconds: -1.5, // fuse shortens this much per level
      fuseMinSeconds: 12,
      embers: 3,
      clockSeconds: 0, // no clock: endless until the embers die
      burnCostsEmber: true,
      coolSeconds: 4, // banking a word adds this much fuse to every tile,
      // plus one more second per letter of the banked word
    },
    calm: {
      key: 'calm',
      label: 'CALM FORGE',
      fuseStartSeconds: 0, // fuses never burn in Calm Forge
      fuseStepSeconds: 0,
      fuseMinSeconds: 0,
      embers: 0,
      clockSeconds: 120, // two minutes of pure word speed
      burnCostsEmber: false,
      coolSeconds: 0,
    },
  },
};

// A tiny deterministic RNG (mulberry32) so ?shot= staging and tests replay
// the same board, while live play seeds from the clock.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one item from a weighted table using the given RNG.
export function weightedPick(weights, rng) {
  const entries = Object.entries(weights);
  let total = 0;
  for (const [, w] of entries) total += w;
  let roll = rng() * total;
  for (const [letter, w] of entries) {
    roll -= w;
    if (roll <= 0) return letter;
  }
  return entries[entries.length - 1][0];
}
