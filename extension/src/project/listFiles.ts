// Liste les fichiers du projet (chemins relatifs avec /), sans les dossiers techniques ni ceux de « ignore ».
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const SKIP = new Set(['.git', '.docia', '.claude', 'node_modules', '__pycache__', 'build', 'dist', 'out', 'target',
  '.gradle', '.idea', '.vscode', '.venv', 'venv', 'coverage']);
const MAX_FILES = 5000;

export function listFiles(dir: string, ignore: string[] = []): string[] {
  const skip = (rel: string): boolean => ignore.some(p => rel === p.replace(/\/$/, '') || rel.startsWith(p.endsWith('/') ? p : `${p}/`));
  const out: string[] = [];
  const walk = (abs: string, rel: string): void => {
    for (const e of readdirSync(abs, { withFileTypes: true })) {
      if (out.length >= MAX_FILES) return;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (SKIP.has(e.name) || skip(r)) continue;
      if (e.isDirectory()) walk(join(abs, e.name), r);
      else if (e.isFile()) out.push(r);
    }
  };
  walk(dir, '');
  return out.sort();
}
