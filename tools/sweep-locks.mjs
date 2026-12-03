// Sweeps the lock builder over many daily dates: does every date get a lock, how many seeds does it
// take (against the builder's 80), how many words do locks hold, and how crowded are the rings with
// J, Q, X, V and Z. With --solve it also times the full build with the locksmith's par.
// usage: node tools/sweep-locks.mjs [days=100] [--solve]
import { readFileSync } from 'node:fs';
import { parseLexicon } from '../game/src/lexicon.js';
import { buildLock } from '../game/src/lock-builder.js';

const days = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 100);
const solve = process.argv.includes('--solve');
const lexicon = parseLexicon(readFileSync(new URL('../game/data/lexicon.txt', import.meta.url), 'utf8'));

const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const attempts = [];
const words = [];
const failed = [];
let rare = 0;
let letters = 0;
let ms = 0;
for (let i = 0; i < days; i++) {
  const key = dateKey(new Date(2026, 11, 1 + i));
  const t = performance.now();
  try {
    const lock = buildLock(key, lexicon, { solve });
    ms += performance.now() - t;
    attempts.push(lock.attempt);
    words.push(lock.words.size);
    for (const ring of lock.rings) for (const c of ring) { letters++; if ('JQXVZ'.includes(c)) rare++; }
  } catch {
    failed.push(key);
  }
}
attempts.sort((a, b) => a - b);
words.sort((a, b) => a - b);
const median = (list) => list[Math.floor(list.length / 2)];
console.log(`${days} dates from 2026-12-01: ${failed.length} without a lock${failed.length ? ` (${failed.join(', ')})` : ''}`);
console.log(`seeds used (0-based attempt): median ${median(attempts)}, max ${attempts.at(-1)} of 80`);
console.log(`words per lock: ${words[0]}..${words.at(-1)}, median ${median(words)}`);
console.log(`J/Q/X/V/Z share of ring letters: ${((100 * rare) / letters).toFixed(1)}%`);
console.log(`mean build${solve ? ' with par' : ''}: ${(ms / (days - failed.length)).toFixed(0)} ms`);
