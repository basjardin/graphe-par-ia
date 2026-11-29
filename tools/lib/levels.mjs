// Chemin de blocs à double-cliquer pour atteindre chaque vue depuis la racine.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// [[levelChains]]
export function levelChains(projectDir) {
  // Lit les vues directement sur le disque (les JSON cassés sont ignorés ici).
  const dir = join(projectDir, '.docia', 'levels');
  const levels = {};
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    try { levels[f.slice(0, -5)] = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { /* signalé par validate */ }
  }
  let root = 'root';
  try { root = JSON.parse(readFileSync(join(projectDir, '.docia', 'docia.json'), 'utf8')).root || 'root'; } catch { /* défaut */ }
  // Parcours en largeur depuis la racine.
  const chains = { [root]: [] };
  const todo = levels[root] ? [root] : [];
  while (todo.length) {
    const lid = todo.shift();
    for (const [id, n] of Object.entries(levels[lid].nodes || {})) {
      if (n && n.child && levels[n.child] && !(n.child in chains)) {
        chains[n.child] = [...chains[lid], id];
        todo.push(n.child);
      }
    }
  }
  return chains;
}
