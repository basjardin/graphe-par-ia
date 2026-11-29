// Dessin du schéma SVG de la vue courante : zones, flèches, blocs.
import { NODE_W, NODE_H, ICONS, KIND_LABELS } from '../constants.js';
import { state, current, currentId } from '../state.js';
import { kindOf, stateOf, hasChild, countTodo } from '../model.js';
import { filesOf, fileSub } from '../files.js';
import { THEAD_H } from '../layout/table.js';
import { isWide } from '../layout/index.js';
import { esc } from '../util.js';
import { zonesG, edgesG, nodesG, labelsG, count, keyEl } from './dom.js';
import { paintTree } from './tree.js';

// [[shapeOf]]
// Forme d'un bloc : hexagone pour une condition, sinon rectangle (arrondi selon le type).
function shapeOf(n) {
  const { x, y, w, h } = n;
  if (n.shape === 'cond') {
    const p = 14;
    return `<polygon class="sh" points="${x + p},${y} ${x + w - p},${y} ${x + w},${y + h / 2} ${x + w - p},${y + h} ${x + p},${y + h} ${x},${y + h / 2}"/>`;
  }
  const rx = n.shape === 'start' || n.shape === 'end' ? h / 2 : n.row ? 0 : 6;
  return `<rect class="sh" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
}

// [[drawWide]]
// Bloc large (vues avec mise en page) : icône + titre + code (« s », facultatif : titre centré sinon).
function drawWide(id, n, k) {
  const pad = n.shape === 'cond' ? 18 : n.shape ? 16 : 10;
  const room = n.w - pad - 18 - (n.shape === 'cond' ? 18 : 10);
  const icon = k === 'ext' ? '' :
    `<svg class="ico" x="${n.x + pad}" y="${n.y + (n.s ? 12 : 19)}" width="10" height="10" viewBox="0 0 10 10">${ICONS[k]}</svg>`;
  return `<g class="node fnode${n.side ? ' side' : ''}" data-id="${id}">${shapeOf(n)}` + icon +
    `<text class="t" x="${n.x + pad + 18}" y="${n.y + (n.s ? 20 : 28)}" data-fit="${room}">${esc(n.t)}</text>` +
    (n.s ? `<text class="s mono" x="${n.x + pad + 18}" y="${n.y + 37}" data-fit="${room}">${esc(n.s)}</text>` : '') + '</g>';
}

// [[drawRow]]
// Ligne de tableau : une cellule par colonne.
function drawRow(id, n, lvl) {
  return `<g class="node fnode row${n.odd ? ' odd' : ''}" data-id="${id}">${shapeOf(n)}` +
    lvl.cols.map(c => {
      const v = n.row[c.k];
      return `<text class="cell${c.mono ? ' mono' : ''}${v ? '' : ' none'}" x="${n.x + c.x + 10}" y="${n.y + 18}">${esc(v || '—')}</text>`;
    }).join('') + '</g>';
}

// [[fitTexts]]
// Textes plus larges que leur bloc (mesurés après dessin) : resserrés pour tenir, jamais étirés.
function fitTexts(root) {
  root.querySelectorAll('text[data-fit]').forEach(t => {
    const max = +t.dataset.fit;
    if (t.getComputedTextLength() > max) { t.setAttribute('textLength', max); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
  });
}

// [[drawSmall]]
// Bloc compact (vues d'ensemble) : titre centré + fichiers rattachés.
function drawSmall(id, n, k) {
  const icon = k === 'ext' ? '' :
    `<svg class="ico" x="${n.x + 7}" y="${n.y + 6}" width="10" height="10" viewBox="0 0 10 10">${ICONS[k]}</svg>`;
  const fsub = k === 'ext' ? null : fileSub(filesOf(currentId(), id));
  const sub = fsub ? fsub.s : n.s || '';
  const room = NODE_W - 14;
  return `<g class="node" data-id="${id}"><rect class="sh" x="${n.x}" y="${n.y}" width="${NODE_W}" height="${NODE_H}" rx="6"/>` +
    icon +
    (fsub && fsub.lc ? `<text class="lc" x="${n.x + NODE_W - 7}" y="${n.y + 14}">${fsub.lc}</text>` : '') +
    `<text class="t" x="${n.x + NODE_W / 2}" y="${n.y + (sub ? 27 : 31)}" data-fit="${room}">${esc(n.t)}</text>` +
    `<text class="s${fsub ? ' mono' : ''}" x="${n.x + NODE_W / 2}" y="${n.y + 42}" data-fit="${room}">${esc(sub)}</text></g>`;
}

// [[tableHead]]
function tableHead(lvl) {
  if (lvl.layout !== 'table') return '';
  const y = lvl.tableY;
  return `<rect class="thead" x="0" y="${y}" width="${lvl.tableW}" height="${THEAD_H}"/>` +
    lvl.cols.map(c => `<text class="th" x="${c.x + 10}" y="${y + 19}">${esc(c.label)}</text>`).join('');
}

// [[drawKey]]
// Légende du bas (types de blocs).
export function drawKey() {
  keyEl.innerHTML = ['file', 'folder', 'part'].map(k =>
    `<span><svg class="ico" width="12" height="12" viewBox="0 0 10 10">${ICONS[k]}</svg>${KIND_LABELS[k]}</span>`).join('') +
    `<span><i class="dashed"></i>${KIND_LABELS.ext}</span>` +
    `<span class="tip">Pastille <b>i</b> sur une flèche : comment les deux communiquent</span>`;
}

// [[build]]
// Redessine tout le SVG de la vue courante.
export function build() {
  const lvl = current();
  const wide = isWide(lvl);
  // Fond : zones, titres de colonnes, en-tête de tableau.
  zonesG.innerHTML = (lvl.zones || []).map(z =>
    `<rect class="zone" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="12"/>` +
    `<text class="zl" x="${z.x + 14}" y="${z.y + 22}">${z.label}</text>`).join('') +
    (lvl.heads || []).map(h => `<text class="zl" x="${h.x}" y="${h.y}">${esc(h.label)}</text>`).join('') +
    tableHead(lvl);

  // Flèches sous les blocs ; leurs textes et pastilles « i » au-dessus (jamais cachés par un bloc).
  edgesG.innerHTML = lvl.edges.map((e, i) =>
    `<line${e.cls ? ` class="${e.cls}"` : ''} data-edge="${i}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/>` +
    (e.how ? `<line class="hit" data-edge="${i}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/>` : '')).join('');
  labelsG.innerHTML = lvl.edges.map((e, i) => {
    const px = e.px ?? (e.x1 + e.x2) / 2, py = e.py ?? (e.y1 + e.y2) / 2;
    return (e.text ? `<text x="${e.lx}" y="${e.ly}"${e.left ? ' class="left"' : ''}>${esc(e.text)}</text>` : '') +
      (e.how ? `<g class="einfo" data-edge="${i}"><circle cx="${px}" cy="${py}" r="7.5"/><text x="${px}" y="${py + 3.5}">i</text></g>` : '');
  }).join('');

  // Blocs.
  nodesG.innerHTML = Object.entries(lvl.nodes).map(([id, n]) => {
    const k = kindOf(n);
    if (n.row) return drawRow(id, n, lvl);
    if (wide) return drawWide(id, n, k);
    return drawSmall(id, n, k);
  }).join('');
  fitTexts(nodesG);
}

// [[paintStates]]
// Met à jour couleurs d'état et sélection sans redessiner.
export function paintStates() {
  const lvl = current();
  nodesG.querySelectorAll('.node').forEach(g => {
    const id = g.dataset.id;
    const n = lvl.nodes[id];
    const s = stateOf(n);
    g.classList.toggle('ext', s === 'ext');
    g.classList.toggle('warn', s === 'warn');
    g.classList.toggle('bad', s === 'bad');
    g.classList.toggle('group', hasChild(n));
    g.classList.toggle('sel', id === state.selected);
  });
  labelsG.querySelectorAll('.einfo').forEach(g => g.classList.toggle('sel', +g.dataset.edge === state.selectedEdge));
  const todo = countTodo();
  count.textContent = todo === 0 ? 'Tout est relu' : `${todo} à relire`;
  paintTree();
}
