// États de relecture enregistrés dans .docia/review.json (ils priment sur le « state » écrit dans les vues).
// Format : { "nodes": { "<vue>:<bloc>": { "state": "ok|warn|bad", "at": "date ISO", "why": "raison", "files": ["chemin"] } } }
import { state } from './state.js';

export const REVIEW_STATES = ['ok', 'warn', 'bad'];

// [[applyReview]]
// Applique les états enregistrés aux blocs (à faire après la mise en page : les lignes de tableau existent alors).
export function applyReview(levels, review) {
  const nodes = (review && review.nodes) || {};
  for (const [key, r] of Object.entries(nodes)) {
    const [lid, id] = key.split(':');
    const n = levels[lid] && levels[lid].nodes[id];
    if (!n || n.state === 'ext' || !r || !REVIEW_STATES.includes(r.state)) continue;
    n.state = r.state;
    n.note = r.state === 'ok' ? null : { at: r.at, why: r.why, files: Array.isArray(r.files) ? r.files : [] };
  }
}

// [[keyOf]]
// Clé « vue:bloc » d'un bloc chargé (null s'il n'est sur aucune vue).
export function keyOf(node) {
  for (const [lid, lvl] of Object.entries(state.LEVELS)) {
    for (const [id, n] of Object.entries(lvl.nodes)) if (n === node) return lid + ':' + id;
  }
  return null;
}

// [[readKeys]]
// Clés à enregistrer « relu » pour un bloc : lui-même, et toutes ses feuilles si c'est un groupe.
export function readKeys(lid, id) {
  const n = state.LEVELS[lid].nodes[id];
  const out = [lid + ':' + id];
  if (n.child && state.LEVELS[n.child]) {
    for (const [cid, c] of Object.entries(state.LEVELS[n.child].nodes)) if (c.state !== 'ext') out.push(...readKeys(n.child, cid));
  }
  return out;
}

// [[notedFiles]]
// Fichiers cités par les notes « à relire » d'un bloc et de tout ce qu'il contient.
// null : aucune note ne nomme de fichier (on ne sait pas lesquels, on ne restreint rien).
export function notedFiles(n) {
  const out = new Set();
  let seen = false;
  const walk = node => {
    if (node.note && node.note.files && node.note.files.length) { seen = true; node.note.files.forEach(f => out.add(f)); }
    if (node.child && state.LEVELS[node.child]) Object.values(state.LEVELS[node.child].nodes).forEach(walk);
  };
  walk(n);
  return seen ? out : null;
}

// [[fileState]]
// État à montrer pour un fichier rattaché à un bloc : celui du bloc (st), sauf pour un bloc
// qui couvre plusieurs fichiers, où seuls ceux que la note nomme restent « à relire ».
export function fileState(path, n, st) {
  if (st === 'ok' || st === 'ext' || n.path === path) return st;
  const files = notedFiles(n);
  return files === null || files.has(path) ? st : 'ok';
}
