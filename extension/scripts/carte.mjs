// Construit la carte d'un projet avec le vrai Claude Code, hors de VS Code : node scripts/carte.mjs <projet>
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const dir = resolve(process.argv[2] ?? '.');
const out = mkdtempSync(join(tmpdir(), 'docia-carte-'));
await build({ entryPoints: { build: 'src/carte/build.ts', bin: 'src/carte/claudeBin.ts' }, bundle: true, platform: 'node',
  format: 'esm', outdir: out, outExtension: { '.js': '.mjs' }, logLevel: 'error' });
const { buildMap } = await import(pathToFileURL(join(out, 'build.mjs')).href);
const { findClaude } = await import(pathToFileURL(join(out, 'bin.mjs')).href);

const bin = findClaude();
if (!bin) { console.error('Claude Code introuvable'); process.exit(1); }
const start = Date.now();
const r = await buildMap(resolve('.'), { dir, bin, onStep: s => console.log(`${Math.round((Date.now() - start) / 1000)}s ${s}`) });
console.log(r.message);
for (const l of r.left) console.log(`  ${l}`);
process.exit(r.ok ? 0 : 1);
