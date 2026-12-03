# EMBERLEX — forge words before the letters burn

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/17T-ProGimank/makefun-word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/17T-ProGimank/makefun-word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Bounty:** [Build a Word Game People Want to Play](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) — $100 on [make.fun](https://make.fun/r/m4psg5rh) (referral code `m4psg5rh`).

## The game

EMBERLEX is an original word game with one twist that changes everything: **every letter tile has a burning fuse**. Nine letter tiles sit on the forge, each draining toward ash. Spell words before the letters burn — bank a word to rekindle the board, chain words letter-to-letter to multiply your score, and keep the three embers alive.

## How to play

1. **Every letter has a fuse.** Use a tile before its fuse runs out, or it burns to ash and costs an ember. Lose all three embers and the forge goes cold.
2. **Bank words of 3+ letters.** Click tiles or type letters, then press Enter (or BANK). Longer words score more — letter values plus a length bonus — and cool every fuse on the board, longer words cooling more.
3. **Chain words.** Start a word with the last letter of the last word you banked to raise the chain multiplier (×2, ×3, …). Breaking the chain resets it to ×1.
4. **Quench (Q)** freezes all fuses for 5 seconds — one charge per level. Use it when the board is about to blow.
5. **Levels.** Every 5 banked words you level up: fuses burn faster, and your quench refills.

## Modes

- **🔥 Ember Rush** — fuses burn, 3 embers, endless. How long can you keep the forge lit?
- **❄️ Calm Forge** — no burning fuses, 120 seconds on the clock. Pure word speed, best score wins.

## Controls

| Input | Action |
|---|---|
| Type letters / click tiles | Pick letters into the current word |
| Enter / BANK button | Bank the word |
| Backspace / click last picked tile | Unpick the last letter |
| Esc / CLEAR | Clear the word |
| Q | Quench (freeze all fuses 5s) |
| R | Restart the round |
| M | Toggle sound |

The game is fully offline: vanilla JS + DOM, no libraries, no network requests, no build step. Serve `game/` with any static server and open `index.html`. Sounds are synthesized with WebAudio — no audio files. Your best score is kept in `localStorage`.

## Structure

```
game/
  index.html        the page: board, side panel, title + game-over overlays
  styles.css        ember-forge look
  src/
    config.js       tuning: letter values, fuse times, modes, RNG
    words.js        the word list (~3,400 common English words, 3–8 letters)
    tiles.js        the tray: dealing, fuse drain, burning, vowel balance
    scoring.js      letter values, length bonus, chain multiplier
    game.js         state machine: bank / burn / level / quench / game over
    render.js       every DOM update, fuse bars, popups, history
    input.js        keyboard + mouse
    audio.js        synthesized WebAudio bleeps
    shots.js        deterministic ?shot= staging for screenshots
    main.js         bootstrap + frame loop + event wiring
main.ts             hand-in program: copies game/ + screenshots/, writes dossier.json
```

Screenshots are real renders of the game in headless Chromium, staged with `?shot=` (`title`, `play`, `chain`, `over`) — every staged state is produced by the game itself.

## License

MIT — see [LICENSE](LICENSE).
