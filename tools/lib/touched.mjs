// Fichier modifié par l'IA -> blocs de la carte à relire (utilisé par « docia touched » et le hook).
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative, isAbsolute } from 'node:path';
import { state } from '../../app/js/state.js';
import { hasChild } from '../../app/js/model.js';
import { parseSections, nodeRanges } from '../../app/js/sections.js';

const overlaps = (a, b) => a.some(([x, y]) => b.some(([u, v]) => x <= v && u <= y));

// [[relPath]]
// Chemin relatif au projet, avec des /, ou null s'il est hors projet ou dans .docia.
export function relPath(projectDir, file) {
  const rel = relative(projectDir, isAbsolute(file) ? file : join(projectDir, file)).replace(/\\/g, '/');
  if (!rel || rel.startsWith('..') || rel.startsWith('.docia/') || isAbsolute(rel)) return null;
  return rel;
}

// [[linesOf]]
// Lignes (0-based, inclusives) où se trouve chaque texte inséré ; null = position inconnue.
export function linesOf(text, inserted) {
  const ranges = [];
  for (const s of inserted) {
    if (!s) return null;
    let at = text.indexOf(s);
    if (at < 0) return null;
    while (at >= 0) {
      const a = text.slice(0, at).split('\n').length - 1;
      ranges.push([a, a + s.split('\n').length - 1]);
      at = text.indexOf(s, at + s.length);
    }
  }
  return ranges;
}

// [[blocksFor]]
// Blocs à marquer pour ce fichier ; state doit déjà contenir le projet préparé (checks.prepare).
export function blocksFor(projectDir, rel, ranges) {
  // 1. Blocs dont c'est le fichier (path ou files).
  const own = [];
  for (const [lid, lvl] of Object.entries(state.LEVELS)) {
    for (const [id, n] of Object.entries(lvl.nodes)) {
      if (n.state === 'ext' || hasChild(n)) continue;
      if (n.path === rel || (n.files || []).includes(rel)) own.push({ key: lid + ':' + id, n });
    }
  }
  // 2. Sinon, le bloc auquel le fichier est rattaché (dossier, groupe).
  if (!own.length) {
    const f = state.FILES.find(x => x.p === rel || (x.count && rel.startsWith(x.p + '/')));
    return f && f.at ? [f.at] : [];
  }
  // 3. Lignes connues : seulement les parties touchées ; sinon tout le fichier.
  const full = join(projectDir, rel);
  if (ranges && existsSync(full) && !statSync(full).isDirectory()) {
    const lines = readFileSync(full, 'utf8').replace(/\r\n/g, '\n').split('\n');
    const sections = parseSections(lines);
    const mine = own.filter(o => o.n.path === rel).map(o => ({ ...o, r: nodeRanges(o.n, sections, lines) }));
    const hit = mine.filter(o => overlaps(o.r, ranges));
    if (hit.length) return hit.map(o => o.key);
    // Lignes hors de toute partie : le bloc dont le code commence juste au-dessus.
    const first = Math.min(...ranges.map(r => r[0]));
    const startBefore = o => Math.max(-1, ...o.r.map(r => r[0]).filter(a => a <= first));
    const best = Math.max(-1, ...mine.map(startBefore));
    if (best >= 0) return mine.filter(o => startBefore(o) === best).map(o => o.key);
    const whole = own.filter(o => !(o.n.sections && o.n.sections.length) && !o.n.ident);
    if (whole.length) return whole.map(o => o.key);
  }
  return own.map(o => o.key);
}
