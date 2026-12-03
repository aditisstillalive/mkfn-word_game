// The lock builder: turns a seed into one Spindle lock. It threads three six-letter keys through
// the six rings, fills the other slots with letters drawn by how often each letter stands at that
// place in real words, picks a starting line that spells nothing and sits far from every key, and
// asks the locksmith solver for the day's par.

import { KEY_COUNT, RING_COUNT, RING_SIZE, MIN_WORD, parFromBest } from './rules.js';
import { KEY_WORDS } from './key-words.js';
import { seededRandom } from './daily-seed.js';
import { enumerateLockWords, readLine, turnsBetween, wordsOnLine, wordsThroughRing } from './line-scanner.js';
import { solveLock } from './locksmith-solver.js';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
const placeWeights = new WeakMap();

/** How often each letter stands at each of the line's six places, over every word laid at every start. */
function letterWeightsByPlace(lexicon) {
  if (placeWeights.has(lexicon)) return placeWeights.get(lexicon);
  const weights = Array.from({ length: RING_COUNT }, () => Object.fromEntries([...ALPHABET].map((c) => [c, 1])));
  for (const w of lexicon.words) {
    for (let start = 0; start + w.length <= RING_COUNT; start++) {
      for (let j = 0; j < w.length; j++) weights[start + j][w[j]] += 1;
    }
  }
  placeWeights.set(lexicon, weights);
  return weights;
}

/**
 * How strongly filler letters follow real-word frequency: 1 copies it (too wordy, 500+ words a
 * lock), 0 ignores it (uniform: J, Q, X, V and Z were 16% of ring letters). Measured over 100
 * dates (2026-12-01 on): 0.2 brings those five to 12%, keeps every lock in 158-330 words and needs
 * at most 24 seeds; sqrt (0.5) is so wordy that 35 dates found no lock in range within 40 seeds.
 * Re-run with: node tools/sweep-locks.mjs 100
 */
export const FILLER_DAMPING = 0.2;

/** Seeds tried per lock before giving up: twice the worst case the 100-date sweep has needed. */
const MAX_ATTEMPTS = 80;

function drawWeighted(rng, weights, exclude, damping) {
  let total = 0;
  for (const c of ALPHABET) if (!exclude.has(c)) total += weights[c] ** damping;
  let roll = rng() * total;
  for (const c of ALPHABET) {
    if (exclude.has(c)) continue;
    roll -= weights[c] ** damping;
    if (roll <= 0) return c;
  }
  return 'e';
}

function tryBuild(rng, lexicon, seed, damping) {
  const pool = KEY_WORDS.filter((w) => lexicon.has(w));
  const keys = [];
  while (keys.length < KEY_COUNT) {
    const w = rng.pick(pool);
    if (!keys.includes(w)) keys.push(w);
  }
  const slots = Array.from({ length: RING_COUNT }, () => Array(RING_SIZE).fill(null));
  const keyOffsets = keys.map(() => Array(RING_COUNT).fill(0));
  for (let i = 0; i < RING_COUNT; i++) {
    keys.forEach((key, k) => {
      let at = slots[i].indexOf(key[i]);
      if (at < 0) {
        const empty = slots[i].map((c, j) => (c === null ? j : -1)).filter((j) => j >= 0);
        at = rng.pick(empty);
        slots[i][at] = key[i];
      }
      keyOffsets[k][i] = at;
    });
  }
  const weights = letterWeightsByPlace(lexicon);
  for (let i = 0; i < RING_COUNT; i++) {
    for (let j = 0; j < RING_SIZE; j++) {
      if (slots[i][j] === null) slots[i][j] = drawWeighted(rng, weights[i], new Set(slots[i]), damping);
    }
  }
  const rings = slots.map((s) => s.join('').toUpperCase());
  const words = enumerateLockWords(rings, lexicon);
  if (words.size < 150 || words.size > 330) return null;

  for (let tries = 0; tries < 80; tries++) {
    const start = Array.from({ length: RING_COUNT }, () => rng.int(RING_SIZE));
    const quiet = wordsOnLine(readLine(rings, start), lexicon).length === 0;
    const far = keyOffsets.every((target) => turnsBetween(start, target) >= 5);
    if (quiet && far && openingSpins(rings, start, lexicon) >= 4) {
      return { seed, rings, start, keys: keys.map((k) => k.toUpperCase()), keyOffsets, words };
    }
  }
  return null;
}

/** How many single spins from `start` put at least one word on the line: the opening's welcome. */
function openingSpins(rings, start, lexicon) {
  let count = 0;
  for (let ring = 0; ring < RING_COUNT; ring++) {
    for (let to = 0; to < RING_SIZE; to++) {
      if (to === start[ring]) continue;
      const offsets = start.slice();
      offsets[ring] = to;
      if (wordsThroughRing(readLine(rings, offsets), ring, lexicon).length > 0) count++;
    }
  }
  return count;
}

/** Builds the lock for a seed string (a date key for the daily lock), with its par and locksmith path. */
export function buildLock(seed, lexicon, { damping = FILLER_DAMPING, solve = true } = {}) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const lock = tryBuild(seededRandom(`${seed}#${attempt}`), lexicon, seed, damping);
    if (!lock) continue;
    lock.attempt = attempt;
    lock.wordCounts = countByLength(lock.words);
    if (!solve) return lock;
    const best = solveLock(lock, lexicon);
    lock.best = best.score;
    lock.par = parFromBest(best.score);
    lock.bestPath = best.path;
    return lock;
  }
  throw new Error(`lock-builder: no lock for seed ${seed}`);
}

/** { 3: n, 4: n, 5: n, 6: n } for a word map. */
export function countByLength(words) {
  const counts = {};
  for (let n = MIN_WORD; n <= RING_COUNT; n++) counts[n] = 0;
  for (const len of words.values()) counts[len] += 1;
  return counts;
}
