// The how-to-play card, shown on first visit and on Esc or ?: the rules, the controls, and a worked
// example in which one spin turns SWARED into SCARED. The example's words and points come from the
// real lexicon and scoreTurn, so the card can never promise a score the game would not give.

import { HINT_COUNT, KEY_BONUS, REFUND_AT, TURN_BUDGET, scoreTurn, wordValue } from './rules.js';
import { wordsOnLine } from './line-scanner.js';
import { lockNumber } from './daily-seed.js';

const BEFORE = 'SWARED';
const AFTER = 'SCARED';

function exampleSpin(lexicon) {
  const before = new Set(wordsOnLine(BEFORE, lexicon).map((w) => w.word.toUpperCase()));
  const fresh = wordsOnLine(AFTER, lexicon).map((w) => w.word.toUpperCase()).filter((w) => !before.has(w));
  return { before: [...before], fresh, turn: scoreTurn(fresh, new Set()) };
}

const tiles = (word, changed = -1) => [...word].map((c, i) => `<span class="t${i === changed ? ' changed' : ''}">${c}</span>`).join('');

export function renderHowtoCard(app, { onPlay, onPractice, onDaily, onClose }) {
  const overlay = document.getElementById('overlay');
  const ex = exampleSpin(app.lexicon);
  const sum = ex.fresh.map((w) => wordValue(w, false)).join(' + ');
  const done = app.mode === 'daily' && app.dailyDone;
  const playLabel = app.mode === 'practice'
    ? 'Play this practice lock'
    : done ? `See today's result` : app.game.spinsTaken ? `Resume Lock #${lockNumber(app.dateKey)}` : `Play today's Lock #${lockNumber(app.dateKey)}`;
  overlay.innerHTML = `
    <div class="card">
      <h2>SPINDLE · how to play</h2>
      <p class="sub">Six brass rings, eight letters each. You don't type words: you spin letters onto the gold line, and every word hiding in the line pays.</p>
      <div class="cols">
        <div class="example">
          <h3>One spin, worked out</h3>
          <div class="ex-line">${tiles(BEFORE)}<span class="label">the line before:<br>${ex.before.join(', ')} already found</span></div>
          <div class="ex-arrow">▼ spin ring 2 from W to C (one spin)</div>
          <div class="ex-line">${tiles(AFTER, 1)}<span class="label">the line after</span></div>
          <div class="ex-words">${ex.fresh.map((w) => `<span class="word-chip bg${w.length}">${w} +${wordValue(w, false)}</span>`).join('')}</div>
          <div class="ex-sum">${ex.fresh.length} new words: (${sum}) × ${ex.turn.mult} = <b>${ex.turn.points}</b>${ex.turn.refund ? ' and the spin comes back free' : ''}</div>
        </div>
        <div>
          <h3>Rules</h3>
          <ol class="howto-rules">
            <li data-n="1">Click a letter on any ring, or pick a ring with <span class="kbd">←</span><span class="kbd">→</span> and type the letter: it spins onto the line. <b>Any distance is one spin.</b></li>
            <li data-n="2">After each spin, every run of <b>3 to 6 letters</b> on the line that is a word, and new to you, scores: 3, 6, 10 or 15 points by length.</li>
            <li data-n="3">All new words from one spin are <b>multiplied by how many there are</b>. ${REFUND_AT} or more give the spin back.</li>
            <li data-n="4">Three <b>six-letter keys</b> are hidden in every lock: +${KEY_BONUS} each. Their first letter shows after 10 spins.</li>
            <li data-n="5">You have <b>${TURN_BUDGET} spins</b> and ${HINT_COUNT} hints (<span class="kbd">Space</span>). Beat the day's par; the locksmith's best is the record to chase.</li>
          </ol>
        </div>
      </div>
      <div class="buttons">
        <button class="btn" data-act="play">${playLabel} <span class="kbd">Enter</span></button>
        ${app.mode === 'practice'
          ? '<button class="btn ghost" data-act="daily">Back to today\'s lock <span class="kbd">D</span></button>'
          : '<button class="btn ghost" data-act="practice">Random practice lock <span class="kbd">P</span></button>'}
        <span class="hint">New lock every day at midnight · same lock for everyone · streaks saved on this computer</span>
      </div>
    </div>`;
  overlay.classList.remove('hidden');
  overlay.querySelector('[data-act=play]').onclick = onPlay;
  const practice = overlay.querySelector('[data-act=practice]');
  if (practice) practice.onclick = onPractice;
  const daily = overlay.querySelector('[data-act=daily]');
  if (daily) daily.onclick = onDaily;
  overlay.onclick = (e) => { if (e.target === overlay) onClose(); };
}

export function hideOverlay() {
  const overlay = document.getElementById('overlay');
  overlay.classList.add('hidden');
  overlay.innerHTML = '';
}
