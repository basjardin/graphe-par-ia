// Fait écrire des tests par le vrai Claude Code sur un projet qui a déjà sa carte, hors de VS Code : node scripts/tests.mjs <projet>
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const dir = resolve(process.argv[2] ?? '.');
const out = mkdtempSync(join(tmpdir(), 'docia-tests-'));
await build({ entryPoints: { create: 'src/tests/create.ts', run: 'src/project/runTests.ts', bin: 'src/carte/claudeBin.ts' }, bundle: true,
  platform: 'node', format: 'esm', outdir: out, outExtension: { '.js': '.mjs' }, logLevel: 'error' });
const load = async name => import(pathToFileURL(join(out, `${name}.mjs`)).href);
const { createTests } = await load('create');
const { runTests } = await load('run');
const { findClaude } = await load('bin');

const bin = findClaude();
if (!bin) { console.error('Claude Code introuvable'); process.exit(1); }
const start = Date.now();
const total = { costUsd: 0, turns: 0 };
const r = await createTests(resolve('.'), { dir, bin,
  onStep: s => console.log(`${Math.round((Date.now() - start) / 1000)}s ${s}`),
  onUsage: u => { total.costUsd += u.costUsd; total.turns += u.turns; },
  run: async defs => { console.log(`  lance ${defs.length} test(s) :`); for (const d of defs) console.log(`    ${d.id} -> ${d.run}`); return runTests(dir, defs); } });
console.log(`COÛT : ${total.turns} tours, ${total.costUsd.toFixed(2)} $, ${Math.round((Date.now() - start) / 1000)} s`);
console.log(r.message);
for (const l of r.left) console.log(`  ${l}`);
process.exit(r.ok ? 0 : 1);
