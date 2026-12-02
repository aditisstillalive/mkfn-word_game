// Takes Spindle's screenshots: serves game/, opens every shots.json query in headless Chromium at
// 1280×800 through the judge-check tool (which also fails on any console error, failed load or
// network request), then saves each PNG as a JPEG under screenshots/, kept under the 256 KiB cap.
// usage: node tools/make-shots.mjs [path/to/judge-check.mjs]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';

const repo = new URL('..', import.meta.url).pathname;
const check = process.argv[2] ?? join(homedir(), '.makefun/judge-check.mjs');
const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
const raw = mkdtempSync(join(tmpdir(), 'spindle-shots-'));

execFileSync('node', [check, join(repo, 'game'), ...shots.map((s) => `/${s.query}`), '--shots', raw, '--wait', '6000'], { stdio: 'inherit' });

shots.forEach((shot, i) => {
  const png = join(raw, `${String(i + 1).padStart(2, '0')}.png`);
  const jpg = join(repo, 'screenshots', shot.name);
  for (const q of [2, 3, 4, 5, 6]) {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', png, '-q:v', String(q), jpg]);
    if (statSync(jpg).size <= 240 * 1024) break;
  }
  console.log(`${shot.name}: ${statSync(jpg).size} bytes`);
});
rmSync(raw, { recursive: true, force: true });
