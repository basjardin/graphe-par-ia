// Carte complète ? Chaque fichier suivi du projet doit être couvert par un bloc (le sien ou un dossier parent).
import { ownersOf } from './files';
import type { Project } from './format';

const MAX_LISTED = 40;

// Lignes « à compléter » (vide : tout est couvert).
export function coverage(p: Project, files: string[]): string[] {
  const missing = files.filter(f => ownersOf(p, f).length === 0);
  const out = missing.slice(0, MAX_LISTED).map(f => `à compléter : « ${f} » n'est sur aucun bloc (path, files, dossier parent) ni dans « ignore »`);
  if (missing.length > MAX_LISTED) out.push(`… et ${missing.length - MAX_LISTED} autre(s) fichier(s)`);
  // Blocs sans rôle utile.
  for (const [view, v] of Object.entries(p.views)) {
    for (const [id, n] of Object.entries(v.nodes)) if (!n.role.trim()) out.push(`à compléter : ${view}:${id} n'a pas de « role »`);
  }
  return out;
}
