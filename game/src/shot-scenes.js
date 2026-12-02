// Screenshot scenes: ?shot=howto|play|key|end sets the game up for its maker's screenshots by
// playing real spins through the real game (the locksmith's route, or a greedy player for the
// past week's history), so every shot is the app's own render of a state a player can reach.

import { LockGame } from './game-state.js';
import { buildLock } from './lock-builder.js';
import { shiftDateKey } from './daily-seed.js';
import { recordResult } from './streak-store.js';
import { RING_COUNT, RING_SIZE } from './rules.js';
import { setMuted } from './sound.js';

/** A one-spin-ahead player: takes the spin worth most now; `skill` 0..1 sometimes picks the second best. */
export function playGreedy(game, rng, skill = 1) {
  while (!game.over) {
    const options = [];
    for (let ring = 0; ring < RING_COUNT; ring++) {
      for (let to = 0; to < RING_SIZE; to++) {
        if (to === game.offsets[ring]) continue;
        const trial = LockGame.replay(game.lock, game.lexicon, [...game.moves, [ring, to]]);
        options.push({ ring, to, gain: trial.score - game.score + rng() });
      }
    }
    options.sort((a, b) => b.gain - a.gain);
    const pick = rng() < skill ? options[0] : options[1 + Math.floor(rng() * 4)];
    game.spin(pick.ring, pick.to);
  }
  return game;
}

/**
 * Plays the past `days` daily locks (skipping one, so the chart shows a gap) into the streak store:
 * each follows a different stretch of that day's locksmith route (2 to 12 spins), then a greedy
 * player finishes it, so the week ranges from well under par to over it, as a learning player's would.
 */
function seedWeek(app, days) {
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const leads = [2, 6, 4, 10, 8, 12];
  for (let i = days; i >= 1; i--) {
    if (i === 5) continue;
    const key = shiftDateKey(app.dateKey, -i);
    const lock = buildLock(key, app.lexicon);
    const head = lock.bestPath.slice(0, leads[days - i]).map(({ ring, to }) => [ring, to]);
    const game = playGreedy(LockGame.replay(lock, app.lexicon, head), rng, 0.8);
    recordResult(key, game.summary());
  }
}

/** Follows the locksmith's route until `stop(record, game)` says to. */
function followRoute(app, api, stop) {
  for (const { ring, to } of app.lock.bestPath) {
    const record = api.spin(ring, to);
    if (record && stop(record, app.game)) return;
  }
}

/**
 * The spin number on the locksmith's route that `rate(record)` likes best between spins `from`
 * and `to` (a rating of -Infinity rules a spin out); played out on a scratch copy of the round.
 */
function pickMoment(app, from, to, rate) {
  const scratch = new LockGame(app.lock, app.lexicon);
  let best = { at: to, rating: -Infinity };
  for (const { ring, to: letter } of app.lock.bestPath) {
    const record = scratch.spin(ring, letter);
    const at = scratch.spinsTaken;
    if (!record || at < from || at > to) continue;
    const rating = rate(record);
    if (rating > best.rating) best = { at, rating };
  }
  return best.at;
}

export function runShotScene(name, app, api) {
  try { localStorage.clear(); } catch { /* storage refused: scenes still render */ }
  document.body.classList.add('shot');
  setMuted(true);
  seedWeek(app, 6);
  api.startDaily();
  if (name === 'howto') {
    // A returning player opening today's lock: streak running, no spin made yet.
    api.showHowto();
  } else if (name === 'play') {
    // The cover: the biggest combo between spins 9 and 16 that is not a key (the key has its own shot).
    const at = pickMoment(app, 9, 16, (r) => (r.keys.length ? -Infinity : r.points));
    followRoute(app, api, (r, g) => g.spinsTaken >= at);
  } else if (name === 'key') {
    const at = pickMoment(app, 6, 40, (r) => (r.keys.length ? 1000 - r.points : -Infinity));
    followRoute(app, api, (r, g) => g.spinsTaken >= at);
  } else if (name === 'end') {
    // A round that beats par without matching the locksmith: the shortest stretch of the locksmith's
    // route, finished by a greedy player, whose final score lands at or over par (tried on scratch copies).
    let finish = null;
    for (let lead = 6; lead <= app.lock.bestPath.length && !finish; lead += 2) {
      let seed = 11;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const head = app.lock.bestPath.slice(0, lead).map(({ ring, to }) => [ring, to]);
      const trial = playGreedy(LockGame.replay(app.lock, app.lexicon, head), rng, 0.9);
      if (trial.score >= app.lock.par) finish = trial.moves;
    }
    for (const [ring, to] of finish ?? app.lock.bestPath.map(({ ring, to }) => [ring, to])) api.spin(ring, to);
    api.showEnd();
  }
}
