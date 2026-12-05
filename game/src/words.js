// RANSOM NOTE — word bank.
// Sixty common English words with plain-English clues. Each clue is written
// to point at exactly one word in the bank, so a player can solve a demand
// from the clue alone. All words are 4-8 uppercase letters, no duplicates,
// no portmanteaus, no blends — a fresh list for this round.

import { DECOY_LETTERS } from './config.js';
import { mulberry32, shuffle } from './random.js';

export const WORD_BANK = [
  { word: 'RIVER', clue: 'It flows to the sea' },
  { word: 'FOREST', clue: 'A large area thick with trees' },
  { word: 'MOUNTAIN', clue: 'A very tall peak of rock and earth' },
  { word: 'OCEAN', clue: 'The vast salt water covering most of Earth' },
  { word: 'DESERT', clue: 'A dry sandy place with almost no rain' },
  { word: 'VALLEY', clue: 'Low land between hills or mountains' },
  { word: 'MEADOW', clue: 'A grassy field full of wildflowers' },
  { word: 'CLOUD', clue: 'A white puff drifting across the sky' },
  { word: 'STORM', clue: 'Heavy rain with thunder and lightning' },
  { word: 'RAINBOW', clue: 'A colourful arc seen after rain in sunshine' },
  { word: 'SUNSET', clue: 'The sun going down at the end of the day' },
  { word: 'ISLAND', clue: 'Land with water all around it' },
  { word: 'BRIDGE', clue: 'It carries a road across a river' },
  { word: 'GARDEN', clue: 'A plot where flowers and vegetables grow' },
  { word: 'BANANA', clue: 'A curved yellow fruit you peel' },
  { word: 'ORANGE', clue: 'A round citrus fruit, also a colour' },
  { word: 'POTATO', clue: 'A starchy vegetable that grows underground' },
  { word: 'CARROT', clue: 'An orange root vegetable rabbits love' },
  { word: 'CHEESE', clue: 'A dairy food made from curdled milk' },
  { word: 'BREAD', clue: 'Baked dough, sliced for sandwiches' },
  { word: 'BUTTER', clue: 'A spread churned from cream' },
  { word: 'HONEY', clue: 'Sweet golden food made by bees' },
  { word: 'APPLE', clue: 'A round fruit that keeps the doctor away' },
  { word: 'GRAPES', clue: 'Small round fruit that grows in bunches on a vine' },
  { word: 'LEMON', clue: 'A sour yellow citrus fruit' },
  { word: 'ONION', clue: 'A bulb vegetable that makes your eyes water' },
  { word: 'TOMATO', clue: 'A red fruit often sliced into salads' },
  { word: 'COFFEE', clue: 'A hot drink brewed from roasted beans' },
  { word: 'SUGAR', clue: 'Sweet crystals stirred into tea' },
  { word: 'WINDOW', clue: 'A glass opening that lets light into a room' },
  { word: 'KITCHEN', clue: 'The room where meals are cooked' },
  { word: 'BEDROOM', clue: 'The room where you sleep' },
  { word: 'PILLOW', clue: 'A soft cushion you rest your head on' },
  { word: 'BLANKET', clue: 'A warm cover you sleep under' },
  { word: 'CANDLE', clue: 'A wax stick with a wick that burns' },
  { word: 'MIRROR', clue: 'A polished surface that shows your reflection' },
  { word: 'CURTAIN', clue: 'Cloth hung to cover a window' },
  { word: 'STAIRS', clue: 'Steps that take you up to the next floor' },
  { word: 'HAMMER', clue: 'A tool for driving in nails' },
  { word: 'LADDER', clue: 'A frame of rungs you climb to reach high places' },
  { word: 'SCISSORS', clue: 'A cutting tool with two blades and handles' },
  { word: 'WRENCH', clue: 'A tool that grips and turns nuts and bolts' },
  { word: 'DRILL', clue: 'A tool that bores holes' },
  { word: 'ROPE', clue: 'A thick cord used for tying or pulling' },
  { word: 'CHAIN', clue: 'A row of metal links' },
  { word: 'TICKET', clue: 'A slip of paper that admits you to a show or a train' },
  { word: 'PASSPORT', clue: 'The booklet you need to travel abroad' },
  { word: 'JOURNEY', clue: 'A long trip from one place to another' },
  { word: 'AIRPORT', clue: 'Where planes take off and land' },
  { word: 'STATION', clue: 'Where trains stop to pick up passengers' },
  { word: 'COMPASS', clue: 'An instrument whose needle points north' },
  { word: 'LUGGAGE', clue: 'Suitcases and bags you travel with' },
  { word: 'TIGER', clue: 'A large striped wild cat' },
  { word: 'ELEPHANT', clue: 'A huge grey animal with a trunk and tusks' },
  { word: 'PENGUIN', clue: 'A flightless black-and-white bird of the Antarctic' },
  { word: 'DOLPHIN', clue: 'A clever sea mammal that leaps from the waves' },
  { word: 'RABBIT', clue: 'A small furry animal with long ears that hops' },
  { word: 'TURTLE', clue: 'A slow reptile with a hard shell' },
  { word: 'SPARROW', clue: 'A small brown bird common in towns' },
  { word: 'MONKEY', clue: 'A tree-climbing animal with a long tail' },
];

export function dealDemands(seed) {
  const rng = mulberry32(seed);
  const shuffled = shuffle([...WORD_BANK], rng);
  return shuffled.slice(0, 6);
}

export function buildPile(demands, rng) {
  const letters = [];
  for (const demand of demands) {
    for (const letter of demand.word) {
      letters.push(letter);
    }
  }
  for (let i = 0; i < DECOY_LETTERS; i++) {
    letters.push(String.fromCharCode(65 + Math.floor(rng() * 26)));
  }
  const shuffled = shuffle(letters, rng);
  return shuffled.map((letter, index) => ({ id: 't' + index, letter }));
}
