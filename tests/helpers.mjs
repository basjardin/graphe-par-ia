// Outils communs aux tests : remplir l'état partagé avec de petites vues.
import { state } from '../app/js/state.js';
import { linkParents } from '../app/js/files.js';

// [[setLevels]]
// Met des vues dans l'état de l'app et calcule les liens parent -> enfant.
export function setLevels(levels, config = {}) {
  state.LEVELS = JSON.parse(JSON.stringify(levels));
  state.CONFIG = config;
  state.FILES = [];
  state.trail = [config.root || 'root'];
  linkParents();
  return state.LEVELS;
}

// [[level]]
// Vue minimale sans mise en page : blocs posés en x/y.
export function level(title, nodes, extra = {}) {
  const out = { title, nodes: {}, edges: [], ...extra };
  let x = 0;
  for (const [id, n] of Object.entries(nodes)) out.nodes[id] = { x: (x += 150), y: 0, t: id, role: 'r', ...n };
  return out;
}
