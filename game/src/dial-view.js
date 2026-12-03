// The dial view: draws the six brass rings with all eight letters each, the gold reading line, and
// the readout of the words on the line with a bracket under each. Clicking a letter asks to spin.

import { RING_COUNT, RING_SIZE, wordValue } from './rules.js';
import { letterAt } from './line-scanner.js';

const ROWS = [-3, -2, -1, 0, 1, 2, 3, 4]; // notches from the line, top to bottom: all eight letters
const WHEEL_STEP = 60;     // wheel delta (pixels) that counts as one notch

/** A wheel event's vertical delta in pixels: Firefox mouse wheels report lines (×40) or pages (×400). */
function wheelPixels(e) {
  if (e.deltaMode === 1) return e.deltaY * 40;
  if (e.deltaMode === 2) return e.deltaY * 400;
  return e.deltaY;
}
const WHEEL_GAP_MS = 250;  // a quiet gap this long ends one wheel gesture

export class DialView {
  constructor(root, readoutRoot, { onSpin, onSelect, onHint }) {
    this.root = root;
    this.readoutRoot = readoutRoot;
    this.rings = [];
    readoutRoot.addEventListener('click', (e) => {
      if (e.target.closest('[data-hint]')) onHint();
    });
    for (let i = 0; i < RING_COUNT; i++) {
      const ring = document.createElement('div');
      ring.className = 'ring';
      ring.innerHTML = `<div class="ring-label">RING ${i + 1}</div><div class="drum"></div>`;
      const drum = ring.querySelector('.drum');
      const cells = ROWS.map((d) => {
        const cell = document.createElement('div');
        cell.className = `cell d${Math.abs(d)}${d === 0 ? ' on' : ''}`;
        drum.appendChild(cell);
        return cell;
      });
      ring.addEventListener('click', (e) => {
        const cell = e.target.closest('.cell');
        // The letter already on the line selects its ring; any other letter spins onto the line.
        if (cell && cell.dataset.to !== undefined && !cell.classList.contains('on')) onSpin(i, Number(cell.dataset.to));
        else onSelect(i);
      });
      // One trackpad swipe fires dozens of wheel events. A gesture is a run of events with no gap
      // longer than WHEEL_GAP_MS; it spins one notch once its deltas pass WHEEL_STEP, then nothing
      // more until it ends, so a swipe is exactly one spin.
      let wheelSum = 0;
      let lastWheelEvent = 0;
      let gestureSpun = false;
      ring.addEventListener('wheel', (e) => {
        e.preventDefault();
        const now = performance.now();
        if (now - lastWheelEvent > WHEEL_GAP_MS) {
          wheelSum = 0;
          gestureSpun = false;
        }
        lastWheelEvent = now;
        if (gestureSpun) return;
        wheelSum += wheelPixels(e);
        if (Math.abs(wheelSum) < WHEEL_STEP) return;
        gestureSpun = true;
        onSpin(i, (Number(cells[3].dataset.to) + (wheelSum > 0 ? 1 : -1) + RING_SIZE) % RING_SIZE);
      }, { passive: false });
      root.appendChild(ring);
      this.rings.push({ ring, cells });
    }
    this.goldLine = document.createElement('div');
    this.goldLine.className = 'gold-line';
    root.appendChild(this.goldLine);
  }

  /** Redraws every ring for the game's offsets; `spunRing` gets the settle animation. */
  render(game, spunRing = -1) {
    const { rings } = game.lock;
    this.rings.forEach(({ ring, cells }, i) => {
      ROWS.forEach((d, r) => {
        cells[r].textContent = letterAt(rings, game.offsets, i, d);
        cells[r].dataset.to = String((((game.offsets[i] + d) % RING_SIZE) + RING_SIZE) % RING_SIZE);
        cells[r].title = d === 0 ? 'on the line' : `spin ${cells[r].textContent} onto the line`;
        const hinted = game.hinted && game.hinted.ring === i && Number(cells[r].dataset.to) === game.hinted.to;
        cells[r].classList.toggle('hinted', Boolean(hinted));
      });
      ring.classList.toggle('selected', i === game.selected && !game.over);
      if (i === spunRing) {
        ring.classList.remove('spun');
        void ring.offsetWidth;
        ring.classList.add('spun');
      }
    });
    const on = this.rings[0].cells[3];
    this.goldLine.style.top = `${on.offsetTop - 3}px`;
    this.goldLine.style.height = `${on.offsetHeight + 6}px`;
    this.renderReadout(game);
  }

  /** Shakes a ring that cannot take the letter asked for. */
  refuse(ringIndex) {
    const { ring } = this.rings[ringIndex];
    ring.classList.remove('nope');
    void ring.offsetWidth;
    ring.classList.add('nope');
  }

  /** The words on the line now, each bracketed under its letters; stacked so no two overlap, new words first. */
  renderReadout(game) {
    const words = game.lineWords().sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.word.length - a.word.length);
    const levels = [];
    for (const w of words) {
      let level = levels.findIndex((spans) => spans.every((s) => w.end <= s.start || w.start >= s.end));
      if (level < 0) {
        level = levels.length;
        levels.push([]);
      }
      levels[level].push(w);
      w.level = level;
    }
    const col = 100 / RING_COUNT;
    const MAX_LEVELS = 3; // the room under the rings; words past it are named in the caption instead
    const unbracketed = words.filter((w) => w.level >= MAX_LEVELS).map((w) => w.word);
    const brackets = words
      .filter((w) => w.level < MAX_LEVELS)
      .map((w) => {
        const cls = `bracket l${w.word.length}${w.isNew ? ' new' : ' old'}${w.isKey ? ' key' : ''}`;
        const left = w.start * col + 1.2;
        const width = (w.end - w.start) * col - 2.4;
        const pts = w.isNew ? ` +${wordValue(w.word, w.isKey)}` : '';
        return `<div class="${cls}" style="left:${left}%;width:${width}%;top:${w.level * 31}px"><b><span>${w.word}${pts}</span></b></div>`;
      })
      .join('');
    const fresh = words.filter((w) => w.isNew).length;
    const also = unbracketed.length ? ` · also: ${unbracketed.join(', ')}` : '';
    const caption = words.length
      ? `${words.length} on the line${fresh ? ` · ${fresh} new` : ' · all found before'}${also}`
      : 'no word on the line yet';
    const hint = game.hinted
      ? `<span class="hint-note">HINT: ring ${game.hinted.ring + 1} to ${game.lock.rings[game.hinted.ring][game.hinted.to]}${game.hinted.setup ? ` sets up +${game.hinted.points} next spin` : ` scores +${game.hinted.points}`}</span>`
      : `<button class="hint-btn" data-hint ${game.hintsLeft && !game.over ? '' : 'disabled'}>HINT · ${game.hintsLeft} left <span class="kbd">Space</span></button>`;
    this.readoutRoot.innerHTML = `
      <div class="readout-caption"><span>${caption.toUpperCase()}</span>${hint}</div>
      <div class="brackets" style="height:${Math.min(MAX_LEVELS, levels.length) * 31 + 14}px">${brackets}</div>`;
  }
}
