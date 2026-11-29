// Vérif complète : types, lint, tests, compilation, schéma dans Chrome, scénario dans VS Code, taille des fichiers.
import { spawnSync } from 'node:child_process';
import { codeFiles, MAX_LINES, tooLong } from './lines.mjs';

const steps = [
  ['Types', 'npm run typecheck'],
  ['Lint', 'npm run lint'],
  ['Tests', 'npm test'],
  ['Compilation', 'npm run build'],
  ['Schéma (Chrome)', 'node scripts/shot.mjs'],
  ['VS Code', 'node scripts/integration/run.mjs'],
];

let failed = false;
for (const [name, cmd] of steps) {
  const ok = spawnSync(cmd, { shell: true, stdio: 'inherit' }).status === 0;
  console.log(`${ok ? 'OK ' : 'ÉCHEC'} ${name}`);
  failed ||= !ok;
}

const long = tooLong(['src', 'webview', 'scripts'].flatMap(codeFiles));
for (const f of long) console.log(`ÉCHEC ${f.path} : ${f.lines} lignes (max ${MAX_LINES})`);
if (!long.length) console.log('OK  Taille des fichiers');

console.log(failed || long.length ? '\nVérif : ÉCHEC' : '\nVérif : tout est vert');
process.exit(failed || long.length ? 1 : 0);
