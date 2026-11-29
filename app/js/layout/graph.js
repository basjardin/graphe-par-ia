// Mise en page « graph » : vue d'ensemble placée toute seule à partir des liens (aucune coordonnée à écrire).
// Entrée : nodes, links [{ from, to, text?, how? }], zones [{ label, nodes: [ids] }] facultatives, col facultatif par bloc.
import { NODE_W, NODE_H } from '../constants.js';
import { spreadParallel, placeLabels } from './labels.js';

export const COL_W = 185, ROW_H = 70, PAD_X = 20, PAD_TOP = 40, PAD_BOTTOM = 20, ZONE_GAP = 15, WRAP = 4;

// [[bands]]
// Bandes horizontales : zones déclarées, puis une bande sans cadre pour les blocs restants.
function bands(lvl) {
  const ids = Object.keys(lvl.nodes), taken = new Set();
  const out = (lvl.zones || []).map(z => {
    const nodes = z.nodes.filter(id => lvl.nodes[id] && !taken.has(id));
    nodes.forEach(id => taken.add(id));
    return { label: z.label, nodes, framed: true };
  });
  const rest = ids.filter(id => !taken.has(id));
  if (rest.length) out.push({ label: null, nodes: rest, framed: false });
  return out;
}

// [[columns]]
// Colonne de chaque bloc : après ses prédécesseurs (même bande : +1, autre bande : même colonne permise).
function columns(lvl, bandOf) {
  const col = {}, ids = Object.keys(lvl.nodes);
  for (const id of ids) col[id] = Number.isInteger(lvl.nodes[id].col) ? lvl.nodes[id].col : 0;
  // Relaxation bornée : une boucle dans les liens ne fait pas tourner à l'infini.
  for (let pass = 0; pass < ids.length; pass++) {
    let moved = false;
    for (const l of lvl.links) {
      // Un bloc à colonne forcée ne bouge pas et ne pousse pas les autres (ex. bloc externe posé à droite).
      if (Number.isInteger(lvl.nodes[l.to].col) || Number.isInteger(lvl.nodes[l.from].col)) continue;
      const want = col[l.from] + (bandOf[l.from] === bandOf[l.to] ? 1 : 0);
      if (want > col[l.to] && want <= ids.length) { col[l.to] = want; moved = true; }
    }
    if (!moved) break;
  }
  return col;
}

// [[rows]]
// Lignes dans une bande : chaque bloc vise la moyenne de ses voisins déjà placés, sans chevauchement.
function rows(band, col, links) {
  const row = {}, inBand = new Set(band.nodes);
  const near = id => links.flatMap(l => (l.from === id ? [l.to] : l.to === id ? [l.from] : [])).filter(n => inBand.has(n));
  const order = id => band.nodes.indexOf(id);
  const place = ids => {
    let prev = -Infinity;
    ids.sort((a, b) => a.want - b.want || order(a.id) - order(b.id))
      .forEach(x => { row[x.id] = Math.max(x.want, prev + 1); prev = row[x.id]; });
  };
  const cols = [...new Set(band.nodes.map(id => col[id]))].sort((a, b) => a - b);
  const byCol = c => band.nodes.filter(id => col[id] === c);
  const mean = ids => ids.reduce((a, n) => a + row[n], 0) / ids.length;
  // Passe 1, de gauche à droite : voisins déjà placés, sinon ordre d'écriture.
  const lonely = new Set();
  for (const c of cols) {
    place(byCol(c).map((id, i) => {
      const done = near(id).filter(n => n in row);
      if (!done.length) lonely.add(id);
      return { id, want: done.length ? mean(done) : i };
    }));
  }
  // Passe 2 : les blocs placés sans voisin se recentrent sur leurs voisins (ex. un bloc qui lance tous les autres).
  for (const c of cols) {
    const ids = byCol(c);
    if (!ids.some(id => lonely.has(id))) continue;
    place(ids.map(id => {
      const nb = near(id);
      return { id, want: lonely.has(id) && nb.length ? mean(nb) : row[id] };
    }));
  }
  // La première ligne de la bande devient 0.
  const min = Math.min(...band.nodes.map(id => row[id]));
  for (const id of band.nodes) row[id] -= min;
  return row;
}

// [[grid]]
// Bande qu'aucun lien ne touche : simple grille de WRAP blocs par ligne.
function grid(band, col, row) {
  band.nodes.forEach((id, i) => { col[id] = i % WRAP; row[id] = Math.floor(i / WRAP); });
}

// [[clip]]
// Segment entre les bords de deux blocs (pas entre leurs centres).
function clip(a, b, gapEnd) {
  const ax = a.x + NODE_W / 2, ay = a.y + NODE_H / 2, bx = b.x + NODE_W / 2, by = b.y + NODE_H / 2;
  const dx = bx - ax, dy = by - ay;
  const t = r => Math.min(Math.abs((NODE_W / 2 + r) / (dx || 1e-9)), Math.abs((NODE_H / 2 + r) / (dy || 1e-9)));
  const ts = t(0), te = 1 - t(gapEnd);
  return { x1: ax + dx * ts, y1: ay + dy * ts, x2: ax + dx * te, y2: ay + dy * te };
}

// [[layoutGraph]]
export function layoutGraph(lvl) {
  lvl.links = lvl.links || [];
  const bs = bands(lvl), bandOf = {};
  bs.forEach((b, i) => b.nodes.forEach(id => { bandOf[id] = i; }));
  const col = columns(lvl, bandOf), row = {};

  // Lignes bande par bande.
  for (const b of bs) {
    const touched = lvl.links.some(l => b.nodes.includes(l.from) || b.nodes.includes(l.to));
    if (!touched && !b.nodes.some(id => Number.isInteger(lvl.nodes[id].col))) grid(b, col, row);
    else Object.assign(row, rows(b, col, lvl.links));
  }

  // Écart entre colonnes : assez large pour le plus long texte de flèche horizontale (sinon il déborde sur les blocs).
  const longest = Math.max(0, ...lvl.links.filter(l => col[l.from] !== col[l.to]).map(l => (l.text || '').length));
  const colW = NODE_W + Math.min(150, Math.max(COL_W - NODE_W, longest * 6.4 + 26));
  // Bandes empilées ; toutes ont la largeur du schéma.
  const maxCol = Math.max(...Object.values(col));
  const width = maxCol * colW + NODE_W + 2 * PAD_X;
  const zones = [];
  let y = 0;
  for (const b of bs) {
    const h = PAD_TOP + Math.max(...b.nodes.map(id => row[id])) * ROW_H + NODE_H + PAD_BOTTOM;
    for (const id of b.nodes) Object.assign(lvl.nodes[id], { x: PAD_X + col[id] * colW, y: y + PAD_TOP + row[id] * ROW_H });
    if (b.framed) zones.push({ x: 0, y, w: width, h, label: b.label });
    y += h + ZONE_GAP;
  }
  lvl.zones = zones;

  // Flèches entre les bords des blocs ; flèches parallèles écartées ; textes placés hors des blocs.
  lvl.edges = lvl.links.map(l => ({ ...clip(lvl.nodes[l.from], lvl.nodes[l.to], 2), from: l.from, to: l.to, text: l.text || '', how: l.how }));
  spreadParallel(lvl.edges);
  placeLabels(lvl.edges, Object.values(lvl.nodes));
}
