// Bouton « Organigramme | Code » en haut à droite : sur la vue d'un fichier, voir son schéma ou son code.
import { state, current, currentId } from '../state.js';
import { isWide } from '../layout/index.js';
import { isDir } from '../util.js';
import { renderCode } from './code.js';
import { renderPanel } from './panel.js';
import { codeEl } from './dom.js';

const el = document.getElementById('mode');

// [[fileOfView]]
// Fichier montré par la vue courante : celui du bloc qui l'ouvre, ou le fichier commun à tous ses blocs.
export function fileOfView() {
  const lid = currentId(), lvl = current();
  if (!lvl) return null;
  const parent = state.PARENT[lid];
  const pn = parent && state.LEVELS[parent[0]] && state.LEVELS[parent[0]].nodes[parent[1]];
  if (pn && pn.path && !isDir(pn.path)) return { node: pn, key: parent.join(':'), path: pn.path };
  const paths = new Set(Object.values(lvl.nodes).filter(n => n.path && n.state !== 'ext' && !n.row).map(n => n.path));
  const p = paths.size === 1 ? [...paths][0] : null;
  return isWide(lvl) && p && !isDir(p) ? { node: null, key: null, path: p } : null;
}

// [[renderMode]]
// Affiche le bouton (seulement sur la vue d'un fichier) et applique le mode choisi.
export function renderMode() {
  const f = fileOfView();
  el.hidden = !f;
  if (!f) { leaveCode(); return; }
  const mode = state.mode === 'code' ? 'code' : 'chart';
  el.innerHTML = `<button type="button" data-mode="chart" aria-pressed="${mode === 'chart'}">Organigramme</button>` +
    `<button type="button" data-mode="code" aria-pressed="${mode === 'code'}">Code</button>`;
  if (mode === 'code') showFullCode(f); else leaveCode();
}

// [[setMode]]
export function setMode(mode) {
  state.mode = mode;
  renderMode();
}

// [[showFullCode]]
// Code du fichier en grand, à la place du schéma (parties à relire surlignées).
function showFullCode(f) {
  if (state.viewer && state.viewer.full && state.viewer.path === f.path) return;
  state.viewer = { node: f.node, key: f.key, path: f.path, from: null, full: true };
  codeEl.classList.add('full');
  codeEl.hidden = false;
  renderPanel();
  renderCode();
}

// [[leaveCode]]
// Retour au schéma : le code en grand se ferme.
function leaveCode() {
  if (!state.viewer || !state.viewer.full) return;
  state.viewer = null;
  codeEl.classList.remove('full');
  codeEl.hidden = true;
  renderPanel();
}
