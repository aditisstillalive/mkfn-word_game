// Spindle — a daily word lock — handed in to make.fun's word-game bounty.
//
// The game: six brass rings of eight letters stand side by side under a gold reading line. You
// don't type words, you dial them: one spin sends any ring to any of its letters, and every run of
// 3-6 letters on the line that is a word scores by itself. New words from one spin multiply (two
// words ×2, three ×3 ...), three or more give the spin back, and three six-letter keys hide in
// each day's lock. 20 spins; a beam-search locksmith sets the day's par. Daily seeded locks,
// practice locks, streaks and a seven-day history live in game/ as plain static files (no build
// step, no network); the word list is SCOWL (permissive licence, see README.md).
//
// This program hands the game in: it copies game/ and screenshots/ to /output (or
// $MAKEFUN_OUTPUT_DIR outside the grader), checks the scorer's caps itself so every problem is
// reported at once, and writes /output/dossier.json with the kit's vendored buildDossier.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The gate scorer's caps (its gate.json): text_max_bytes shapes the dossier, the rest refuse. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every file and directory under `dir`, as paths relative to it. */
function walk(dir: string, rel = ''): { path: string; bytes: number; isDir: boolean }[] {
  const found: { path: string; bytes: number; isDir: boolean }[] = [];
  for (const entry of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const path = rel ? `${rel}/${entry.name}` : entry.name;
    const st = lstatSync(join(dir, path));
    found.push({ path, bytes: st.size, isDir: st.isDirectory() });
    if (st.isSymbolicLink()) throw new Error(`game/${path} is a symbolic link; game/ holds plain files only`);
    if (st.isDirectory()) found.push(...walk(dir, path));
  }
  return found;
}

/** The scorer's caps checked against the repository before anything is copied: every breach, not the first. */
function preflight(): string[] {
  const problems: string[] = [];
  const game = join(repo, 'game');
  if (!existsSync(join(game, 'index.html'))) problems.push('game/index.html is missing');
  const tree = walk(game);
  const bytes = tree.filter((f) => !f.isDir).reduce((sum, f) => sum + f.bytes, 0);
  if (tree.length > CAPS.game_max_files!) problems.push(`game/ has ${tree.length} entries (cap ${CAPS.game_max_files})`);
  if (bytes > CAPS.game_max_bytes!) problems.push(`game/ holds ${bytes} bytes (cap ${CAPS.game_max_bytes})`);
  for (const f of tree) if (Buffer.byteLength(f.path) > CAPS.game_path_max_bytes!) problems.push(`game/${f.path}: path too long`);

  const shots = readdirSync(join(repo, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (3 to 4 wanted)`);
  for (const name of shots) {
    const head = readFileSync(join(repo, 'screenshots', name)).subarray(0, 4);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8;
    const isPng = head[0] === 0x89 && head[1] === 0x50;
    if (!isJpeg && !isPng) problems.push(`screenshots/${name} is not a PNG or JPEG`);
    const size = lstatSync(join(repo, 'screenshots', name)).size;
    if (size > CAPS.screenshots!.max_bytes!) problems.push(`screenshots/${name} is ${size} bytes (cap ${CAPS.screenshots!.max_bytes})`);
  }
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  console.error(`main.ts: Spindle is not ready to hand in (${problems.length}):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(repo, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(repo, 'screenshots'), join(out, 'screenshots'), { recursive: true });
try {
  const dossier = buildDossier(out, CAPS);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`main.ts: Spindle handed in to ${out} (dossier.json ${Buffer.byteLength(dossier)} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: buildDossier refused Spindle: ${err.message}`);
  process.exitCode = 1;
}
