// The end-of-round card: the score against par, the rank it earns, the keys found and missed, the
// round's numbers, the last seven days as a bar chart, the streak, and a spoiler-free share line.

import { HINT_COUNT, rankFor } from './rules.js';
import { lockNumber, prettyDate } from './daily-seed.js';
import { recentDays } from './streak-store.js';

/**
 * Seven days on one scale: each bar is that day's score as a percentage of that day's own par, so
 * days with different pars compare fairly. Gridlines at 50/100/150%, the par line (100%) drawn under
 * the bars; above each bar its percentage, under it the day and score/par.
 */
function historyChart(todayKey) {
  const days = recentDays(todayKey, 7);
  const W = 430, H = 150, x0 = 40, bw = 44, gap = (W - x0 - 7 * bw) / 6;
  const base = H - 34, plot = H - 58;
  const pcts = days.map((d) => (d.result ? (100 * d.result.score) / Math.max(1, d.result.par) : 0));
  const top = Math.max(150, Math.ceil(Math.max(...pcts) / 50) * 50);
  const y = (pct) => base - (plot * pct) / top;
  const grid = [];
  for (let p = 50; p <= top; p += 50) {
    const isPar = p === 100;
    grid.push(`<line x1="${x0 - 4}" x2="${W}" y1="${y(p)}" y2="${y(p)}" stroke="${isPar ? '#f3e8cf' : '#2c3a33'}" ${isPar ? 'stroke-dasharray="5 4" opacity="0.8"' : ''}/>
      <text x="${x0 - 8}" y="${y(p) + 4}" fill="${isPar ? '#f3e8cf' : '#5f716c'}" font-size="11" font-weight="${isPar ? 700 : 400}" text-anchor="end">${isPar ? 'PAR' : `${p}%`}</text>`);
  }
  const bars = days.map((d, i) => {
    const x = x0 + i * (bw + gap);
    const cx = x + bw / 2;
    const day = i === 6 ? 'TODAY' : prettyDate(d.key).slice(0, 3);
    const dayLabel = `<text x="${cx}" y="${H - 18}" fill="${i === 6 ? '#f5d98e' : '#9fb3aa'}" font-size="12" font-weight="${i === 6 ? 700 : 400}" text-anchor="middle">${day}</text>`;
    if (!d.result) return `${dayLabel}<text x="${cx}" y="${H - 4}" fill="#5f716c" font-size="11" text-anchor="middle">not played</text>`;
    const top = y(Math.min(pcts[i], 9999));
    const fill = pcts[i] >= 100 ? '#6fd0a8' : '#d9a441';
    return `<rect x="${x}" y="${top}" width="${bw}" height="${Math.max(2, base - top)}" rx="4" fill="${fill}"/>
      <text x="${cx}" y="${top - 4}" fill="#f3e8cf" font-size="12.5" font-weight="700" text-anchor="middle">${Math.round(pcts[i])}%</text>
      ${dayLabel}<text x="${cx}" y="${H - 4}" fill="#9fb3aa" font-size="10.5" text-anchor="middle">${d.result.score}/${d.result.par}</text>`;
  }).join('');
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Liberation Sans, Arial, sans-serif">${grid.join('')}${bars}</svg>`;
}

/** A spoiler-free summary: a header line, then one mark per spin (+ scored, * combo of 3+, . nothing). */
export function shareText(app) {
  const { game } = app;
  const marks = game.history.map((h) => (h.mult >= 3 ? '*' : h.words.length ? '+' : '.')).join('');
  const keys = game.lock.keys.map((k) => (game.found.has(k) ? 'K' : '_')).join('');
  const name = app.mode === 'daily' ? `Spindle #${lockNumber(app.dateKey)}` : 'Spindle practice';
  return `${name} · ${game.score}/${game.lock.par} · keys ${keys}\n${marks}`;
}

