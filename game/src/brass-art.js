// Brass art, drawn in code: the engraved guilloche rosettes behind the board (seeded by the lock,
// so every day's vault is engraved differently) and the small dial mark beside the title.

import { seededRandom } from './daily-seed.js';

/** One hypotrochoid band: the looping line engravers cut into banknotes and watch dials. */
function rosette(ctx, cx, cy, R, r, d, turns, phase) {
  ctx.beginPath();
  const steps = 900;
  for (let s = 0; s <= steps; s++) {
    const t = (s / steps) * Math.PI * 2 * turns + phase;
    const x = cx + (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
    const y = cy + (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
    if (s === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

/** Fills the page background: deep verdigris, three engraved rosettes, and a rivet border. */
export function drawVaultBackground(canvas, seed) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rng = seededRandom(`vault:${seed}`);

  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
  bg.addColorStop(0, '#16302e');
  bg.addColorStop(0.55, '#0c1d1d');
  bg.addColorStop(1, '#050b0c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const spots = [
    [w * 0.5, h * 0.52, Math.min(w, h) * 0.62],
    [w * 0.06, h * 0.9, Math.min(w, h) * 0.42],
    [w * 0.95, h * 0.1, Math.min(w, h) * 0.38],
  ];
  for (const [cx, cy, size] of spots) {
    const r = 3 + rng.int(9);
    const R = r * (5 + rng.int(6)) + rng.int(3);
    const scale = size / R;
    for (let band = 0; band < 7; band++) {
      ctx.strokeStyle = `rgba(217, 164, 65, ${0.045 + 0.02 * (band % 2)})`;
      ctx.lineWidth = 1;
      rosette(ctx, cx, cy, R * scale * (1 - band * 0.09), r * scale, (r * 0.7 + band) * scale, r, (band * Math.PI) / 23);
    }
  }
  ctx.fillStyle = 'rgba(245, 217, 142, 0.13)';
  for (let x = 14; x < w; x += 28) {
    ctx.beginPath(); ctx.arc(x, 6, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, h - 6, 1.6, 0, Math.PI * 2); ctx.fill();
  }
}

/** The title's dial mark: a toothed brass ring with an S on its face. */
export function drawBrandMark(canvas) {
  const ctx = canvas.getContext('2d');
  const c = canvas.width / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const rr = i % 2 ? c - 1 : c - 5;
    ctx.lineTo(c + rr * Math.cos(a), c + rr * Math.sin(a));
  }
  ctx.fill();
  const face = ctx.createRadialGradient(c - 6, c - 8, 2, c, c, c - 7);
  face.addColorStop(0, '#fff2c8');
  face.addColorStop(1, '#b8862f');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(c, c, c - 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(60, 40, 10, 0.6)';
  ctx.lineWidth = 1;
  rosette(ctx, c, c, 15, 3, 5, 3, 0);
  ctx.fillStyle = '#2a1b05';
  ctx.font = '700 24px Georgia, "C059", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S', c, c + 1);
}
