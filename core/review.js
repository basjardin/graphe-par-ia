// États de relecture enregistrés dans .docia/review.json (ils priment sur le « state » écrit dans les vues).
// Format : { "nodes": { "<vue>:<bloc>": { "state": "ok|warn|bad", "at": "date ISO", "why": "raison" } } }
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
    n.note = r.state === 'ok' ? null : { at: r.at, why: r.why };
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
