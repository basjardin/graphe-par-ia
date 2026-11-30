// Construit la carte d'un projet avec le vrai Claude Code, hors de VS Code : node scripts/carte.mjs <projet>
// DOCIA_AVEC_SQUELETTE=1 : active le squelette (désactivé par défaut, voir README).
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
const total = { costUsd: 0, inputTokens: 0, outputTokens: 0, cachedTokens: 0, turns: 0 };
const r = await buildMap(resolve('.'), { dir, bin, skeleton: !!process.env.DOCIA_AVEC_SQUELETTE,
  onStep: s => console.log(`${Math.round((Date.now() - start) / 1000)}s ${s}`),
  onUsage: u => { for (const k of Object.keys(total)) total[k] += u[k]; } });
console.log(`COÛT : ${total.turns} tours, cache ${total.cachedTokens}, sortie ${total.outputTokens}, ${total.costUsd.toFixed(2)} $, ${Math.round((Date.now() - start) / 1000)} s`);
console.log(r.message);
for (const l of r.left) console.log(`  ${l}`);
process.exit(r.ok ? 0 : 1);
