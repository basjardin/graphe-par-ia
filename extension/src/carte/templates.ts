// Modèles de templates/ remplis avec les chemins de cette installation (format, outil de vérification).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const slash = (p: string): string => p.replaceAll('\\', '/');

export function fill(extPath: string, name: string, vars: Record<string, string> = {}): string {
  const all: Record<string, string> = {
    format: slash(join(extPath, 'templates', 'format.md')),
    check: `node "${slash(join(extPath, 'dist', 'check.js'))}"`,
    ...vars,
  };
  return readFileSync(join(extPath, 'templates', name), 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k: string) => all[k] ?? m);
}
