// Modifie review.json sans effet de bord : chaque fonction renvoie un nouvel objet.
import type { Review, ReviewEntry } from './format';

const now = (): string => new Date().toISOString();

// Blocs touchés : « à relire » (un « problème » reste un problème), fichiers cumulés.
export function markTouched(r: Review, keys: string[], why: string, files: string[], at = now()): Review {
  const nodes = { ...r.nodes };
  for (const k of keys) {
    const old = nodes[k];
    const keep = old && old.state !== 'ok' ? old.files ?? [] : [];
    const entry: ReviewEntry = { state: old?.state === 'bad' ? 'bad' : 'warn', at, why: old?.state === 'bad' ? old.why ?? why : why,
      files: [...new Set([...keep, ...files])] };
    nodes[k] = entry;
  }
  return { nodes };
}

export function markRead(r: Review, keys: string[], at = now()): Review {
  const nodes = { ...r.nodes };
  for (const k of keys) nodes[k] = { state: 'ok', at };
  return { nodes };
}

export function flag(r: Review, key: string, why: string, at = now()): Review {
  return { nodes: { ...r.nodes, [key]: { state: 'bad', at, why, files: r.nodes[key]?.files ?? [] } } };
}

// Fichier accepté par l'humain : il sort des notes ; un bloc qui n'a plus rien à vérifier redevient « relu ».
export function acceptFile(r: Review, rel: string, at = now()): Review {
  const nodes = { ...r.nodes };
  for (const [k, e] of Object.entries(nodes)) {
    if (e.state === 'ok' || !(e.files ?? []).includes(rel)) continue;
    const files = (e.files ?? []).filter(f => f !== rel);
    nodes[k] = files.length || e.state === 'bad' ? { ...e, files } : { state: 'ok', at };
  }
  return { nodes };
}
