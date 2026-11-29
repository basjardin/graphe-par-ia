// Règle « aucun fichier de code de plus de 250 lignes ».
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

export const MAX_LINES = 250;
const CODE = new Set(['.ts', '.tsx', '.mjs', '.js', '.jsx', '.css']);

// Liste les fichiers de code d'un dossier, récursivement.
export function codeFiles(dir) {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return codeFiles(path);
    return CODE.has(extname(name)) ? [path] : [];
  });
}

export const countLines = text => text.split('\n').length - (text.endsWith('\n') ? 1 : 0);

// Renvoie les fichiers trop longs : [{ path, lines }].
export function tooLong(paths, read = p => readFileSync(p, 'utf8')) {
  return paths.map(path => ({ path, lines: countLines(read(path)) })).filter(f => f.lines > MAX_LINES);
}
