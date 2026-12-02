// The streak store: keeps each day's result, today's spins in progress, and the sound setting in
// localStorage, and works out the current and best streak of days played in a row.

import { shiftDateKey } from './daily-seed.js';

const STORE_KEY = 'spindle.v1';

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}');
    return { days: {}, progress: {}, settings: {}, ...data };
  } catch {
    return { days: {}, progress: {}, settings: {} };
  }
}

function save(data) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch {
    // Private windows may refuse storage: the round still plays, it just is not remembered.
  }
}

/** The finished result for a date key, or undefined. */
export function resultFor(key) {
  return load().days[key];
}

/** Records a finished daily round and clears its progress. */
export function recordResult(key, summary) {
  const data = load();
  data.days[key] = summary;
  delete data.progress[key];
  save(data);
}

/** The spins made so far today, as [ring, to] pairs. */
export function progressFor(key) {
  return load().progress[key] ?? [];
}

export function saveProgress(key, moves) {
  const data = load();
  data.progress[key] = moves;
  save(data);
}

export function setting(name, fallback) {
  return load().settings[name] ?? fallback;
}

export function saveSetting(name, value) {
  const data = load();
  data.settings[name] = value;
  save(data);
}

/** Current streak (ending today or yesterday), best streak, days played and mean score vs par. */
export function streakInfo(todayKey) {
  const days = load().days;
  const keys = Object.keys(days).sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const k of keys) {
    run = prev && shiftDateKey(prev, 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  let current = 0;
  let cursor = days[todayKey] ? todayKey : shiftDateKey(todayKey, -1);
  while (days[cursor]) {
    current += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  const beatPar = keys.filter((k) => days[k].score >= days[k].par).length;
  return { current, best, played: keys.length, beatPar };
}

/** The last `n` days ending today: [{ key, result? }], oldest first. */
export function recentDays(todayKey, n) {
  const days = load().days;
  const list = [];
  for (let i = n - 1; i >= 0; i--) {
    const key = shiftDateKey(todayKey, -i);
    list.push({ key, result: days[key] });
  }
  return list;
}
