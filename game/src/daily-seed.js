// Daily and seeded puzzles: the calendar date names the day's lock, and a small deterministic
// random generator turns any seed string into the same lock on every computer.

const FIRST_LOCK_DAY = Date.UTC(2026, 11, 1); // Lock #1 opened on 1 December 2026

/** The player's local calendar date as YYYY-MM-DD. */
export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** The day before (or `days` before) a YYYY-MM-DD key. */
export function shiftDateKey(key, days) {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + days));
}

/** The daily lock's number for a date key: #1 on 2026-12-01. */
export function lockNumber(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - FIRST_LOCK_DAY) / 86400000) + 1;
}

/** A readable date for a key, e.g. "Thu 3 Dec 2026". */
export function prettyDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[date.getDay()]} ${d} ${months[m - 1]} ${y}`;
}

/** FNV-1a hash of a string to an unsigned 32-bit seed. */
export function hashSeed(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a fast seeded generator returning floats in [0, 1). */
export function seededRandom(seed) {
  let a = typeof seed === 'string' ? hashSeed(seed) : seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (n) => Math.floor(next() * n);
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

/** A fresh practice seed, e.g. "practice-k3f9q". */
export function practiceSeed() {
  return 'practice-' + Math.random().toString(36).slice(2, 7);
}
