// The panels around the lock: the top bar's telemetry chips, the rules card on the left, the keys
// and word log on the right, the feedback banner for the last spin, and the score-vs-par meter.

import { KEY_BONUS, MIN_WORD, REFUND_AT, RING_COUNT, TURN_BUDGET, WORD_POINTS } from './rules.js';
import { lockNumber, prettyDate } from './daily-seed.js';

const $ = (id) => document.getElementById(id);

/** The top bar: which lock this is, and the live counters. */
export function renderTopbar(app) {
  const { game, lock } = app;
  const title = app.mode === 'daily'
    ? `<span class="mode">DAILY LOCK #${lockNumber(app.dateKey)}</span> · ${prettyDate(app.dateKey)}`
    : `<span class="mode">PRACTICE LOCK</span> · ${lock.seed.replace('practice-', '').toUpperCase()}`;
  $('lock-title').innerHTML = `${title}<small>${lock.words.size} words hide in this lock · ${lock.keys.length} six-letter keys · ${TURN_BUDGET} spins</small>`;
  const chip = (value, label, cls = '') => `<div class="chip ${cls}"><b>${value}</b><span>${label}</span></div>`;
  const left = game.spinsLeft;
  $('telemetry').innerHTML = [
    chip(`${left}<small style="font-size:15px;color:var(--muted)">/${TURN_BUDGET}</small>`, 'SPINS LEFT', left <= 5 ? 'warn' : ''),
    chip(game.score, 'SCORE', game.score >= lock.par ? 'good' : ''),
    chip(lock.par, 'PAR'),
    chip(`${game.found.size}`, 'WORDS'),
    chip(app.streak.current, 'STREAK'),
  ].join('');
}

/** The always-visible rules card: the twist, the rules, the controls and the points. */
export function renderRulesPanel(app) {
  const { lock } = app;
  $('rules-panel').innerHTML = `
    <h2>How to play</h2>
    <p class="twist">You don't type words. <em>You dial them.</em></p>
    <ol class="rule-list">
      <li><i>1</i><span>Click any letter on a ring: it spins onto the <b>gold line</b>. One spin, any distance.</span></li>
      <li><i>2</i><span>Every run of <b>${MIN_WORD}–${RING_COUNT} letters</b> on the line that is a word scores by itself.</span></li>
      <li><i>3</i><span>New words from one spin <b>multiply</b>: 2 words ×2, 3 words ×3…</span></li>
      <li><i>4</i><span>${REFUND_AT}+ words in one spin = a <b>free spin</b>. ${lock.keys.length} hidden six-letter <b>keys</b> pay +${KEY_BONUS}.</span></li>
    </ol>
    <div class="controls">
      <span><span class="kbd">click</span></span><span>a letter to spin it on</span>
      <span><span class="kbd">←</span><span class="kbd">→</span></span><span>pick a ring</span>
      <span><span class="kbd">A–Z</span></span><span>spin that letter onto the line</span>
      <span><span class="kbd">↑</span><span class="kbd">↓</span></span><span>spin one notch (or scroll)</span>
      <span><span class="kbd">Space</span></span><span>hint: light the best spin</span>
      <span><span class="kbd">Esc</span><span class="kbd">0</span></span><span>rules card · sound on/off</span>
    </div>
    <div class="score-table">
      ${[3, 4, 5, 6].map((n) => `<div><b class="l${n}">${WORD_POINTS[n]}</b><span>${n} letters</span></div>`).join('')}
      <div class="wide"><b style="color:var(--key)">+${KEY_BONUS}</b><span>six-letter key</span></div>
      <div class="wide"><b style="color:var(--copper)">×N</b><span>N new words, 1 spin</span></div>
    </div>
    <h2 style="margin:auto 0 0">This lock</h2>
    <div class="lock-facts">
      <div class="fact"><b>${lock.words.size}</b><span>words hidden</span></div>
      <div class="fact"><b>${lock.wordCounts[5] + lock.wordCounts[6]}</b><span>long words</span></div>
      <div class="fact"><b>${lock.par}</b><span>par to beat</span></div>
      <div class="fact"><b>${lock.best}</b><span>locksmith best</span></div>
    </div>`;
}

