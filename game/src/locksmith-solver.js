// The locksmith: a beam search that plays a lock with the real rules and sets the day's par.
// Each step tries all 42 spins (any of 6 rings to any of its other 7 letters) from the best few
// dozen lines so far,
// scoring with the same scoreTurn the player gets, and steering toward the hidden keys.

import { RING_COUNT, RING_SIZE, TURN_BUDGET, scoreTurn } from './rules.js';
import { readLine, turnsBetween, wordsThroughRing } from './line-scanner.js';
import { seededRandom } from './daily-seed.js';

/** Plays `lock` to the end; returns { score, path: [{ ring, to }], words }. Deterministic per lock. */
export function solveLock(lock, lexicon, { width = 40, turns = TURN_BUDGET } = {}) {
  const rng = seededRandom(`solver:${lock.seed}`);
  const keySet = new Set(lock.keys);
  const pull = (offsets, found) => {
    let h = 0;
    lock.keys.forEach((key, k) => {
      if (!found.has(key)) h += 34 * Math.pow(0.6, turnsBetween(offsets, lock.keyOffsets[k]));
    });
    return h;
  };
  let beam = [{ offsets: lock.start.slice(), found: new Set(), score: 0, turnsLeft: turns, path: [], h: 0 }];
  for (let step = 0; step < turns * 2 && beam.some((s) => s.turnsLeft > 0); step++) {
    const children = [];
    const seen = new Set();
    for (const s of beam) {
      if (s.turnsLeft <= 0) {
        children.push(s);
        continue;
      }
      for (let ring = 0; ring < RING_COUNT; ring++) {
        for (let to = 0; to < RING_SIZE; to++) {
          if (to === s.offsets[ring]) continue;
          const offsets = s.offsets.slice();
          offsets[ring] = to;
          const fresh = [...new Set(wordsThroughRing(readLine(lock.rings, offsets), ring, lexicon))]
            .map((w) => w.toUpperCase())
            .filter((w) => !s.found.has(w));
          const turn = scoreTurn(fresh, keySet);
          const score = s.score + turn.points;
          const turnsLeft = s.turnsLeft - 1 + (turn.refund ? 1 : 0);
          const id = `${offsets.join('')}|${score}|${turnsLeft}`;
          if (seen.has(id)) continue;
          seen.add(id);
          const found = fresh.length ? new Set([...s.found, ...fresh]) : s.found;
          children.push({ offsets, found, score, turnsLeft, path: [...s.path, { ring, to }], h: score + pull(offsets, found) + rng() * 0.5 });
        }
      }
    }
    children.sort((a, b) => b.h - a.h);
    beam = children.slice(0, width);
  }
  const best = beam.reduce((a, b) => (b.score > a.score ? b : a));
  return { score: best.score, path: best.path, words: best.found.size };
}
