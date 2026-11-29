// Textes de « docia map » et « docia todo » : la carte et les blocs à relire, lisibles par une IA ou un humain.
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { state } from '../../app/js/state.js';
import { stateOf, hasChild } from '../../app/js/model.js';
import { parseSections, nodeRanges } from '../../app/js/sections.js';

const LABEL = { ok: '', warn: '[à relire]', bad: '[problème]', ext: '(externe)' };

// [[mapText]]
// Carte : vues imbriquées depuis la racine, un bloc par ligne avec son fichier.
export function mapText() {
  const root = state.CONFIG.root || 'root';
  const out = [`${state.CONFIG.name || 'Projet'} : ${Object.keys(state.LEVELS).length} vues`];
  const seen = new Set();
  const walk = (lid, depth) => {
    if (seen.has(lid) || !state.LEVELS[lid]) return;
    seen.add(lid);
    const lvl = state.LEVELS[lid], pad = '  '.repeat(depth);
    // Fichier commun à tous les blocs de la vue : écrit une seule fois, sur la ligne de la vue.
    const paths = new Set(Object.values(lvl.nodes).filter(n => n.state !== 'ext' && !n.row).map(n => n.path));
    const common = paths.size === 1 ? [...paths][0] : null;
    out.push(`${pad}vue ${lid} « ${lvl.title} »${lvl.layout ? ` [${lvl.layout}]` : ''}${common ? '  ' + common : ''}`);
    for (const [id, n] of Object.entries(lvl.nodes)) {
      if (n.row) continue; // lignes de tableau : générées depuis « rows »
      const where = [n.path === common ? '' : n.path, ...(n.sections || []).map(s => `[[${s}]]`)].filter(Boolean).join(' ');
      out.push(`${pad}  ${lid}:${id}  ${n.t}${where ? '  ' + where : ''}  ${LABEL[stateOf(n)]}`.trimEnd());
      if (hasChild(n)) walk(n.child, depth + 2);
    }
  };
  walk(root, 0);
  // Vues jamais ouvertes depuis la racine.
  for (const lid of Object.keys(state.LEVELS)) if (!seen.has(lid)) { out.push(`(vue isolée, aucun bloc ne l'ouvre)`); walk(lid, 1); }
  const lost = state.FILES.filter(f => !f.at);
  out.push('', lost.length ? `Pas encore sur la carte (${lost.length}) : ${lost.map(f => f.p).join(', ')}` : 'Chaque fichier a sa place sur la carte.');
  return out.join('\n');
}

// [[todoText]]
// À relire : chaque bloc warn/bad avec ses lignes dans le fichier.
export function todoText(projectDir) {
  const out = [];
  for (const [lid, lvl] of Object.entries(state.LEVELS)) {
    for (const [id, n] of Object.entries(lvl.nodes)) {
      if (n.state !== 'warn' && n.state !== 'bad') continue;
      let lines = '';
      const full = n.path && join(projectDir, n.path);
      if (full && existsSync(full) && !statSync(full).isDirectory()) {
        const text = readFileSync(full, 'utf8').replace(/\r\n/g, '\n').split('\n');
        const r = nodeRanges(n, parseSections(text), text);
        if (r.length) lines = ' l. ' + r.map(([a, b]) => (a === b ? `${a + 1}` : `${a + 1}-${b + 1}`)).join(', ');
      }
      const why = n.note && n.note.why ? ` : ${n.note.why}` : '';
      out.push(`${LABEL[n.state]} ${lid}:${id}  ${n.t}  ${n.path || ''}${lines}${why}`);
    }
  }
  return out.length ? out.join('\n') : 'Rien à relire.';
}