/** Points per spin as a bar chart under the readout: every spin's bar, its combo, and the free spins. */
export function renderSpinLog(game) {
  const W = 588, H = 62, slots = Math.max(TURN_BUDGET, game.history.length);
  const bw = W / slots;
  // With free spins the bars narrow; gaps and ×N labels shrink with them so labels never collide.
  const pad = Math.min(4, bw * 0.18);
  const labelSize = Math.min(10.5, bw * 0.55);
  const top = Math.max(60, ...game.history.map((h) => h.points));
  const bars = game.history.map((h, i) => {
    const bh = h.points ? Math.max(4, ((H - 30) * Math.sqrt(h.points)) / Math.sqrt(top)) : 2;
    const fill = h.keys.length ? '#ffd968' : h.mult >= 3 ? '#d27744' : h.mult === 2 ? '#f0bd55' : h.points ? '#6fd0a8' : '#3a463f';
    const x = i * bw + pad / 2;
    const cx = x + (bw - pad) / 2;
    const tag = h.mult >= 2 ? `<text x="${cx}" y="${H - 18 - bh - 3}" fill="#f3e8cf" font-size="${labelSize.toFixed(1)}" font-weight="700" text-anchor="middle">×${h.mult}</text>` : '';
    return `<rect x="${x}" y="${H - 16 - bh}" width="${bw - pad}" height="${bh}" rx="2.5" fill="${fill}"/>${tag}${h.refund ? `<circle cx="${cx}" cy="${H - 8}" r="${Math.min(3, bw * 0.2).toFixed(1)}" fill="#6fd0a8"/>` : ''}`;
  }).join('');
  const empty = Array.from({ length: Math.max(0, slots - game.history.length) }, (_, j) => {
    const x = (game.history.length + j) * bw + pad / 2;
    return `<rect x="${x}" y="${H - 18}" width="${bw - pad}" height="2" fill="#2c3a33"/>`;
  }).join('');
  document.getElementById('spin-log').innerHTML = `
    <div class="spin-log-head"><span>SPIN LOG · points per spin</span><span><i style="background:#6fd0a8"></i>word <i style="background:#f0bd55"></i>×2 <i style="background:#d27744"></i>×3+ <i style="background:#ffd968"></i>key · dot = free spin</span></div>
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Liberation Sans, Arial, sans-serif">${bars}${empty}</svg>`;
}

/** The right panel: the three keys (masked until found), found/total bars by length, and the word log. */
export function renderWordsPanel(app, reveal = false) {
  const { game, lock } = app;
  const counts = game.countsByLength();
  const keyRows = lock.keys.map((key) => {
    const found = game.found.has(key);
    const state = found ? 'found' : reveal ? 'missed' : '';
    const slots = [...key].map((c, i) => `<span class="slot">${found || reveal ? c : i === 0 && game.spinsTaken >= 10 ? c : '·'}</span>`).join('');
    const note = found ? `+${KEY_BONUS} KEY` : reveal ? 'MISSED' : 'LOCKED';
    return `<div class="key-row ${state}">${slots}<em>${note}</em></div>`;
  }).join('');
  const bars = [3, 4, 5, 6].map((n) => {
    const { found, total } = counts[n];
    const pct = total ? Math.max(found ? 3 : 0, (100 * found) / total) : 0;
    return `<div class="len-bar"><span class="l${n}">${n} LETTERS</span><span class="track"><i class="bg${n}" style="width:${pct}%"></i></span><span class="n">${found}/${total}</span></div>`;
  }).join('');
  const last = game.history[game.history.length - 1];
  const fresh = new Set(last ? last.words : []);
  const list = [...game.found.entries()].reverse();
  const chips = list.length
    ? list.slice(0, 60).map(([w, info]) => `<span class="word-chip bg${w.length}${fresh.has(w) ? ' fresh' : ''}${info.isKey ? ' key' : ''}">${w}<sup>${info.spin}</sup></span>`).join('')
    : '<p class="empty-note">Words you dial appear here, newest first, with the spin that found them.</p>';
  const keysFound = game.keysFound().length;
  document.getElementById('words-panel').innerHTML = `
    <div class="keys"><h2>Keys <span class="count">${keysFound}/${lock.keys.length}</span></h2>${keyRows}</div>
    <div class="len-bars"><h2>Words found <span class="count">${game.found.size}/${lock.words.size}</span></h2>${bars}</div>
    <h2 style="margin:0">Word log <span class="count" style="font-size:13px;color:var(--muted)">newest first · spin no.</span></h2>
    <div class="found-words">${chips}</div>`;
  fitWordLog(document.querySelector('#words-panel .found-words'), list.length);
}

