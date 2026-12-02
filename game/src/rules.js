// The rules of Spindle in one place: the lock's shape, the turn budget, and how words score.
// Every other module reads these numbers, so the how-to-play card and the scoring never disagree.

export const RING_COUNT = 6;          // rings side by side; the reading line is 6 letters long
export const RING_SIZE = 8;           // letters around each ring
export const TURN_BUDGET = 20;        // spins in one lock: any ring to any of its letters is one spin
export const MIN_WORD = 3;            // shortest run on the line that counts
export const KEY_COUNT = 3;           // six-letter keys hidden in every lock
export const HINT_COUNT = 3;          // hints per lock: each lights the best spin there is right now

/** Points for a newly found word by its length. */
export const WORD_POINTS = { 3: 3, 4: 6, 5: 10, 6: 15 };
/** Extra points for dialling one of the lock's six-letter keys. */
export const KEY_BONUS = 25;
/** A single turn that finds this many new words gives the turn back. */
export const REFUND_AT = 3;

/** Points one word is worth before the combo multiplier. */
export function wordValue(word, isKey) {
  return (WORD_POINTS[word.length] ?? 0) + (isKey ? KEY_BONUS : 0);
}

/**
 * The score of one turn: every new word's value, summed, times the number of new words
 * (two words at once ×2, three ×3 ...). Three or more also refund the turn.
 */
export function scoreTurn(newWords, keySet) {
  const base = newWords.reduce((sum, w) => sum + wordValue(w, keySet.has(w)), 0);
  const mult = Math.max(1, newWords.length);
  return { base, mult, points: base * mult, refund: newWords.length >= REFUND_AT };
}

/** The day's par: half the locksmith solver's best score, rounded to 5. */
export function parFromBest(best) {
  return Math.max(5, Math.round(best / 10) * 5);
}

/** Titles by score against the day's par, lowest first. */
export const RANKS = [
  { at: 0, title: 'Fumbler' },
  { at: 0.35, title: 'Apprentice' },
  { at: 0.6, title: 'Journeyman' },
  { at: 0.85, title: 'Locksmith' },
  { at: 1.0, title: 'Master Locksmith' },
  { at: 1.5, title: 'Safecracker' },
  { at: 2.0, title: 'Vault Legend' },
];

export function rankFor(score, par) {
  const ratio = par > 0 ? score / par : 0;
  let rank = RANKS[0];
  for (const r of RANKS) if (ratio >= r.at) rank = r;
  return { ...rank, ratio };
}
