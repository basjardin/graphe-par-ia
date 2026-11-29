// Vérif complète d'un projet sur disque : erreurs de format + lignes « à compléter ».
import { coverage } from '../core/coverage';
import { listFiles } from './listFiles';
import { readProject } from './read';

export interface Report { missing: boolean; errors: string[]; advice: string[] }

export function checkAll(dir: string): Report {
  const c = readProject(dir);
  if (!c) return { missing: true, errors: ['Pas de dossier .docia dans ce projet'], advice: [] };
  const files = listFiles(dir, c.project.config.ignore ?? []);
  return { missing: false, errors: c.errors, advice: c.errors.length ? [] : coverage(c.project, files) };
}
