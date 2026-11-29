// Branche les clics et touches de la page sur les actions.
import { state, current, currentId } from './state.js';
import { keyOf, readKeys } from './review.js';
import { saveReview } from './api.js';
import { markRead, nativePath } from './model.js';
import { fit, zoomAt, justDragged } from './camera.js';
import { select, selectEdge, open, goTo, revealFile } from './actions.js';
import { paintStates } from './render/diagram.js';
import { renderPanel } from './render/panel.js';
import { openCode, closeCode, renderCode } from './render/code.js';
import { stage, crumbs, panel, codeEl, treeEl } from './render/dom.js';
import { goHome } from './render/home.js';
import { toggleDir } from './render/tree.js';
import { setMode } from './render/mode.js';
import { blockOf } from './explorer.js';

// [[initEvents]]
export function initEvents() {
  // Schéma : clic = sélectionner, double clic (< 400 ms) = ouvrir.
  let lastClick = { id: null, time: 0 };
  stage.addEventListener('click', e => {
    if (justDragged()) return;
    const edge = e.target.closest('[data-edge]');
    if (edge && edge.closest('.einfo, .hit')) { selectEdge(+edge.dataset.edge); return; }
    const g = e.target.closest('.node');
    if (!g) { select(null); return; }
    const id = g.dataset.id;
    const now = Date.now();
    if (lastClick.id === id && now - lastClick.time < 400) {
      lastClick = { id: null, time: 0 };
      open(id);
    } else {
      lastClick = { id, time: now };
      select(id);
    }
  });

  crumbs.addEventListener('click', e => {
    if (e.target.closest('[data-home]')) { goHome(); return; }
    const b = e.target.closest('[data-crumb]');
    if (b) goTo(+b.dataset.crumb);
  });

  // Bouton « Organigramme | Code ».
  document.getElementById('mode').addEventListener('click', e => {
    const b = e.target.closest('[data-mode]');
    if (b) setMode(b.dataset.mode);
  });

  // Explorateur : dossier = ouvrir/fermer ; fichier = aller à son bloc (ou voir son code s'il n'est pas sur la carte).
  treeEl.addEventListener('click', e => {
    const d = e.target.closest('[data-dir]');
    if (d) { toggleDir(d.dataset.dir); return; }
    const f = e.target.closest('[data-file]');
    if (f) revealFile({ p: f.dataset.file, at: blockOf(f.dataset.file) });
  });

  // Panneau : fichier rattaché, fermer, zoomer, voir le code, marquer relu.
  panel.addEventListener('click', e => {
    const fb = e.target.closest('[data-file]');
    if (fb && state.selected) { openCode(current().nodes[state.selected], fb.dataset.file); return; }
    const act = e.target.dataset && e.target.dataset.act;
    if (!act) return;
    if (act === 'close') { select(null); return; }
    const n = state.selected && current().nodes[state.selected];
    if (!n) return;
    if (act === 'zoom') open(state.selected);
    else if (act === 'code') openCode(n);
    else if (act === 'read') {
      saveReview(readKeys(currentId(), state.selected), 'ok');
      markRead(n); paintStates(); renderPanel();
    }
  });

  // Lecteur de code : entrée de dossier, fermer, retour, copier, marquer relu.
  codeEl.addEventListener('click', e => {
    const viewer = state.viewer;
    const opened = e.target.closest('[data-open]');
    if (opened && viewer) { openCode(viewer.node, opened.dataset.open); return; }
    const act = e.target.dataset && e.target.dataset.act;
    if (!act || !viewer) return;
    if (act === 'cclose') closeCode();
    else if (act === 'up') openCode(viewer.node, null);
    else if (act === 'copy') {
      navigator.clipboard.writeText(nativePath(viewer.path)).then(() => { e.target.textContent = 'Chemin copié'; });
    } else if (act === 'read') {
      const key = keyOf(viewer.node);
      if (key) saveReview(readKeys(...key.split(':')), 'ok');
      markRead(viewer.node);
      paintStates();
      renderCode();
    }
  });

  // Boutons de zoom et raccourcis clavier.
  document.getElementById('zin').onclick = () => zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, 1.25);
  document.getElementById('zout').onclick = () => zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, 0.8);
  document.getElementById('zfit').onclick = fit;

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') { state.viewer ? closeCode() : select(null); }
    if (e.key === '0') fit();
  });
}
