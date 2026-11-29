// Règles sur les blocs : type, état de relecture, taille.
import { NODE_W, NODE_H, RANK } from './constants.js';
import { state } from './state.js';
import { isDir } from './util.js';

export function hasChild(n) { return !!(n.child && state.LEVELS[n.child]); }

// [[kindOf]]
// Type affiché : fichier entier, dossier, partie de fichier ou externe.
export function kindOf(n) {
  if (n.state === 'ext') return 'ext';
  if (!n.path) return 'part';
  if (n.sections) return 'part';
  return isDir(n.path) ? 'folder' : 'file';
}

// [[stateOf]]
// État d'un bloc : le sien pour une feuille ; pour un groupe, le pire entre le sien et ceux de ses enfants.
export function stateOf(n) {
  if (n.state === 'ext') return 'ext';
  if (hasChild(n)) {
    let worst = RANK[n.state] ? n.state : 'ok';
    for (const c of Object.values(state.LEVELS[n.child].nodes)) {
      const s = stateOf(c);
      if (s !== 'ext' && RANK[s] > RANK[worst]) worst = s;
    }
    return worst;
  }
  return n.state || 'ok';
}

// [[markRead]]
// Marque relu le bloc, ou toutes ses feuilles si c'est un groupe.
export function markRead(n) {
  if (hasChild(n)) {
    if (n.state) n.state = 'ok';
    for (const c of Object.values(state.LEVELS[n.child].nodes)) if (c.state !== 'ext') markRead(c);
  } else if (n.state !== 'ext') {
    n.state = 'ok';
  }
}

// [[countTodo]]
// Nombre de blocs à relire dans tout le projet (état propre de chaque bloc, groupes compris).
export function countTodo() {
  let todo = 0;
  for (const lvl of Object.values(state.LEVELS)) {
    for (const n of Object.values(lvl.nodes)) {
      if (n.state === 'ext') continue;
      const s = n.state || 'ok';
      if (s === 'warn' || s === 'bad') todo++;
    }
  }
  return todo;
}

// [[nativePath]]
// Chemin Windows complet, pour « Copier le chemin ».
export function nativePath(path) { return (state.PROJECT_DIR + path).replace(/\//g, '\\'); }

export function nw(n) { return n.w || NODE_W; }
export function nh(n) { return n.h || NODE_H; }
