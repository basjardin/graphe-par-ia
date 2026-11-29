// Fichiers du projet : chacun est rattaché au bloc le plus précis de la carte.
import { UNMAPPED } from './constants.js';
import { state } from './state.js';
import { baseName } from './util.js';

// [[linkParents]]
// Retient pour chaque vue le bloc qui l'ouvre (vue parente + id du bloc).
export function linkParents() {
  state.PARENT = {};
  for (const [lid, lvl] of Object.entries(state.LEVELS)) {
    for (const [id, n] of Object.entries(lvl.nodes)) if (n.child && state.LEVELS[n.child]) state.PARENT[n.child] = [lid, id];
  }
}

// [[levelPath]]
// Chemin de vues depuis la racine jusqu'à lid.
export function levelPath(lid) {
  const chain = [lid];
  while (state.PARENT[chain[0]]) chain.unshift(state.PARENT[chain[0]][0]);
  return chain;
}

// [[attachFiles]]
// Rattache chaque fichier au bloc le plus précis : chemin exact (path ou files), sinon dossier parent.
export function attachFiles(raw) {
  // 1. Cibles possibles : les chemins déclarés par les blocs.
  const targets = [];
  for (const [lid, lvl] of Object.entries(state.LEVELS)) {
    const depth = levelPath(lid).length;
    for (const [id, n] of Object.entries(lvl.nodes)) {
      if (n.state === 'ext' || n.sections || n.side) continue;
      for (const p of [n.path, ...(n.files || [])]) if (p) targets.push({ at: lid + ':' + id, p: p.replace(/\/$/, ''), depth });
    }
  }
  const groups = state.CONFIG.groups || [];
  const groupOf = p => { for (const [g, pre] of groups) if (p.startsWith(pre)) return g; return 'Projet'; };
  const order = g => g === UNMAPPED ? -1 : (i => (i < 0 ? groups.length : i))(groups.findIndex(([x]) => x === g));

  // 2. Meilleure cible par fichier ; les fichiers pris par un même dossier deviennent une seule ligne.
  const out = [], folders = {};
  for (const f of raw) {
    let best = null, score = -1;
    for (const t of targets) {
      const s = f.p === t.p ? 1e6 + t.depth : f.p.startsWith(t.p + '/') ? t.p.length : -1;
      if (s > score) { score = s; best = t; }
    }
    if (!best) out.push({ ...f, g: UNMAPPED, at: null });
    else if (score >= 1e6) out.push({ ...f, g: groupOf(f.p), at: best.at });
    else {
      const key = best.p + '|' + best.at;
      if (!folders[key]) out.push(folders[key] = { p: best.p, count: 0, n: 0, g: groupOf(best.p + '/'), at: best.at });
      folders[key].count++;
      folders[key].n += f.n;
    }
  }

  // 3. Tri par groupe (ordre de docia.json), ordre d'origine gardé dans chaque groupe.
  return out.map((f, i) => [f, i]).sort((a, b) => order(a[0].g) - order(b[0].g) || a[1] - b[1]).map(x => x[0]);
}

// [[levelsUnder]]
// La vue lid et toutes les vues en dessous.
export function levelsUnder(lid) {
  const out = [lid];
  for (const n of Object.values(state.LEVELS[lid].nodes)) if (n.child && state.LEVELS[n.child]) out.push(...levelsUnder(n.child));
  return out;
}

// [[filesOf]]
// Fichiers d'un bloc : les siens + ceux de toutes les vues sous lui.
export function filesOf(lid, id) {
  const n = state.LEVELS[lid].nodes[id];
  const subs = n.child && state.LEVELS[n.child] ? levelsUnder(n.child) : [];
  return state.FILES.filter(f => f.at && (f.at === lid + ':' + id || subs.includes(f.at.split(':')[0])));
}

export function sumLines(fs) { return fs.reduce((a, f) => a + (f.n || 0), 0); }
export function sumCount(fs) { return fs.reduce((a, f) => a + (f.count || 1), 0); }
export function fileLabel(f) { return f.count ? baseName(f.p) + '/' : baseName(f.p); }

// [[fileSub]]
// Résumé court d'une liste de fichiers : nom ou nombre (s), lignes (lc).
export function fileSub(fs) {
  if (!fs.length) return null;
  if (fs.length === 1) {
    const f = fs[0];
    return f.count ? { s: baseName(f.p) + '/', lc: `${f.count} fichiers` } : { s: baseName(f.p).replace(/\.java$/, ''), lc: `${f.n} l.` };
  }
  const code = fs.filter(f => !f.count);
  if (code.length === fs.length) return { s: `${fs.length} fichiers`, lc: `${sumLines(fs)} l.` };
  return { s: `${sumCount(fs)} fichiers`, lc: code.length ? `${sumLines(code)} l.` : '' };
}
