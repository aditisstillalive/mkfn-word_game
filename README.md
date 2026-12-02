# Spindle — a daily word lock

[![bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/aditisstillalive/mkfn-word_game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/aditisstillalive/mkfn-word_game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

You don't type words in Spindle — you **dial** them.

Six brass rings of eight letters stand side by side. A gold reading line runs across them.
Each spin sends one ring to any of its letters. After every spin, every run of 3–6 letters on the line that
is a real word (and that you have not found yet) scores by itself. One turn that makes several new
words at once multiplies all of them (**combo ×N**), and a spin that makes three or more gives the
spin back. Three six-letter **keys** are hidden in every day's lock. You have 20 spins; a
beam-search locksmith sets the day's **par**.

- Daily lock, the same for everyone on a date (seeded from the date), plus random practice locks
- Streaks, best combo, score history and per-day results saved in the browser
- Three hints a lock (`Space`): each lights the best spin there is, or the first spin of the best
  two-spin plan when no single spin finds a word
- End card: score vs par and rank, keys found and missed, the longest words you missed, a
  seven-day chart and a spoiler-free share line
- Mouse: click any letter on a ring to spin it onto the line, or scroll a ring
- Keyboard: `←/→` or `1–6` pick a ring, type a letter (`A–Z`) to spin it on, `↑/↓` one notch;
  `Esc` or `?` rules card, `0` sound on/off

Screenshots: `node tools/make-shots.mjs` renders every `shots.json` query (`?shot=play|howto|key|end`)
in headless Chromium; each scene plays real spins through the game's own code.

## Play

    node serve.ts        # then open http://localhost:8080

No build step and no network: `game/` is plain static files.

## Hand-in

`main.ts` copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (or `/output`) and writes
`dossier.json` with the kit's `vendor/makefun-game.ts`.

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

## Word list

`game/data/lexicon.txt` is built by `tools/build-lexicon.mjs` from SCOWL (Spell Checker Oriented
Word Lists, Kevin Atkinson, as shipped in Debian's `wamerican` package): lowercase a–z words of
3–6 letters. SCOWL licence: *Copyright 2000-2011 by Kevin Atkinson. Permission to use, copy,
modify, distribute and sell these word lists, the associated scripts, the output created from the
scripts, and its documentation for any purpose is hereby granted without fee, provided that the
above copyright notice appears in all copies and that both that copyright notice and this
permission notice appear in supporting documentation.* Parts derive from Moby Words II (public
domain). The six-letter key words in `game/src/key-words.js` are this game's own list.

## Licence

MIT, see `LICENSE`.
