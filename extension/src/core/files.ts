// Rattache un fichier du projet à ses blocs : chemin exact, sinon dossier parent le plus proche.
import type { Project } from './format';
import { trailTo } from './model';

export interface Owner { view: string; id: string }

const clean = (p: string): string => p.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/$/, '');

// Score d'un chemin de bloc pour un fichier : exact > dossier le plus long > rien (-1).
function score(blockPath: string, file: string): number {
  const b = clean(blockPath);
  if (b === file) return 1e6;
  return file.startsWith(b + '/') ? b.length : -1;
}

// Blocs qui couvrent ce fichier ; à égalité, la vue la plus profonde gagne.
export function ownersOf(p: Project, file: string): Owner[] {
  const f = clean(file);
  let best = -1;
  let owners: Owner[] = [];
  for (const [view, v] of Object.entries(p.views)) {
    const depth = trailTo(p, view).length;
    for (const [id, n] of Object.entries(v.nodes)) {
      if (n.state === 'ext' || n.sections) continue;
      const s = Math.max(-1, ...[n.path, ...(n.files ?? [])].filter((x): x is string => !!x).map(x => score(x, f)));
      if (s < 0) continue;
      const total = s * 100 + depth;
      if (total > best) { best = total; owners = [{ view, id }]; }
      else if (total === best) owners.push({ view, id });
    }
  }
  return owners;
}

// Blocs « partie de fichier » (sections) qui pointent sur ce fichier.
export function sectionsOf(p: Project, file: string): Owner[] {
  const f = clean(file);
  const out: Owner[] = [];
  for (const [view, v] of Object.entries(p.views)) {
    for (const [id, n] of Object.entries(v.nodes)) if (n.sections && n.path && clean(n.path) === f) out.push({ view, id });
  }
  return out;
}

// Ligne (base 0) du repère « [[id]] » dans un texte de code, ou -1.
export function sectionLine(text: string, id: string): number {
  const mark = `[[${id}]]`;
  return text.split('\n').findIndex(l => l.includes(mark));
}
