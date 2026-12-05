# RANSOM NOTE — methodology

## The game in one paragraph

Six words are demanded. One pile of cut-out magazine letters. Spell
them all before the clock runs out — every letter you use is gone for
good. RANSOM NOTE is a word game about scarcity: the letters on the
table are the only letters you have, and paying one demand spends the
letters it is spelled with, so every word you choose changes what the
remaining demands can still be spelled with.

## The twist

The pile is shared and consumable. Most word games hand you a fresh
rack for every word; here there is exactly one pile for the whole
round. A letter used to pay a demand is removed from the pile and
never comes back. That turns spelling into planning: a long word
earns more points, but it may eat the only copy of a letter a later
demand needs. Short words are safe but score less, and the 12 decoy
letters in the pile are pure noise — letters that belong to no demand
at all, there to tempt a wrong spelling and to hide the real letters
among lookalikes.

## The rules — every number

- **Demands:** 6 words are demanded each round, drawn from a bank of
  60 word pairs (each pair is a demand word and its clue).
- **Clock:** 180 seconds. The round ends when the clock hits zero or
  when all 6 demands are paid — whichever comes first.
- **The pile:** the letters of all 6 demand words, plus 12 decoy
  letters that belong to no demand. Every letter tile can be used
  once; using it removes it from the pile for the rest of the round.
- **Scoring:** 10 points per letter of a correctly paid demand. A
  5-letter demand pays 50 points; a 4-letter demand pays 40.
- **Wrong word:** submitting a word that is not the selected demand
  costs 10 seconds off the clock. The letters stay in the pile —
  nothing is spent on a wrong word — but the clock does not forgive.
- **Hint:** pressing H reveals the next unrevealed letter of the
  selected demand, shown in its letter pattern, and costs 15
  points. Hints never cost time and never spend letters.
- **Win bonus:** paying all 6 demands before the clock runs out adds
  2 points per second left on the clock. Finishing with 30 seconds
  left is worth 60 bonus points on top of the letter points.
- **Losing:** if the clock reaches zero with demands unpaid, the round
  ends and the score stands as it is — no win bonus.
- **Restart:** R starts the round again with the same deal (same
  seed), so a retry is a fair rematch against the same demands.

## How a round plays

1. The game deals 6 demands, each shown with its clue, and lays out
   the pile: the demand letters shuffled together with 12 decoys.
2. Pick a demand (click it, or press keys 1–6). Its clue is shown.
3. Build the word from the pile: click letter tiles, or type A–Z.
   Each tile you pick is held in your answer; Esc clears it.
4. Press Enter to pay the demand. If the word matches the selected
   demand, its letters leave the pile for good and you score 10
   points per letter. If it does not match, you lose 10 seconds and
   try again.
5. Stuck on a demand? H spends 15 points to reveal its next
   unrevealed letter in the letter pattern. The letters are still
   yours to find.
6. Pay all 6 demands before 180 seconds run out and the win bonus
   (2 points per second left) is added to your score.

## Worked example

A generic walkthrough, using example words to show the arithmetic
(not a claim about any particular deal):

1. The pile holds the letters for RIVER, CANDLE and four other
   demands, plus 12 decoys. The clock reads 180 seconds, the score
   reads 0.
2. You select the first demand and spell RIVER from the pile. RIVER
   is 5 letters, so paying it scores 5 × 10 = 50 points. The R, I,
   V, E and R tiles leave the pile — the second R is gone too, and
   no later demand can use it.
3. You select the next demand and spell CANDLE. CANDLE is 6 letters,
   so paying it scores 6 × 10 = 60 points. Score so far: 110. The
   C, A, N, D, L and E tiles leave the pile.
4. On a later demand you submit a wrong word. The clock loses 10
   seconds; the letters stay in the pile and you try again.
5. On another demand you are stuck and press H. The next
   unrevealed letter appears in the demand's pattern and 15 points
   come off your score.
6. You pay the last demand with 30 seconds left on the clock. The
   win bonus is 30 × 2 = 60 points, added to the letter points minus
   any hint costs.

## Worked example — seed 1 deal (verified by coordinator)

Procedure: the coordinator loaded the game with `?shot=play&seed=1`
and read the 6 demands dealt for seed 1. Verified 5 Dec 2026 by
running the real deal code (`dealDemands(1)`): the demands, in
dealt order, are TURTLE, LADDER, ONION, PASSPORT, GARDEN, BANANA —
37 demand letters in all, so the pile holds 37 + 12 decoy letters =
49 tiles. Paying all six scores 60 + 60 + 50 + 80 + 60 + 60 = 370
letter points, plus the win bonus of 2 points per second left.

| # | Demand | Letters | Points (10/letter) |
|---|--------|---------|--------------------|
| 1 | TURTLE | 6 | 60 |
| 2 | LADDER | 6 | 60 |
| 3 | ONION | 5 | 50 |
| 4 | PASSPORT | 8 | 80 |
| 5 | GARDEN | 6 | 60 |
| 6 | BANANA | 6 | 60 |
| **Total** | | **37** | **370** |

## Verification

The coordinator runs these checks before the entry is submitted:

- **Determinism:** the same seed deals the same 6 demands and the
  same pile every time — loading `?shot=play&seed=1` twice shows the
  same demands, the same pile, and the same clock. Verified 5 Dec
  2026: `node main.ts` run twice into two output dirs writes
  byte-identical dossier.json (sha256
  `6d0a2116eb0d0c3c4fb4419d9ef6dfeb8046ee0b14be1239684f50f1c824ae2d`,
  1,065,432 bytes).
- **Kit check:** the entry passes the kit's checks (run 5 Dec 2026
  against the bundled transcripts: 14 passed, 0 failed, 5 skipped,
  5 checked at submission; the transcripts account for over 85%
  authored lines, 30% required).
- **Screenshot sizes:** exactly 4 screenshots in `screenshots/`,
  each a PNG or JPEG no larger than 262,144 bytes, staged through
  the `?shot=` states listed in `shots.json`.
- **Dossier:** `node main.ts` writes `dossier.json` into the
  hand-in directory without refusal; the dossier caps are a 163,840
  byte text budget, at most 4 screenshots of 262,144 bytes each, and
  a game tree of at most 993 files / 50,331,648 bytes with no path
  over 1,000 bytes.
- **Rules spot-check:** paying a demand removes its letters from the
  pile; a wrong word costs 10 seconds and spends no letters; a hint
  costs 15 points; the win bonus is 2 points per second left.
