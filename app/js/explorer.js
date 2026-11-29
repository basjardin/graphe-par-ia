// Explorateur de fichiers (comme VS Code) : arbre des dossiers et bloc de la carte de chaque fichier. Module pur.
import { state } from './state.js';

// [[buildTree]]
// Arbre { name, path, dirs: Map, files: [] } à partir de la liste plate des fichiers ({ p, n }).
export function buildTree(files) {
  const root = { name: '', path: '', dirs: new Map(), files: [] };
  for (const f of files) {
    const parts = f.p.split('/');
    let node = root;
    // Dossiers du chemin, créés au besoin.
    for (let i = 0; i < parts.length - 1; i++) {
      const path = parts.slice(0, i + 1).join('/');
      if (!node.dirs.has(parts[i])) node.dirs.set(parts[i], { name: parts[i], path, dirs: new Map(), files: [] });
      node = node.dirs.get(parts[i]);
    }
    node.files.push({ name: parts[parts.length - 1], path: f.p, n: f.n });
  }
  return root;
}

// [[sortedChildren]]
// Dossiers puis fichiers, par ordre alphabétique (sans tenir compte des majuscules).
export function sortedChildren(dir) {
  const by = (a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
  return { dirs: [...dir.dirs.values()].sort(by), files: [...dir.files].sort(by) };
}

// [[blockOf]]
// Bloc qui porte un fichier (« vue:bloc »), via le rattachement de files.js ; null s'il n'est pas sur la carte.
export function blockOf(path) {
  const f = state.FILES.find(x => x.p === path) || state.FILES.find(x => x.count && path.startsWith(x.p + '/'));
  return f ? f.at : null;
}

// [[dirStats]]
// Nombre de fichiers et de lignes sous un dossier (pour l'afficher à côté de son nom).
export function dirStats(dir) {
  let count = dir.files.length, lines = dir.files.reduce((a, f) => a + (f.n || 0), 0);
  for (const d of dir.dirs.values()) { const s = dirStats(d); count += s.count; lines += s.lines; }
  return { count, lines };
}

// [[ancestors]]
// Dossiers parents d'un chemin : « a/b/c.js » -> ['a', 'a/b'].
export function ancestors(path) {
  const parts = path.split('/');
  return parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join('/'));
}
