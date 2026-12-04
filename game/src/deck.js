// BLENDSMITH deck: seeded dealing for the 8-card rack.
//
// The deck owns the only randomness in the game. Every deal guarantees the
// rack holds at least two fusable pairs, so the player is never stuck with a
// dead rack, and every refill after a fuse drops in one fresh pair.

import { BLENDS, DECOYS } from './blends.js';

export const BLENDSMITH_RACK_SIZE = 8;
export const BLENDSMITH_PAIRS_PER_RACK = 2;

// createSeededRng — deterministic mulberry32 RNG so ?seed= replays a deal.
export function createSeededRng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return function nextSeededRandom() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// shuffleSeededCopy — Fisher-Yates shuffle that never mutates its input.
export function shuffleSeededCopy(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

// buildBlendLookup — index of every blend by its two parts, either order.
export function buildBlendLookup() {
  const lookup = new Map();
  for (const blend of BLENDS) {
    const key = [blend.a, blend.b].sort().join('|');
    lookup.set(key, blend);
  }
  return lookup;
}

const BLEND_LOOKUP = buildBlendLookup();

// findBlendForPair — the blend formed by two rack words, or null.
export function findBlendForPair(wordA, wordB) {
  if (!wordA || !wordB || wordA === wordB) return null;
  const key = [wordA, wordB].sort().join('|');
  return BLEND_LOOKUP.get(key) || null;
}

// findBlendByWord — look a blend up by its fused word (used by ?shot=fuse).
export function findBlendByWord(word) {
  return BLENDS.find((blend) => blend.word === word) || null;
}

// collectBlendPartWords — every word that is one half of some blend.
export function collectBlendPartWords() {
  const parts = new Set();
  for (const blend of BLENDS) {
    parts.add(blend.a);
    parts.add(blend.b);
  }
  return parts;
}

// pickSafeDecoys — decoys that can never complete a blend on the rack.
export function pickSafeDecoys(rng, count, rackWords) {
  const parts = collectBlendPartWords();
  const taken = new Set(rackWords);
  const pool = shuffleSeededCopy(
    rng,
    DECOYS.filter((word) => !parts.has(word) && !taken.has(word)),
  );
  return pool.slice(0, count);
}

// dealFreshRack — an 8-card rack with at least two fusable pairs inside.
// Returns { rack, usedBlendWords } where usedBlendWords tracks every blend
// already dealt this round so no blend is ever dealt twice.
export function dealFreshRack(rng, usedBlendWords) {
  const used = new Set(usedBlendWords || []);
  const freshBlends = shuffleSeededCopy(
    rng,
    BLENDS.filter((blend) => !used.has(blend.word)),
  ).slice(0, BLENDSMITH_PAIRS_PER_RACK);
  const rackWords = [];
  for (const blend of freshBlends) {
    used.add(blend.word);
    rackWords.push(blend.a, blend.b);
  }
  const decoys = pickSafeDecoys(
    rng,
    BLENDSMITH_RACK_SIZE - rackWords.length,
    rackWords,
  );
  rackWords.push(...decoys);
  const rack = shuffleSeededCopy(rng, rackWords);
  return { rack, usedBlendWords: Array.from(used) };
}

// dealRackWithBlend — a fresh rack guaranteed to contain one named blend
// (plus a second fusable pair and safe decoys). Screenshot staging only.
export function dealRackWithBlend(rng, blendWord) {
  const wanted = findBlendByWord(blendWord) || BLENDS[0];
  const used = new Set([wanted.word]);
  const others = shuffleSeededCopy(
    rng,
    BLENDS.filter((blend) => !used.has(blend.word)),
  ).slice(0, 1);
  const rackWords = [wanted.a, wanted.b];
  for (const blend of others) {
    used.add(blend.word);
    rackWords.push(blend.a, blend.b);
  }
  const decoys = pickSafeDecoys(
    rng,
    BLENDSMITH_RACK_SIZE - rackWords.length,
    rackWords,
  );
  rackWords.push(...decoys);
  return {
    rack: shuffleSeededCopy(rng, rackWords),
    usedBlendWords: Array.from(used),
  };
}

// refillRackSlots — after a fuse, fill the two emptied slots with the two
// halves of one fresh blend, so the rack always keeps a fusable pair.
export function refillRackSlots(rng, rack, emptyIndices, usedBlendWords) {
  const used = new Set(usedBlendWords || []);
  const fresh = shuffleSeededCopy(
    rng,
    BLENDS.filter((blend) => !used.has(blend.word)),
  )[0];
  const nextRack = rack.slice();
  if (!fresh) return { rack: nextRack, usedBlendWords: Array.from(used) };
  used.add(fresh.word);
  const halves = shuffleSeededCopy(rng, [fresh.a, fresh.b]);
  emptyIndices.forEach((slot, i) => {
    nextRack[slot] = halves[i % halves.length];
  });
  return { rack: nextRack, usedBlendWords: Array.from(used) };
}

// findRackBlendPairs — every fusable pair currently sitting on the rack.
export function findRackBlendPairs(rack) {
  const pairs = [];
  for (let i = 0; i < rack.length; i += 1) {
    for (let j = i + 1; j < rack.length; j += 1) {
      const blend = findBlendForPair(rack[i], rack[j]);
      if (blend) pairs.push({ first: i, second: j, blend });
    }
  }
  return pairs;
}
