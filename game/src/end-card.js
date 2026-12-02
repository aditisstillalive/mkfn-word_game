// The end-of-round card: the score against par, the rank it earns, the keys found and missed, the
// round's numbers, the last seven days as a bar chart, the streak, and a spoiler-free share line.

import { HINT_COUNT, TURN_BUDGET, rankFor } from './rules.js';
import { lockNumber, prettyDate } from './daily-seed.js';
import { recentDays } from './streak-store.js';

/** Seven days of score bars, each against its own par (the dashed line), today on the right. */
function historyChart(todayKey) {
  const days = recentDays(todayKey, 7);
  const W = 430, H = 118, bw = 42, x0 = 34, gap = (W - x0 - 7 * bw) / 6;
  const ratios = days.map((d) => (d.result ? d.result.score / Math.max(1, d.result.par) : 0));
  const top = Math.max(1.6, ...ratios);
  const parY = H - 22 - (H - 40) / top;
  const bars = days.map((d, i) => {
    const x = x0 + i * (bw + gap);
    const label = prettyDate(d.key).slice(0, 3);
    if (!d.result) {
      return `<rect x="${x}" y="${H - 24}" width="${bw}" height="2" fill="#3a463f"/><text x="${x + bw / 2}" y="${H - 6}" fill="#5f716c" font-size="12" text-anchor="middle">${label}</text>`;
    }
    const h = Math.max(3, ((H - 40) * ratios[i]) / top);
    const fill = ratios[i] >= 1 ? '#6fd0a8' : '#d9a441';
    return `<rect x="${x}" y="${H - 22 - h}" width="${bw}" height="${h}" rx="4" fill="${fill}"/>
      <text x="${x + bw / 2}" y="${H - 26 - h}" fill="#f3e8cf" font-size="13" font-weight="700" text-anchor="middle">${d.result.score}</text>
      <text x="${x + bw / 2}" y="${H - 6}" fill="${i === 6 ? '#f5d98e' : '#9fb3aa'}" font-size="12" font-weight="${i === 6 ? 700 : 400}" text-anchor="middle">${i === 6 ? 'TODAY' : label}</text>`;
  }).join('');
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Liberation Sans, Arial, sans-serif">
    ${bars}<line x1="${x0 - 4}" x2="${W}" y1="${parY}" y2="${parY}" stroke="#f3e8cf" stroke-dasharray="5 4" opacity="0.7"/>
    <text x="0" y="${parY + 4}" fill="#f3e8cf" font-size="11" font-weight="700" opacity="0.85">PAR</text></svg>`;
}

/** A spoiler-free summary line: one mark per spin (gold: scored, star: combo, dot: nothing). */
function shareLine(app) {
  const { game } = app;
  const marks = game.history.map((h) => (h.mult >= 3 ? '*' : h.words.length ? '+' : '.')).join('');
  const keys = game.lock.keys.map((k) => (game.found.has(k) ? 'K' : '_')).join('');
  const name = app.mode === 'daily' ? `Spindle #${lockNumber(app.dateKey)}` : 'Spindle practice';
  return `${name}  ${game.score}/${game.lock.par}  keys ${keys}  ${marks}`;
}

export function renderEndCard(app, { onPractice, onClose }) {
  const { game, lock } = app;
  const rank = rankFor(game.score, lock.par);
  const counts = game.countsByLength();
  const freeSpins = game.spinsTaken - TURN_BUDGET;
  const overlay = document.getElementById('overlay');
  const heading = app.mode === 'daily' ? `Lock #${lockNumber(app.dateKey)} sprung` : 'Practice lock sprung';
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
          <h3>Share</h3>
          <div class="share">${shareLine(app)}</div>
        </div>
        <div class="history">
          <h3>Your last 7 days</h3>${historyChart(app.dateKey)}
          <h3 style="margin-top:12px">Longest words you missed</h3>
          <div class="ex-words" style="margin:0">${game.missedWords(10).map((w) => `<span class="word-chip bg${w.length}" style="opacity:.8">${w}</span>`).join('') || '<span class="hint">none: you dialled every word in the lock</span>'}</div>
        </div>
      </div>
      <div class="buttons">
        <button class="btn" data-act="practice">Play a practice lock <span class="kbd">Enter</span></button>
        <button class="btn ghost" data-act="close">Look over the lock <span class="kbd">Esc</span></button>
        <span class="hint">${HINT_COUNT - game.hintsLeft} of ${HINT_COUNT} hints used · ${app.mode === 'daily' ? 'a new daily lock opens at midnight.' : 'the daily lock waits on the title card.'}</span>
      </div>
    </div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('[data-act=practice]').onclick = onPractice;
  overlay.querySelector('[data-act=close]').onclick = onClose;
}
