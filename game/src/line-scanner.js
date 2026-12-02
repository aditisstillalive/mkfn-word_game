// The line scanner: reads the gold reading line across the rings and finds every run of 3 to 6
// letters on it that is a word. Also enumerates every word a lock can ever show, for the
// "found 12 / 57" counter and the end-of-round reveal.

import { MIN_WORD, RING_COUNT, RING_SIZE } from './rules.js';

/** The letters on the reading line for the rings' current offsets, e.g. "STRAND". */
export function readLine(rings, offsets) {
  let line = '';
  for (let i = 0; i < rings.length; i++) line += rings[i][offsets[i]];
  return line;
}

/** The letter `delta` notches from the line on ring `i` (negative: above the line). */
export function letterAt(rings, offsets, i, delta) {
  return rings[i][(((offsets[i] + delta) % RING_SIZE) + RING_SIZE) % RING_SIZE];
}

/** Every word on the line as { word, start, end } (end exclusive), longest first, then leftmost. */
export function wordsOnLine(line, lexicon) {
  const found = [];
  for (let len = line.length; len >= MIN_WORD; len--) {
    for (let start = 0; start + len <= line.length; start++) {
      const word = line.slice(start, start + len);
      if (lexicon.has(word)) found.push({ word, start, end: start + len });
    }
  }
  return found;
}

/** The words on the line whose run covers ring `ring`: the only ones a turn of that ring can create. */
export function wordsThroughRing(line, ring, lexicon) {
  const found = [];
  for (let start = Math.max(0, ring - 5); start <= ring; start++) {
    for (let end = Math.max(ring + 1, start + MIN_WORD); end <= line.length; end++) {
      const word = line.slice(start, end);
      if (lexicon.has(word)) found.push(word);
    }
  }
  return found;
}

/** Circular notch distance between two offsets on one ring. */
export function notchDistance(a, b) {
  const d = (((b - a) % RING_SIZE) + RING_SIZE) % RING_SIZE;
  return Math.min(d, RING_SIZE - d);
}

/** Spins needed to bring the line from `offsets` to `target`: one per ring that differs. */
export function turnsBetween(offsets, target) {
  let sum = 0;
  for (let i = 0; i < RING_COUNT; i++) if (offsets[i] !== target[i]) sum += 1;
  return sum;
}

/**
 * Every word the lock can ever put on the line, uppercase, mapped to its length.
 * Walks each window of rings letter by letter, pruning by the lexicon's prefixes.
 */
export function enumerateLockWords(rings, lexicon) {
  const words = new Map();
  for (let start = 0; start < rings.length; start++) {
    const walk = (ring, prefix) => {
      if (prefix.length >= MIN_WORD && lexicon.has(prefix)) words.set(prefix.toUpperCase(), prefix.length);
      if (ring >= rings.length) return;
      for (const ch of new Set(rings[ring])) {
        const next = prefix + ch.toLowerCase();
        if (lexicon.hasPrefix(next)) walk(ring + 1, next);
      }
    };
    walk(start, '');
  }
  return words;
}
