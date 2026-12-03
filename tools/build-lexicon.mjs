// Builds game/data/lexicon.txt, the words Spindle accepts on the reading line.
// Source: SCOWL via Debian's wamerican (/usr/share/dict/american-english); licence in README.md.
// Keeps lowercase a-z words of 3 to 6 letters (no proper nouns, no apostrophes), drops slurs,
// profanity and sexual words with their inflections, abbreviations and roman numerals, and writes
// one line per first letter so the file stays small and diff-friendly: "a: able ache acid ...".
// usage: node tools/build-lexicon.mjs [/usr/share/dict/american-english]
import { readFileSync, writeFileSync } from 'node:fs';

const source = process.argv[2] ?? '/usr/share/dict/american-english';

// Slurs, profanity and sexual words, every inflection SCOWL lists spelled out (SCOWL has no stems to
// match on). Innocent homographs stay: cocky, cockle, button, butte, niggle, night, japan, spice.
const BLOCK = new Set(`
fag fags fagged fagot fagots faggot nigger niggas nigga niggaz spic spics kike kikes chink chinks gook
gooks dyke dykes dyked twat cunt cunts wank wanks wanked whore whores slut sluts rape raped rapes raping
rapist coon coons homo homos retard jizz cum cums tit tits dick dicks dickey dickie dicky cock cocks piss
pissed pisses shit shits shitty fuck fucks fucked fucker penis penile anus anuses anal porn porno negro
wop wops gyp gyps gypped gypsy squaw squaws midget queer queers ass asses bitch bitchy boob boobs boobed
booby butt butts crap craps crappy damn damned damns clit clits orgasm orgy pimp pimps pimped prick
pricks pussy semen sperm sperms smut smuts smutty sodomy turd turds vagina hussy hooker horny wench
dyking milf milfs orgies shat goddam
`.trim().split(/\s+/));

// A strict roman numeral (xviii, clxiv ...); `mix` is the one real word in SCOWL the pattern catches.
const ROMAN = /^m{0,4}(cm|cd|d?c{0,3})(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})$/;
const ROMAN_REAL_WORDS = new Set(['mix']);

// Abbreviations, roman numerals and clipped forms SCOWL lists in lowercase: not words a player would
// call words. Reviewed by hand against the 3-4 letter entries hunspell keeps without affix flags.
const NOT_WORDS = new Set(`
abbr acct adj adv advt amt assn asst atty avdp avg bldg blvd bpm cal chem cis comm cont corp dpi esp
etc excl fem fwd gov govt hgt hoc hwy ibid ind int masc mfg min misc mpg mph natl neg obj pct pkg poss
pres ques rehi rpm rps rte secy subj tbsp tsp ttys xor conj dds dept ftps hrs incs lbs pron recd resp
tbs wkly yrs sec secs mes eds ids hes hims ops mos sos ems fer pas pis mas reis soli bani boga ani est
gen per hing nth lept tost weer noes qua viz mkay keto natl app apps
dded dding ftpers ftping ioctl stdio grep telnet xterm
`.trim().split(/\s+/));

const words = new Set();
for (const raw of readFileSync(source, 'utf8').split('\n')) {
  const w = raw.trim();
  if (!/^[a-z]{3,6}$/.test(w) || BLOCK.has(w) || NOT_WORDS.has(w)) continue;
  if (ROMAN.test(w) && !ROMAN_REAL_WORDS.has(w)) continue; // xviii, clxiv: numbers, not words
  if (!/[aeiouy]/.test(w)) continue; // brr, psst, tsp: no vowel, no word on a Spindle line
  words.add(w);
}
const byLetter = new Map();
for (const w of [...words].sort()) {
  if (!byLetter.has(w[0])) byLetter.set(w[0], []);
  byLetter.get(w[0]).push(w);
}
// The header carries SCOWL's own copyright and permission notice, since only game/ ships.
const lines = [
  '# Spindle lexicon: words of 3-6 letters from SCOWL (Spell Checker Oriented Word Lists), one line per first letter.',
  '# Copyright 2000-2011 by Kevin Atkinson. Permission to use, copy, modify, distribute and sell these word lists, the associated scripts, the output created from the scripts, and its documentation for any purpose is hereby granted without fee, provided that the above copyright notice appears in all copies and that both that copyright notice and this permission notice appear in supporting documentation. Kevin Atkinson makes no representations about the suitability of this array for any purpose. It is provided "as is" without express or implied warranty.',
  '# Parts of SCOWL derive from Moby Words II by Grady Ward, placed in the public domain. Filtered for Spindle by tools/build-lexicon.mjs.',
];
for (const [letter, list] of byLetter) lines.push(`${letter}: ${list.join(' ')}`);
writeFileSync(new URL('../game/data/lexicon.txt', import.meta.url), lines.join('\n') + '\n');
console.log(`lexicon.txt: ${words.size} words on ${byLetter.size} lines`);
