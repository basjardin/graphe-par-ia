// Lecture du dossier .docia/ d'un projet sur le disque (Node seulement, pas de VS Code).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { checkProject, type Checked } from '../core/validate';

export const dociaDir = (dir: string): string => join(dir, '.docia');

// Lit un fichier JSON ; renvoie l'erreur en français au lieu de planter.
function readJson(path: string, label: string, errors: string[]): unknown {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as unknown;
  } catch (e) {
    errors.push(`${label} : JSON illisible (${e instanceof Error ? e.message : String(e)})`);
    return undefined;
  }
}

// null : le projet n'a pas encore de carte.
export function readProject(dir: string): Checked | null {
  const base = dociaDir(dir);
  if (!existsSync(base)) return null;
  const errors: string[] = [];

  const cfgPath = join(base, 'docia.json');
  const config = existsSync(cfgPath) ? readJson(cfgPath, 'docia.json', errors) : {};

  // Une vue par fichier levels/<id>.json.
  const views: Record<string, unknown> = {};
  const broken: string[] = [];
  const levels = join(base, 'levels');
  if (existsSync(levels)) {
    for (const f of readdirSync(levels).filter(n => n.endsWith('.json')).sort()) {
      const v = readJson(join(levels, f), f, errors);
      if (v !== undefined) views[basename(f, '.json')] = v;
      else broken.push(basename(f, '.json'));
    }
  }

  const reviewPath = join(base, 'review.json');
  const review = existsSync(reviewPath) ? readJson(reviewPath, 'review.json', errors) : undefined;

  const optional = (name: string): unknown => (existsSync(join(base, name)) ? readJson(join(base, name), name, errors) : undefined);
  const checked = checkProject({ config, views, review, broken, tests: optional('tests.json'), results: optional('results.json') });
  checked.errors.unshift(...errors);
  return checked;
}
