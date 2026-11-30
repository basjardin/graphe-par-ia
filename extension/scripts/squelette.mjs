// Fait le squelette d'un projet et mesure : node scripts/squelette.mjs <projet>
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const dir = resolve(process.argv[2] ?? '.');
const out = mkdtempSync(join(tmpdir(), 'docia-squelette-'));
await build({ entryPoints: { sk: 'src/project/skeleton.ts' }, bundle: true, platform: 'node', format: 'esm',
  outdir: out, outExtension: { '.js': '.mjs' }, logLevel: 'error' });
const { writeSkeleton } = await import(pathToFileURL(join(out, 'sk.mjs')).href);
const r = writeSkeleton(dir);
console.log(`${r.files} fichiers -> index de ${r.chars} caractères (~${Math.round(r.chars / 4)} tokens) + ${r.parts} fichiers de détails, en ${r.ms} ms`);
console.log(`écrit : ${join(dir, '.docia', 'squelette.md')}`);
