// Aides de navigation sur la carte : fichier d'une vue, bloc d'un fichier, clés de relecture.
import { state } from '@core/state.js';
import { isWide } from '@core/layout/index.js';
import { isDir } from '@core/util.js';
import { levelPath } from '@core/files.js';
import { blockOf } from '@core/explorer.js';

// [[fileOfView]]
// Fichier montré par une vue : celui du bloc qui l'ouvre, ou le fichier commun à tous ses blocs (sinon null).
export function fileOfView(lid) {
  const lvl = state.LEVELS[lid];
  if (!lvl) return null;
  const parent = state.PARENT[lid];
  const pn = parent && state.LEVELS[parent[0]] && state.LEVELS[parent[0]].nodes[parent[1]];
  if (pn && pn.path && !isDir(pn.path)) return { path: pn.path, key: parent.join(':') };
  const paths = new Set(Object.values(lvl.nodes).filter(n => n.path && n.state !== 'ext' && !n.row).map(n => n.path));
  const p = paths.size === 1 ? [...paths][0] : null;
  return isWide(lvl) && p && !isDir(p) ? { path: p, key: null } : null;
}

// [[locate]]
// Où montrer un fichier : { trail, id } de son bloc, ou null s'il n'est pas sur la carte.
export function locate(path) {
  const at = blockOf(path);
  if (!at) return null;
  const [lid, id] = at.split(':');
  return { trail: levelPath(lid), id };
}

// [[nodeOf]]
// Bloc d'une clé « vue:bloc » (null s'il n'existe plus).
export function nodeOf(key) {
  if (!key) return null;
  const [lid, id] = key.split(':');
  return (state.LEVELS[lid] && state.LEVELS[lid].nodes[id]) || null;
}
