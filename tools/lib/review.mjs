// Lecture / écriture de .docia/review.json côté outils (même format que app/backend/review.py).
import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

export function reviewPath(projectDir) { return join(projectDir, '.docia', 'review.json'); }

// [[loadReview]]
export function loadReview(projectDir) {
  try {
    const data = JSON.parse(readFileSync(reviewPath(projectDir), 'utf8'));
    return data && typeof data.nodes === 'object' && data.nodes ? data : { nodes: {} };
  } catch { return { nodes: {} }; }
}

// [[nowIso]]
// Date locale avec fuseau, comme datetime.isoformat() côté Python.
function nowIso() {
  const d = new Date(), off = -d.getTimezoneOffset(), pad = n => String(Math.floor(Math.abs(n))).padStart(2, '0');
  const local = new Date(d.getTime() + off * 60000).toISOString().slice(0, 19);
  return `${local}${off >= 0 ? '+' : '-'}${pad(off / 60)}:${pad(off % 60)}`;
}

// [[setStates]]
// Enregistre des états { "vue:bloc": "warn" } ; écriture atomique (fichier temporaire puis remplacement).
export function setStates(projectDir, changes, why) {
  const data = loadReview(projectDir);
  const at = nowIso();
  for (const [key, st] of Object.entries(changes)) data.nodes[key] = why ? { state: st, at, why } : { state: st, at };
  const path = reviewPath(projectDir), tmp = path + '.tmp';
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  renameSync(tmp, path);
  return data;
}

// [[findProject]]
// Dossier projet : le plus proche parent (de start) qui contient .docia/.
export function findProject(start) {
  let dir = resolve(start);
  for (;;) {
    if (existsSync(join(dir, '.docia'))) return dir;
    const up = dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}
