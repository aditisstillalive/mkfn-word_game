// Spindle's entry point: loads the lexicon, builds today's lock (or a practice lock), restores any
// spins already made today, wires mouse and keyboard to spins, and moves between the how-to card,
// the board and the end card. ?shot=howto|play|key|end sets up the maker's screenshots.

import { loadLexicon } from './lexicon.js';
import { buildLock } from './lock-builder.js';
import { LockGame } from './game-state.js';
import { dateKey, practiceSeed } from './daily-seed.js';
import { progressFor, recordResult, resultFor, saveProgress, saveSetting, setting, streakInfo } from './streak-store.js';
import { DialView } from './dial-view.js';
import { renderBanner, renderParMeter, renderRulesPanel, renderSpinLog, renderTopbar, renderWordsPanel } from './panels-view.js';
import { hideOverlay, renderHowtoCard } from './howto-card.js';
import { renderEndCard } from './end-card.js';
import { drawBrandMark, drawVaultBackground } from './brass-art.js';
import { bindKeyboard } from './keyboard-input.js';
import { isMuted, playSpin, setMuted } from './sound.js';
import { RING_COUNT, RING_SIZE } from './rules.js';
import { runShotScene } from './shot-scenes.js';

const params = new URLSearchParams(location.search);
const app = { lexicon: null, lock: null, game: null, mode: 'daily', dateKey: params.get('date') ?? dateKey(), dailyDone: false, streak: null, overlay: null };
let dials = null;

/** Scales the 1280×800 board to the window, centred. */
function fitStage() {
  const stage = document.getElementById('stage');
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `scale(${scale}) translate(-50%, -50%)`;
  if (app.lock) drawVaultBackground(document.getElementById('brass-bg'), app.lock.seed);
}

function announce(text) {
  document.getElementById('status').textContent = text;
}

function renderAll(spunRing = -1, revealKeys = false) {
  app.streak = streakInfo(app.dateKey);
  renderTopbar(app);
  renderRulesPanel(app);
  renderWordsPanel(app, revealKeys || app.game.over);
  renderBanner(app.game);
  renderParMeter(app.game);
  renderSpinLog(app.game);
  dials.render(app.game, spunRing);
}

function startRound(lock, moves) {
  closeOverlay(); // the loading card, or whichever card started this round
  app.lock = lock;
  app.game = LockGame.replay(lock, app.lexicon, moves);
  drawVaultBackground(document.getElementById('brass-bg'), lock.seed);
  renderAll();
}

function startDaily() {
  app.mode = 'daily';
  const done = resultFor(app.dateKey);
  app.dailyDone = Boolean(done);
  startRound(buildLock(app.dateKey, app.lexicon), done ? done.moves : progressFor(app.dateKey));
}

function startPractice(seed = practiceSeed()) {
  app.mode = 'practice';
  startRound(buildLock(seed, app.lexicon), []);
}

/** One spin from any input: score it, sound it, save it, redraw, and end the round when spins run out. */
function spin(ring, to) {
  if (app.overlay || app.game.over) return null;
  const record = app.game.spin(ring, to);
  if (!record) return null;
  playSpin(record);
  if (app.mode === 'daily') saveProgress(app.dateKey, app.game.moves);
  renderAll(ring);
  announce(record.words.length ? `${record.words.join(', ')}: ${record.points} points` : `No new word. ${app.game.spinsLeft} spins left.`);
  if (app.game.over) finishRound();
  return record;
}

/** Spends one of the round's hints: the best spin right now glows until the next spin. */
function hint() {
  if (app.overlay) return;
  const best = app.game.useHint();
  if (!best) {
    announce(app.game.hintsLeft ? 'No spin finds a new word from here.' : 'No hints left in this lock.');
    return;
  }
  if (app.mode === 'daily') saveProgress(app.dateKey, app.game.moves);
  renderAll();
  const letter = app.lock.rings[best.ring][best.to];
  announce(best.setup
    ? `Hint: spin ring ${best.ring + 1} to ${letter}; the spin after it can score ${best.points}.`
    : `Hint: spin ring ${best.ring + 1} to ${letter} for ${best.points} points.`);
}

function finishRound() {
  if (app.mode === 'daily' && !app.dailyDone) {
    recordResult(app.dateKey, app.game.summary());
    app.dailyDone = true;
  }
  renderAll(-1, true);
  if (!params.has('shot')) setTimeout(showEnd, 900);
}

function showHowto() {
  app.overlay = 'howto';
  renderHowtoCard(app, {
    onPlay: () => (app.mode === 'daily' && app.dailyDone ? showEnd() : closeOverlay()),
    onPractice: () => { closeOverlay(); startPractice(); },
    onDaily: backToDaily,
    onClose: closeOverlay,
  });
}

function showEnd() {
  app.overlay = 'end';
  renderEndCard(app, {
    onPractice: () => { closeOverlay(); startPractice(); },
    onDaily: backToDaily,
    onClose: closeOverlay,
  });
}

/** From a practice lock back to today's daily lock: its result if finished, else where it was left. */
function backToDaily() {
  closeOverlay();
  startDaily();
  if (app.dailyDone) showEnd();
}

function closeOverlay() {
  app.overlay = null;
  hideOverlay();
}

async function boot() {
  fitStage();
  window.addEventListener('resize', fitStage);
  drawBrandMark(document.getElementById('brand-mark'));
  app.lexicon = await loadLexicon();
  setMuted(setting('muted', false));
  dials = new DialView(document.getElementById('dials'), document.getElementById('readout'), {
    onSpin: spin,
    onSelect: (i) => { app.game.selected = i; renderAll(); },
    onHint: hint,
  });

  const shot = params.get('shot');
  if (shot) {
    runShotScene(shot, app, { startDaily, spin, showHowto, showEnd });
    return;
  }
  bindKeyboard({
    overlayOpen: () => Boolean(app.overlay),
    overlayEnter: () => (app.overlay === 'end' ? (closeOverlay(), startPractice()) : document.querySelector('[data-act=play]')?.click()),
    overlayClose: closeOverlay,
    practice: () => { closeOverlay(); startPractice(); },
    daily: () => { if (app.mode === 'practice') backToDaily(); },
    select: (n, relative) => {
      app.game.selected = relative ? (app.game.selected + n + RING_COUNT) % RING_COUNT : n;
      renderAll();
    },
    notch: (dir) => spin(app.game.selected, (app.game.offsets[app.game.selected] + dir + RING_SIZE) % RING_SIZE),
    letter: (c) => {
      const ring = app.game.selected;
      const to = app.lock.rings[ring].indexOf(c);
      if (to < 0 || to === app.game.offsets[ring]) dials.refuse(ring);
      else spin(ring, to);
    },
    rules: () => (app.overlay ? closeOverlay() : showHowto()),
    hint,
    mute: () => { setMuted(!isMuted()); saveSetting('muted', isMuted()); announce(isMuted() ? 'Sound off' : 'Sound on'); },
  });

  const seed = params.get('seed');
  if (seed) startPractice(seed);
  else startDaily();
  if (app.mode === 'daily' && app.dailyDone) showEnd();
  else if (app.game.spinsTaken === 0) showHowto();
}

boot().catch((err) => {
  document.getElementById('feedback-banner').textContent = `Spindle could not start: ${err.message}`;
  throw err;
});
