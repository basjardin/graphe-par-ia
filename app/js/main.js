// Point d'entrée : charge le projet depuis server.py puis affiche la première vue.
import { state } from './state.js';
import { linkParents, attachFiles } from './files.js';
import { layoutLevel } from './layout/index.js';
import { validateProject, findCycles } from './validate.js';
import { esc } from './util.js';
import { initCamera } from './camera.js';
import { initEvents } from './events.js';
import { show } from './actions.js';
import { drawKey } from './render/diagram.js';
import { drawTree } from './render/tree.js';
import { errorsEl } from './render/dom.js';

// Lit /api/project, calcule les mises en page et rattache les fichiers.
async function loadProject() {
  const r = await fetch('/api/project');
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
  state.FILES = attachFiles(data.files);
  document.title = (state.CONFIG.name || 'Projet') + ' - lecteur de code';
  // Garde la vue ouverte si elle existe encore, sinon repart de la racine.
  const root = state.CONFIG.root || 'root';
  state.trail = state.trail.filter(id => state.LEVELS[id]);
  if (!state.trail.length && state.LEVELS[root]) state.trail = [root];
  errorsEl.hidden = !state.LOAD_ERRORS.length;
  errorsEl.innerHTML = state.LOAD_ERRORS.map(e => `<div>${esc(e)}</div>`).join('');
}

drawKey();
initCamera();
initEvents();

loadProject().then(() => {
  drawTree();
  if (state.trail.length) show();
}).catch(err => {
  errorsEl.hidden = false;
  errorsEl.textContent = 'Impossible de charger le projet : ' + err.message;
});
