// The round in play: where each ring sits, the spins left, the words found and the score.
// A spin sends one ring to one of its letters; the new words on the line are scored with the
// rules' scoreTurn and kept in the order found, so the panels and the end card can tell the story.

import { MIN_WORD, RING_COUNT, TURN_BUDGET, scoreTurn } from './rules.js';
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
    this.moves = [];        // [ring, to] per spin, enough to replay the round
    this.bestCombo = 0;
    this.selected = 0;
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
    this.offsets[ring] = to;
    this.selected = ring;
    const onLine = wordsThroughRing(this.line(), ring, this.lexicon).map((w) => w.toUpperCase());
    const words = [...new Set(onLine)].filter((w) => !this.found.has(w));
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
      moves: this.moves,
    };
  }

  /** Rebuilds a round from its saved moves (to resume today's lock after a reload). */
  static replay(lock, lexicon, moves) {
    const game = new LockGame(lock, lexicon);
    for (const [ring, to] of moves) game.spin(ring, to);
    return game;
  }
}
