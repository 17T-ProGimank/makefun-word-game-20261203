# RANSOM NOTE — six words demanded, one pile of letters

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/17T-ProGimank/makefun-word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/17T-ProGimank/makefun-word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

RANSOM NOTE is a word game about scarcity. Six words are demanded.
One pile of cut-out magazine letters is all you get. Spell the six
demands before the clock runs out — and every letter you use is gone
for good.

The pile is shared and consumable: a letter spent paying one demand
never comes back, so a long word that earns more points may eat the
only copy of a letter a later demand needs. Mixed into the pile are
**12 decoy letters** that belong to no demand at all, there to tempt a
wrong spelling and hide the real letters. The demands come from a
bank of **60 word pairs** — each pair a demand word and its clue.

**Goal:** pay all **6 demands** before the **180-second** clock runs
out. A correct word scores **10 points per letter**. A wrong word
costs **10 seconds**. A hint costs **15 points** but never costs time.
Paying everything earns a win bonus of **2 points per second left**.

## How to play

1. **Pick a demand** — click one of the six, or press keys 1–6. Its
   clue is shown.
2. **Spell it from the pile** — click letter tiles, or type A–Z.
   Each tile you pick is held in your answer.
3. **Press Enter to pay it.** A correct word scores 10 points per
   letter and its tiles leave the pile for good. A wrong word shakes
   the answer, costs 10 seconds, and spends no letters.
4. **Pay all 6 demands** before 180 seconds run out. Stuck? HINT
   (−15 pts) reveals the next unrevealed letter of the selected
   demand. Paid demands are stamped PAID in the ransom list on the
   side, with your score and the clock always visible.

## Controls

- **Click** a letter tile to add it to your answer; click a demand
  to select it.
- **Type A–Z** to add letters from the keyboard.
- **Keys 1–6** select a demand.
- **Enter** pays the selected demand with your current answer.
- **H** asks for a hint (−15 points).
- **R** restarts the round.
- **Esc** clears the current answer.

## Structure

```
RANSOM NOTE
├── README.md               this file
├── LICENSE                 MIT license
├── main.ts                 packager: copies game/ + screenshots/ to the
│                           hand-in dir and writes dossier.json
├── serve.ts                tiny static server for local playtesting
├── shots.json              the four screenshot stages (name + ?shot= query)
├── methodology.md          game design, rules, worked example, verification
├── vendor/
│   └── makefun-game.ts     vendored make.fun dossier library (kit code)
├── game/
│   ├── index.html          the page: demands, pile, controls, ransom list
│   ├── styles.css          all styling for the game
│   └── src/
│       ├── main.js         boot: wires state, rendering, input, shots
│       ├── state.js        game state: demands, pile, clock, score
│       ├── render.js       draws the board, pile, ransom list, overlays
│       ├── input.js        clicks and keyboard (1–6, A–Z, Enter, H, R, Esc)
│       ├── shots.js        deterministic ?shot= staging for screenshots
│       ├── words.js        the word bank: 60 demand word + clue pairs
│       ├── random.js       seeded dealing: demands, pile, decoys
│       ├── config.js       the numbers: 6 demands, 180s, 12 decoys, scoring
│       └── scoring.js      letter points, −10s wrong word, −15 hint, win bonus
└── screenshots/
    ├── 1-play.png          mid-game: demands, pile, score, clock
    ├── 2-pay.png           a demand just paid, its letters gone from the pile
    ├── 3-howto.png         the how-to panel open over a fresh pile
    └── 4-over.png          the end screen after the round finishes
```

## How to run

No build step, no libraries, no network — vanilla JavaScript that runs
offline in any modern desktop browser.

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Then open <http://localhost:8080> in your browser. Or open
`game/index.html` directly from disk — the game loads its ES modules
from relative paths, so it works from `file://` too.

## Screenshots

The four images in `screenshots/` are real renders of the game in
headless Chromium, staged through the game's own `?shot=` states (see
`shots.json` and `game/src/shots.js`): `1-play.png` is live mid-game
play with the score and clock visible and is the cover image;
`2-pay.png` shows a demand just paid, its letters gone from the pile;
`3-howto.png` shows the how-to panel; `4-over.png` shows the end
screen.

## Verification

Kit check (5 Dec 2026, against the bundled transcripts): 14 passed,
0 failed, 5 skipped, 5 checked at submission. The transcripts account
for over 85% authored lines (30% required). `node main.ts` runs twice
into two output dirs and writes byte-identical dossier.json (sha256
`6d0a2116eb0d0c3c4fb4419d9ef6dfeb8046ee0b14be1239684f50f1c824ae2d`).
Screenshots are 4 PNGs at 1280×800, each under 256 KiB, staged through
the `?shot=` states in `shots.json`.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 17T-ProGimank.

## Play more on make.fun

RANSOM NOTE was built for the make.fun bounty
[Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
Want to try the bounties yourself? Sign up with my referral link:
<https://make.fun/r/m4psg5rh> (referral code `m4psg5rh`).