/** Keeps the newest chips that fit the log's box and ends it with a "+N earlier" count of the rest. */
function fitWordLog(box, total) {
  const chips = [...box.querySelectorAll('.word-chip')];
  if (box.scrollHeight <= box.clientHeight + 1 && chips.length === total) return;
  const more = document.createElement('span');
  more.className = 'word-chip more-chip';
  box.appendChild(more);
  let shown = chips.length;
  do {
    more.textContent = `+${total - shown} earlier`;
    if (box.scrollHeight <= box.clientHeight + 1) break;
    chips[--shown].remove();
  } while (shown > 0);
}

/** The banner over the rings: what the last spin did, or what to do first. */
export function renderBanner(game) {
  const el = document.getElementById('feedback-banner');
  const last = game.history[game.history.length - 1];
  el.className = 'banner';
  if (!last) {
    el.innerHTML = '<span class="quiet">Click a letter on any ring to spin it onto the gold line. Every word that appears on the line scores, and several at once multiply.</span>';
    return;
  }
  if (last.words.length === 0) {
    el.innerHTML = `<span class="pts" style="color:var(--dim)">+0</span><span class="quiet">Spin ${game.spinsTaken}: ring ${last.ring + 1} to ${last.letter}, no new word on the line. ${game.spinsLeft} spins left.</span>`;
    return;
  }
  const combo = last.mult > 1 ? `<span class="combo${last.mult >= 3 ? ' big' : ''}">×${last.mult} COMBO</span>` : '';
  const free = last.refund ? '<span class="free">FREE SPIN</span>' : '';
  const words = last.words.filter((w) => !last.keys.includes(w)).map((w) => `<span class="l${w.length}">${w}</span>`).join(' · ');
  const keyNote = last.keys.length ? `<span style="color:var(--key)">KEY ${last.keys.join(', ')}!${words ? ' · ' : ''}</span>` : '';
  el.innerHTML = `<span class="pts">+${last.points}</span>${combo}${free}<span class="words${last.words.length > 3 ? ' many' : ''}">${keyNote}${words}</span>`;
  if (last.keys.length) el.classList.add('key');
  void el.offsetWidth;
  el.classList.add('flash');
}

/** Score against par and the locksmith's best. */
export function renderParMeter(game) {
  const { par, best } = game.lock;
  const top = Math.max(best, game.score) * 1.04;
  const pct = (v) => Math.min(100, (100 * v) / top);
  document.getElementById('par-meter').innerHTML = `
    <div class="meter-track">
      <div class="meter-fill" style="width:${pct(game.score)}%"></div>
      <div class="meter-mark" style="left:${pct(par)}%"><span>PAR ${par}</span></div>
      <div class="meter-mark best" style="left:${pct(best)}%"><span>LOCKSMITH ${best}</span></div>
    </div>
    <div class="meter-legend"><span>score ${game.score} · ${game.score >= par ? 'par beaten!' : `${par - game.score} to par`}</span><span>best combo ×${Math.max(1, game.bestCombo)} · ${game.spinsTaken} spins made</span></div>`;
}
