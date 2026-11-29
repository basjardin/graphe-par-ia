// Consigne envoyée à l'agent pour un bloc : la demande de l'humain + le contexte du bloc + les règles de la carte.
import type { Project } from '../core/format';
import { fill } from '../carte/templates';

export function blockPrompt(extPath: string, p: Project, view: string, id: string, request: string): string | null {
  const n = p.views[view]?.nodes[id];
  if (!n) return null;
  const files = [n.path, ...(n.files ?? [])].filter((f): f is string => !!f);
  const sections = n.sections?.length ? ` (parties : ${n.sections.map(s => `[[${s}]]`).join(', ')})` : '';
  return fill(extPath, 'demande.md', {
    request, view, id, title: n.t, role: n.role,
    files: files.length ? `${files.join(', ')}${sections}` : 'aucun (bloc sans fichier)',
  });
}
