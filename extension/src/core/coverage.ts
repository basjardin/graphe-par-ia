// Carte complète et lisible ? Chaque fichier suivi est couvert par un bloc (le sien ou un dossier parent),
// chaque vue reste petite, aucun bloc n'est relié à tout le monde.
import { ownersOf } from './files';
import type { Project, View } from './format';

const MAX_LISTED = 40;
export const MAX_BLOCKS = 15;
export const MAX_LINKS = 6;

// Vue trop chargée : trop de blocs, ou un bloc relié à trop d'autres.
function readability(id: string, v: View): string[] {
  const out: string[] = [];
  const count = Object.keys(v.nodes).length;
  if (count > MAX_BLOCKS) {
    out.push(`à simplifier : vue « ${id} » : ${count} blocs (${MAX_BLOCKS} max). Regroupe des blocs proches dans un bloc avec « child » vers une sous-vue.`);
  }
  const degree = new Map<string, number>();
  for (const l of v.links ?? []) for (const n of [l.from, l.to]) degree.set(n, (degree.get(n) ?? 0) + 1);
  for (const [n, d] of degree) {
    if (d > MAX_LINKS) {
      out.push(`à simplifier : ${id}:${n} a ${d} flèches (${MAX_LINKS} max). Garde les plus importantes, ou regroupe ses voisins dans un bloc avec sous-vue.`);
    }
  }
  return out;
}

// Lignes « à compléter » / « à simplifier » (vide : tout va bien).
export function coverage(p: Project, files: string[]): string[] {
  const missing = files.filter(f => ownersOf(p, f).length === 0);
  const out = missing.slice(0, MAX_LISTED).map(f => `à compléter : « ${f} » n'est sur aucun bloc (path, files, dossier parent) ni dans « ignore »`);
  if (missing.length > MAX_LISTED) out.push(`… et ${missing.length - MAX_LISTED} autre(s) fichier(s)`);
  for (const [view, v] of Object.entries(p.views)) {
    for (const [id, n] of Object.entries(v.nodes)) if (!n.role.trim()) out.push(`à compléter : ${view}:${id} n'a pas de « role »`);
    out.push(...readability(view, v));
  }
  return out;
}
