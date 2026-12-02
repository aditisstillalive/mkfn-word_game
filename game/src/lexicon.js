// The lexicon: loads game/data/lexicon.txt (SCOWL words of 3-6 letters, one line per first letter)
// into a Set, and answers "is this a word?" for the line scanner and the solver.

export class Lexicon {
  constructor(words) {
    this.words = new Set(words);
    this.size = this.words.size;
  }
  /** True when `word` (any case) is an accepted word. */
  has(word) {
    return this.words.has(word.toLowerCase());
  }
  /** True when some accepted word starts with `prefix` (lowercase); built on first use. */
  hasPrefix(prefix) {
    if (!this.prefixes) {
      this.prefixes = new Set();
      for (const w of this.words) for (let i = 1; i <= w.length; i++) this.prefixes.add(w.slice(0, i));
    }
    return this.prefixes.has(prefix);
  }
  /** All words of one length, lowercase. */
  ofLength(n) {
    return [...this.words].filter((w) => w.length === n);
  }
}

/** Parses the lexicon file's text: skips # comments, reads "a: able ache ..." lines. */
export function parseLexicon(text) {
  const words = [];
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const colon = line.indexOf(':');
    for (const w of line.slice(colon + 1).trim().split(' ')) if (w) words.push(w);
  }
  return new Lexicon(words);
}

/** Fetches and parses the lexicon shipped beside the game. */
export async function loadLexicon(url = './data/lexicon.txt') {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`lexicon: ${url} answered ${response.status}`);
  return parseLexicon(await response.text());
}
