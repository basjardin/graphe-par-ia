// Vérification complète avant de rendre un travail : node tools/check.mjs
// 1. taille des fichiers  2. tests unitaires  3. format .docia  4. rendu dans Chrome  5. relecture + direct
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, EXAMPLE } from './lib/project.mjs';
import { checkProject } from './lib/checks.mjs';
import { findChrome } from './browser.mjs';
import { renderCheck } from './render.mjs';
import { liveCheck } from './lib/e2e.mjs';
import { homeCheck } from './lib/e2e-home.mjs';

const MAX_LINES = 250;
const CODE_DIRS = ['app', 'core', 'tools', 'tests', 'web/src'];
const failures = [];
// [[step]]
const step = (name, problems) => {
  console.log(`${problems.length ? '✗' : '✓'} ${name}`);
  for (const p of problems) console.log('    ' + p);
  failures.push(...problems);
};

// [[walk]]
// 1. Aucun fichier de code ne dépasse MAX_LINES lignes (garde les fichiers faciles à partager entre agents).
function walk(dir) {
  return readdirSync(dir).flatMap(name => {
    const full = join(dir, name);
    if (name === '__pycache__' || name === 'node_modules') return [];
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}
const tooLong = CODE_DIRS.flatMap(d => walk(join(ROOT, d)))
  .filter(f => /\.(js|jsx|mjs|py|css|html)$/.test(f) && !f.includes('components/ui'))
  .map(f => [relative(ROOT, f).replace(/\\/g, '/'), readFileSync(f, 'utf8').split('\n').length])
  .filter(([, n]) => n > MAX_LINES)
  .map(([f, n]) => `${f} : ${n} lignes (max ${MAX_LINES}, à découper)`);
step(`Fichiers de ${MAX_LINES} lignes max`, tooLong);

// 2. Tests unitaires (node --test).
const testFiles = readdirSync(join(ROOT, 'tests')).filter(f => f.endsWith('.test.mjs')).map(f => join('tests', f));
const t = spawnSync(process.execPath, ['--test', ...testFiles], { cwd: ROOT, encoding: 'utf8' });
const summary = (t.stdout.match(/ℹ (pass|fail) \d+/g) || []).join(', ');
step(`Tests unitaires (${summary})`, t.status === 0 ? [] : [t.stdout.split('\n').filter(l => /✖|Error|expected|actual/.test(l)).slice(0, 30).join('\n    ')]);

// 3. Format .docia du projet exemple.
const { errors, warnings } = checkProject(EXAMPLE);
step('Format .docia (wildgenes)', errors);
for (const w of warnings) console.log('    attention : ' + w);

// 3 bis. La carte de ce projet-ci (doc ia) reste correcte et complète : elle montre à l'humain ce que l'IA change.
const self = checkProject(ROOT);
step('Carte .docia de doc ia complète', [...self.errors, ...self.advice]);

// 3 ter. Le front React compile (web/dist = ce que le serveur envoie et ce que Chrome teste ci-dessous).
const build = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], { cwd: join(ROOT, 'web'), encoding: 'utf8', shell: process.platform === 'win32' });
step('Compilation du front React (web/)', build.status === 0 ? [] : [(build.stdout + build.stderr).split(/\r?\n/).filter(l => /rror/.test(l)).slice(0, 10)]);

// 4. Rendu de chaque vue dans Chrome.
// 5. Bout-en-bout sur une copie : « Marquer relu » enregistré, rechargement en direct.
if (findChrome()) {
  step('Rendu dans Chrome', await renderCheck(EXAMPLE));
  step('Relecture enregistrée + rechargement en direct', await liveCheck());
  step('Accueil : ouvrir un projet, revenir', await homeCheck());
} else console.log('- Tests dans Chrome : sautés (Chrome introuvable)');

console.log(failures.length ? `\nÉCHEC : ${failures.length} problème(s).` : '\nTout est vert.');
process.exit(failures.length ? 1 : 0);
