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
  // The pull of the keys not yet found: `has(key)` asks the child's found words without building them.
  const pull = (offsets, has) => {
    let h = 0;
    lock.keys.forEach((key, k) => {
      if (!has(key)) h += 34 * Math.pow(0.6, turnsBetween(offsets, lock.keyOffsets[k]));
    });
    return h;
  };
  // The words a spin of `ring` puts through the line, memoised: thousands of beam children share lines.
  const scans = new Map();
  const wordsThrough = (offsets, ring) => {
    const line = readLine(lock.rings, offsets);
    const id = line + ring;
    let words = scans.get(id);
    if (!words) {
      words = [...new Set(wordsThroughRing(line, ring, lexicon))].map((w) => w.toUpperCase());
      scans.set(id, words);
    }
    return words;
  };
  // Paths are linked steps ({ ring, to, prev }), rebuilt once at the end instead of copied per child.
  let beam = [{ offsets: lock.start.slice(), found: new Set(), score: 0, turnsLeft: turns, step: null, h: 0 }];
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
          const fresh = wordsThrough(offsets, ring).filter((w) => !s.found.has(w));
          const turn = scoreTurn(fresh, keySet);
          const score = s.score + turn.points;
          const turnsLeft = s.turnsLeft - 1 + (turn.refund ? 1 : 0);
          const id = `${offsets.join('')}|${score}|${turnsLeft}`;
          if (seen.has(id)) continue;
          seen.add(id);
          // A child keeps its parent's found set and its own fresh words; the merged Set is built
          // only for the few dozen children that survive pruning (below), not for every candidate.
          const has = (w) => s.found.has(w) || fresh.includes(w);
          children.push({ offsets, found: s.found, fresh, score, turnsLeft, step: { ring, to, prev: s.step }, h: score + pull(offsets, has) + rng() * 0.5 });
        }
      }
    }
    children.sort((a, b) => b.h - a.h);
    beam = children.slice(0, width);
    for (const child of beam) {
      if (child.fresh?.length) child.found = new Set([...child.found, ...child.fresh]);
      child.fresh = null;
    }
  }
  const best = beam.reduce((a, b) => (b.score > a.score ? b : a));
  const path = [];
  for (let s = best.step; s; s = s.prev) path.unshift({ ring: s.ring, to: s.to });
  return { score: best.score, path, words: best.found.size };
}
