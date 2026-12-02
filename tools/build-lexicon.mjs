// Builds game/data/lexicon.txt, the words Spindle accepts on the reading line.
// Source: SCOWL via Debian's wamerican (/usr/share/dict/american-english); licence in README.md.
// Keeps lowercase a-z words of 3 to 6 letters (no proper nouns, no apostrophes), drops a short
// blocklist of slurs and crude words, and writes one line per first letter so the file stays small
// and diff-friendly: "a: able ache acid ...".
// usage: node tools/build-lexicon.mjs [/usr/share/dict/american-english]
import { readFileSync, writeFileSync } from 'node:fs';

const source = process.argv[2] ?? '/usr/share/dict/american-english';
const BLOCK = new Set(['fag', 'fags', 'faggot', 'nigger', 'niggas', 'nigga', 'spic', 'spics', 'kike', 'kikes', 'chink', 'gook', 'gooks', 'dyke', 'dykes', 'twat', 'cunt', 'cunts', 'wank', 'whore', 'slut', 'sluts', 'rape', 'raped', 'rapes', 'rapist', 'coon', 'coons', 'homo', 'homos', 'retard', 'jizz', 'cum', 'tit', 'tits', 'dick', 'dicks', 'cock', 'cocks', 'piss', 'shit', 'shits', 'fuck', 'fucks', 'penis', 'anus', 'porn', 'negro', 'wop', 'wops']);

// Abbreviations, roman numerals and clipped forms SCOWL lists in lowercase: not words a player would
// call words. Reviewed by hand against the 3-4 letter entries hunspell keeps without affix flags.
const NOT_WORDS = new Set(`
abbr acct adj adv advt amt assn asst atty avdp avg bldg blvd bpm cal chem cis comm cont corp dpi esp
etc excl fem fwd gov govt hgt hoc hwy ibid ind int masc mfg min misc mpg mph natl neg obj pct pkg poss
pres ques rehi rpm rps rte secy subj tbsp tsp ttys xor conj dds dept ftps hrs incs lbs pron recd resp
tbs wkly yrs sec secs mes eds ids hes hims ops mos sos ems fer pas pis mas reis soli bani boga ani est
gen per hing nth lept tost weer noes qua viz mkay keto natl app apps
iii lii lvi lvii lxi lxii lxiv lxix lxvi xci xcii xciv xcix xcvi xii xiii xiv xix xvi xvii xxi xxii
xxiv xxix xxv xxvi xxx xxxi xxxv vii viii clii clix clvi clxi xxxv xxxi
`.trim().split(/\s+/));

const words = new Set();
for (const raw of readFileSync(source, 'utf8').split('\n')) {
  const w = raw.trim();
  if (!/^[a-z]{3,6}$/.test(w) || BLOCK.has(w) || NOT_WORDS.has(w)) continue;
  if (!/[aeiouy]/.test(w)) continue; // brr, psst, tsp: no vowel, no word on a Spindle line
  words.add(w);
}
const byLetter = new Map();
for (const w of [...words].sort()) {
  if (!byLetter.has(w[0])) byLetter.set(w[0], []);
  byLetter.get(w[0]).push(w);
}
const lines = ['# Spindle lexicon: SCOWL (c) 2000-2011 Kevin Atkinson, permissive licence, see README.md. 3-6 letters, one line per first letter.'];
for (const [letter, list] of byLetter) lines.push(`${letter}: ${list.join(' ')}`);
writeFileSync(new URL('../game/data/lexicon.txt', import.meta.url), lines.join('\n') + '\n');
console.log(`lexicon.txt: ${words.size} words on ${byLetter.size} lines`);
