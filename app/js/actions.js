// Actions de navigation : afficher une vue, sélectionner, ouvrir, remonter.
import { state, current } from './state.js';
import { hasChild } from './model.js';
import { levelPath } from './files.js';
import { fit } from './camera.js';
import { build, paintStates } from './render/diagram.js';
import { renderPanel } from './render/panel.js';
import { openCode, closeCode, renderCode } from './render/code.js';
import { drawCrumbs } from './render/crumbs.js';
import { codeEl } from './render/dom.js';
import { renderMode } from './render/mode.js';

// [[show]]
// Redessine entièrement la vue courante.
export function show() {
  build();
  fit();
  paintStates();
  renderPanel();
  drawCrumbs();
  renderMode();
}

// [[refresh]]
// Redessine après un rechargement, sans toucher à la caméra.
export function refresh() {
  build();
  paintStates();
  renderPanel();
  drawCrumbs();
  renderMode();
}

// [[select]]
// Sélectionne un bloc ; si le lecteur est ouvert, il suit le bloc.
export function select(id) {
  state.selected = id;
  state.selectedEdge = null;
  const n = id && current().nodes[id];
  if (state.viewer) {
    if (n && n.path && n.state !== 'ext') { openCode(n); paintStates(); return; }
    state.viewer = null;
    codeEl.hidden = true;
  }
  paintStates();
  renderPanel();
}

// [[selectEdge]]
export function selectEdge(i) {
  state.selected = null;
  state.selectedEdge = i;
  if (state.viewer) { state.viewer = null; codeEl.hidden = true; }
  paintStates();
  renderPanel();
}

// [[open]]
// Double-clic : entre dans la vue du bloc, sinon ouvre son code.
export function open(id) {
  const n = current().nodes[id];
  if (n.state === 'ext') return;
  if (hasChild(n)) {
    state.trail.push(n.child);
    state.selected = null;
    state.selectedEdge = null;
    closeCode();
    show();
  } else if (n.path) {
    openCode(n);
  }
}

// [[goTo]]
// Remonte au niveau i du fil d'Ariane.
export function goTo(i) {
  state.trail = state.trail.slice(0, i + 1);
  state.selected = null;
  state.selectedEdge = null;
  closeCode();
  show();
}

// [[revealFile]]
// Va au bloc qui porte un fichier de la liste ; fichier hors carte : ouvre juste son code.
export function revealFile(f) {
  if (!f.at) {
    state.selected = null; state.selectedEdge = null;
    state.viewer = { node: null, path: f.p, from: null };
    codeEl.hidden = false;
    paintStates(); renderPanel(); renderCode();
    return;
  }
  const [lid, id] = f.at.split(':');
  state.trail = levelPath(lid);
  state.selectedEdge = null;
  if (state.viewer) { state.viewer = null; codeEl.hidden = true; }
  state.selected = id;
  show();
}
