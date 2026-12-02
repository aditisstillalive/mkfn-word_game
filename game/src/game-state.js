// The round in play: where each ring sits, the spins left, the words found and the score.
// A spin sends one ring to one of its letters; the new words on the line are scored with the
// rules' scoreTurn and kept in the order found, so the panels and the end card can tell the story.

import { HINT_COUNT, MIN_WORD, RING_COUNT, RING_SIZE, TURN_BUDGET, scoreTurn } from './rules.js';
import { readLine, wordsOnLine, wordsThroughRing } from './line-scanner.js';

export class LockGame {
  constructor(lock, lexicon) {
    this.lock = lock;
    this.lexicon = lexicon;
    this.keySet = new Set(lock.keys);
    this.offsets = lock.start.slice();
    this.spinsLeft = TURN_BUDGET;
    this.spinsTaken = 0;
    this.score = 0;
    this.found = new Map(); // WORD -> { spin, points, isKey }
    this.history = [];      // one record per spin
    this.moves = [];        // [ring, to] per spin and ['hint'] per hint: enough to replay the round
    this.bestCombo = 0;
    this.selected = 0;
    this.hintsLeft = HINT_COUNT;
    this.hinted = null;     // { ring, to, points } lit by the last hint until the next spin
  }

  /** The new words a spin of `ring` to `to` would put on the line (from `from` offsets), without making it. */
  wordsFor(ring, to, from = this.offsets) {
    const offsets = from.slice();
    offsets[ring] = to;
    const onLine = wordsThroughRing(readLine(this.lock.rings, offsets), ring, this.lexicon).map((w) => w.toUpperCase());
    return [...new Set(onLine)].filter((w) => !this.found.has(w));
  }

  /** Every spin from `from` offsets with the points it would score: [{ ring, to, points }]. */
  spinsFrom(from) {
    const spins = [];
    for (let ring = 0; ring < RING_COUNT; ring++) {
      for (let to = 0; to < RING_SIZE; to++) {
        if (to !== from[ring]) spins.push({ ring, to, points: scoreTurn(this.wordsFor(ring, to, from), this.keySet).points });
      }
    }
    return spins;
  }

  /**
   * The spin worth most right now, scored by the real rules. When no single spin finds a word, the
   * first spin of the best two-spin plan, marked `setup` with what the second spin would score.
   */
  bestSpinNow() {
    const now = this.spinsFrom(this.offsets).sort((a, b) => b.points - a.points)[0];
    if (now && now.points > 0) return { ...now, setup: false };
    let best = null;
    for (const first of this.spinsFrom(this.offsets)) {
      const after = this.offsets.slice();
      after[first.ring] = first.to;
      for (const second of this.spinsFrom(after)) {
        if (second.points > 0 && (!best || second.points > best.points)) best = { ring: first.ring, to: first.to, points: second.points, setup: true };
      }
    }
    return best;
  }

  /** Spends a hint to light the best spin; null when none are left or no spin scores. */
  useHint() {
    if (this.over || this.hintsLeft <= 0 || this.hinted) return null;
    const best = this.bestSpinNow();
    if (!best) return null;
    this.hintsLeft -= 1;
    this.hinted = best;
    this.selected = best.ring;
    this.moves.push(['hint']);
    return best;
  }

  /** The six letters on the reading line. */
  line() {
    return readLine(this.lock.rings, this.offsets);
  }

  /** Every word on the line now, each marked found-this-spin, found-earlier, or (never) unfound. */
  lineWords() {
    const last = this.history[this.history.length - 1];
    const fresh = new Set(last ? last.words : []);
    return wordsOnLine(this.line(), this.lexicon).map((w) => {
      const word = w.word.toUpperCase();
      return { ...w, word, isNew: fresh.has(word), isKey: this.keySet.has(word) };
    });
  }

  get over() {
    return this.spinsLeft <= 0 || this.found.size >= this.lock.words.size;
  }

  /** Spins ring `ring` so its letter at `to` sits on the line; returns the spin's record, or null. */
  spin(ring, to) {
    if (this.over || ring < 0 || ring >= RING_COUNT || to === this.offsets[ring]) return null;
    const words = this.wordsFor(ring, to);
    this.offsets[ring] = to;
    this.selected = ring;
    this.hinted = null;
    const turn = scoreTurn(words, this.keySet);
    this.spinsTaken += 1;
    this.spinsLeft += turn.refund ? 0 : -1;
    this.score += turn.points;
    this.bestCombo = Math.max(this.bestCombo, words.length);
    for (const w of words) this.found.set(w, { spin: this.spinsTaken, points: turn.points, isKey: this.keySet.has(w) });
    const record = { ring, to, letter: this.lock.rings[ring][to], words, ...turn, keys: words.filter((w) => this.keySet.has(w)) };
    this.history.push(record);
    this.moves.push([ring, to]);
    return record;
  }

  /** Found / total words by length, 3 to 6 letters. */
  countsByLength() {
    const counts = {};
    for (let n = MIN_WORD; n <= RING_COUNT; n++) counts[n] = { found: 0, total: this.lock.wordCounts[n] };
    for (const w of this.found.keys()) counts[w.length].found += 1;
    return counts;
  }

  keysFound() {
    return this.lock.keys.filter((k) => this.found.has(k));
  }

  /** The lock's words the player never dialled, longest first (keys left out: the end card shows them). */
  missedWords(limit = 12) {
    return [...this.lock.words.keys()]
      .filter((w) => !this.found.has(w) && !this.keySet.has(w))
      .sort((a, b) => b.length - a.length || a.localeCompare(b))
      .slice(0, limit);
  }

  /** What the streak store keeps of a finished round. */
  summary() {
    return {
      score: this.score,
      par: this.lock.par,
      best: this.lock.best,
      words: this.found.size,
      keys: this.keysFound().length,
      bestCombo: this.bestCombo,
      spins: this.spinsTaken,
      hints: HINT_COUNT - this.hintsLeft,
      moves: this.moves,
    };
  }

  /** Rebuilds a round from its saved moves and hints (to resume today's lock after a reload). */
  static replay(lock, lexicon, moves) {
    const game = new LockGame(lock, lexicon);
    for (const [ring, to] of moves) {
      if (ring === 'hint') game.useHint();
      else game.spin(ring, to);
    }
    return game;
  }
}
