// Scoring for EMBERLEX: letter values + length bonus, multiplied by the
// chain. The chain grows when a word starts with the last letter of the
// previous banked word, and resets when it does not.
import { CONFIG } from './config.js';

export function letterValue(letter) {
  return CONFIG.letterValues[letter] ?? 1;
}

export function wordBaseScore(word) {
  let sum = 0;
  for (const ch of word) sum += letterValue(ch);
  sum += CONFIG.lengthBonus[word.length] ?? 70;
  return sum;
}

// Chain rule: chaining needs the new word to start with the previous
// word's last letter. Returns the chain count after this word.
export function chainAfter(previousWord, newWord, currentChain) {
  if (!previousWord) return 1;
  const last = previousWord[previousWord.length - 1];
  return newWord[0] === last ? currentChain + 1 : 1;
}

// Full points for banking `word` at the given chain count.
export function scoreWord(word, chain) {
  return wordBaseScore(word) * chain;
}

// How many words of a banked list start a chain (for the stats screen).
export function countChains(words) {
  let chains = 0;
  for (let i = 1; i < words.length; i++) {
    if (words[i][0] === words[i - 1][words[i - 1].length - 1]) chains++;
  }
  return chains;
}