/** Copies the share text; falls back to selecting it where the clipboard is refused. */
function copyShare(button, text, box) {
  const done = (ok) => { button.textContent = ok ? 'Copied ✓' : 'Select + copy'; };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
  else done(false);
  const range = document.createRange();
  range.selectNodeContents(box);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

export function renderEndCard(app, { onPractice, onDaily, onClose }) {
  const { game, lock } = app;
  const rank = rankFor(game.score, lock.par);
  const counts = game.countsByLength();
  const freeSpins = game.history.filter((h) => h.refund).length; // counted, so a round ended early still reads right
  const overlay = document.getElementById('overlay');
  // Sprung only at or over par: below it the lock holds, and the card says so.
  const outcome = game.score >= lock.par ? 'sprung' : 'held';
  const heading = app.mode === 'daily' ? `Lock #${lockNumber(app.dateKey)} ${outcome}` : `Practice lock ${outcome}`;
  const keys = lock.keys.map((k) => {
    const found = game.found.has(k);
    return `<span class="word-chip ${found ? 'key' : ''}" style="${found ? '' : 'background:#2a1a14;color:#f0856a'}">${k} ${found ? '✓' : '· missed'}</span>`;
  }).join(' ');
  overlay.innerHTML = `
    <div class="card">
      <div class="end-top">
        <div class="end-score"><b>${game.score}</b><span>POINTS · PAR ${lock.par}</span></div>
        <div>
          <h2>${heading}</h2>
          <div class="end-rank">${rank.title}<small>${game.score >= lock.par ? `${game.score - lock.par} over par` : `${lock.par - game.score} short of par`} · the locksmith scored ${lock.best} · ${Math.round(rank.ratio * 100)}% of par</small></div>
        </div>
      </div>
      <div class="stat-row">
        <div class="stat"><b>${game.found.size}<small style="font-size:15px;color:var(--muted)">/${lock.words.size}</small></b><span>words found</span></div>
        <div class="stat"><b>${game.keysFound().length}/${lock.keys.length}</b><span>keys</span></div>
        <div class="stat"><b>×${Math.max(1, game.bestCombo)}</b><span>best combo</span></div>
        <div class="stat"><b>${game.spinsTaken}</b><span>spins · ${Math.max(0, freeSpins)} free</span></div>
        <div class="stat"><b>${app.streak.current}</b><span>day streak</span></div>
        <div class="stat"><b>${app.streak.best}</b><span>best streak</span></div>
      </div>
      <div class="cols">
        <div>
          <h3>The keys</h3>
          <div class="ex-words" style="margin:0 0 12px">${keys}</div>
          <h3>By length</h3>
          <div class="ex-words" style="margin:0 0 12px">${[3, 4, 5, 6].map((n) => `<span class="word-chip bg${n}">${n} letters ${counts[n].found}/${counts[n].total}</span>`).join('')}</div>
          <h3>Share <button class="copy-btn" data-act="copy">Copy</button></h3>
          <div class="share">${shareText(app)}</div>
        </div>
        <div class="history">
          <h3>Your last 7 days</h3>${historyChart(app.dateKey)}
          <h3 style="margin-top:12px">Longest words you missed</h3>
          <div class="ex-words" style="margin:0">${game.missedWords(10).map((w) => `<span class="word-chip bg${w.length}" style="opacity:.8">${w}</span>`).join('') || '<span class="hint">none: you dialled every word in the lock</span>'}</div>
        </div>
      </div>
      <div class="buttons">
        <button class="btn" data-act="practice">${app.mode === 'daily' ? 'Play a practice lock' : 'Another practice lock'} <span class="kbd">Enter</span></button>
        ${app.mode === 'practice' ? '<button class="btn ghost" data-act="daily">Back to today\'s lock <span class="kbd">D</span></button>' : ''}
        <button class="btn ghost" data-act="close">Look over the lock <span class="kbd">Esc</span></button>
        <span class="hint">${HINT_COUNT - game.hintsLeft} of ${HINT_COUNT} hints used${app.mode === 'daily' ? ' · a new daily lock opens at midnight' : ''}</span>
      </div>
    </div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('[data-act=practice]').onclick = onPractice;
  overlay.querySelector('[data-act=close]').onclick = onClose;
  const daily = overlay.querySelector('[data-act=daily]');
  if (daily) daily.onclick = onDaily;
  const copy = overlay.querySelector('[data-act=copy]');
  copy.onclick = () => copyShare(copy, shareText(app), overlay.querySelector('.share'));
}
