# BLENDSMITH — fuse two words into one

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/17T-ProGimank/makefun-word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/17T-ProGimank/makefun-word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

BLENDSMITH is a word game about portmanteaus — two ordinary words fused
into one real word. SMOKE + FOG makes SMOG. BREAKFAST + LUNCH makes
BRUNCH. Every round deals you a rack of 8 word cards; somewhere on that
rack hide the two halves of a real blend. Find them, fuse them in the
forge, and the new word glows while your score climbs.

The blend book holds **130 real portmanteaus**, from BRUNCH and MOTEL to
GINORMOUS and CHILLAX, plus **45 decoy words** — plain words like APPLE
and RIVER that never complete a blend, there to tempt a wrong fuse. Each
fresh pair you brew is dealt back into the rack, so the hunt never stalls.

**Goal:** brew **8 blends** before your **12 fuse attempts** run out. A
wrong pair costs one attempt. A hint costs **5 points** but never an
attempt — it reveals the clue for a blend hiding on your rack.

## How to play

1. **Pick two word cards** on the rack that fuse into one real word —
   SMOKE + FOG makes SMOG.
2. **Press FUSE** (or Enter). A real blend glows in the forge and scores;
   a miss shakes the cards and costs one of your 12 attempts.
3. **Brew 8 blends** before the attempts run out. Stuck? HINT (−5 pts)
   reveals a clue for a blend on the rack. Brewed blends are kept in the
   Brew Book on the side, with your best blends shown again on the end
   screen.

## Controls

- **Click** a card to pick it; click again to unpick it.
- **Keys 1–8** pick a card on the rack.
- **Enter** fuses the two picked cards.
- **H** asks for a hint (−5 points).
- **R** restarts the round.
- **Esc** clears the current pick.

## Structure

```
BLENDSMITH
├── README.md               this file
├── LICENSE                 MIT license
├── main.ts                 packager: copies game/ + screenshots/ to the
│                           hand-in dir and writes dossier.json
├── serve.ts                tiny static server for local playtesting
├── shots.json              the four screenshot stages (name + ?shot= query)
├── vendor/
│   └── makefun-game.ts     vendored make.fun dossier library (kit code)
├── game/
│   ├── index.html          the page: forge, rack, controls, Brew Book
│   ├── styles.css          all styling for the game
│   └── src/
│       ├── main.js         boot: wires state, rendering, input, shots
│       ├── state.js        game state: rack, attempts, score, fusing
│       ├── blends.js       the catalog: 130 blends + 45 decoys
│       ├── deck.js         seeded dealing: racks, decoys, safe pairs
│       ├── render.js       draws the board, forge, Brew Book, overlays
│       ├── input.js        clicks and keyboard (1–8, Enter, H, R, Esc)
│       ├── scoring.js      blend points and the −5 hint cost
│       └── shots.js        deterministic ?shot= staging for screenshots
└── screenshots/
    ├── 1-play.png          mid-game: score, blends, attempts, full rack
    ├── 2-fuse.png          SMOG glowing in the forge just after a fuse
    ├── 3-howto.png         the how-to panel open over a fresh rack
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
play with the score visible and is the cover image; `2-fuse.png` shows
SMOG glowing in the forge; `3-howto.png` shows the how-to panel;
`4-over.png` shows the end screen.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 17T-ProGimank.

## Play more on make.fun

BLENDSMITH was built for the make.fun bounty
[Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
Want to try the bounties yourself? Sign up with my referral link:
<https://make.fun/r/m4psg5rh> (referral code `m4psg5rh`).
