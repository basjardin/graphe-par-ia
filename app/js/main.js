// Point d'entrée : charge le projet depuis server.py puis affiche la première vue.
import { state } from './state.js';
import { linkParents, attachFiles } from './files.js';
import { layoutLevel } from './layout/index.js';
import { validateProject, findCycles } from './validate.js';
import { applyReview } from './review.js';
import { esc } from './util.js';
import { initCamera } from './camera.js';
import { initEvents } from './events.js';
import { show, refresh } from './actions.js';
import { initLive } from './live.js';
import { renderCode, forgetCode } from './render/code.js';
import { drawKey } from './render/diagram.js';
import { drawTree } from './render/tree.js';
import { errorsEl, buildingEl } from './render/dom.js';
import { showHome } from './render/home.js';

// [[loadProject]]
// Lit /api/project, calcule les mises en page et rattache les fichiers.
async function loadProject() {
  const r = await fetch('/api/project');
  if (r.status === 409) return false; // aucun projet ouvert : accueil
  if (!r.ok) throw new Error('serveur injoignable');
  const data = await r.json();
  state.CONFIG = data.config || {};
  state.PROJECT_DIR = data.dir;
  state.LEVELS = data.levels;
  state.LOAD_ERRORS = [...data.errors];
  // Signale les erreurs de format, et coupe les boucles de vues qui bloqueraient l'app.
  state.LOAD_ERRORS.push(...validateProject(state.CONFIG, state.LEVELS));
  for (const c of findCycles(state.LEVELS)) delete state.LEVELS[c.level].nodes[c.node].child;
  linkParents();
  // Une vue qui ne se met pas en page est retirée et signalée, sans bloquer les autres.
  for (const [id, lvl] of Object.entries(state.LEVELS)) {
    try { layoutLevel(lvl); } catch (err) { state.LOAD_ERRORS.push(`${id}.json : ${err.message}`); delete state.LEVELS[id]; }
  }
  applyReview(state.LEVELS, data.review);
  state.RAW_FILES = data.files;
  state.FILES = attachFiles(data.files);
  document.title = (state.CONFIG.name || 'Projet') + ' - lecteur de code';
  // Garde la vue ouverte si elle existe encore, sinon repart de la racine.
  const root = state.CONFIG.root || 'root';
  state.trail = state.trail.filter(id => state.LEVELS[id]);
  if (!state.trail.length && state.LEVELS[root]) state.trail = [root];
  // Claude construit la carte : bandeau avec l'étape en cours.
  buildingEl.hidden = !data.building;
  if (data.building) buildingEl.textContent = `Claude construit la carte… ${data.building.step || ''}`;
  errorsEl.hidden = !state.LOAD_ERRORS.length;
  errorsEl.innerHTML = state.LOAD_ERRORS.map(e => `<div>${esc(e)}</div>`).join('');
  return true;
}

// [[reload]]
// Rechargement en direct : la vue, la sélection, le code ouvert et la caméra sont gardés.
async function reload(files) {
  const before = state.trail.join('/');
  if (!(await loadProject())) return showHome();
  forgetCode(files);
  if (state.selected && !state.LEVELS[state.trail[state.trail.length - 1]].nodes[state.selected]) state.selected = null;
  // Le lecteur suit son bloc rechargé (même vue:bloc), sinon garde juste le fichier.
  if (state.viewer && state.viewer.key) {
    const [lid, id] = state.viewer.key.split(':');
    state.viewer.node = (state.LEVELS[lid] && state.LEVELS[lid].nodes[id]) || null;
  }
  state.selectedEdge = null;
  drawTree();
  if (!state.trail.length) return;
  if (state.trail.join('/') === before) refresh(); else show();
  if (state.viewer && (!files.length || files.some(f => f === state.viewer.path || f.startsWith('.docia/')))) renderCode();
}

drawKey();
initCamera();
initEvents();
loadProject().then(found => {
  if (!found) return showHome();
  // Rechargement en direct : seulement quand un projet est ouvert.
  initLive(files => reload(files).catch(err => {
    errorsEl.hidden = false;
    errorsEl.textContent = 'Rechargement impossible : ' + err.message;
  }));
  drawTree();
  if (state.trail.length) show();
}).catch(err => {
  errorsEl.hidden = false;
  errorsEl.textContent = 'Impossible de charger le projet : ' + err.message;
});
