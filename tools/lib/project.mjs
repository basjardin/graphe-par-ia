// Charge un projet .docia en appelant server.py --dump (même lecture que l'app).
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
// Projet exemple utilisé par les tests (copie figée du mod wildgenes).
export const EXAMPLE = join(ROOT, 'exemples', 'wildgenes');
const SERVER = join(ROOT, 'app', 'server.py');

// Premier Python qui répond : variable PYTHON, sinon python, sinon python3.
let pythonExe = null;
// [[python]]
export function python() {
  if (pythonExe) return pythonExe;
  for (const exe of [process.env.PYTHON, 'python', 'python3'].filter(Boolean)) {
    const r = spawnSync(exe, ['--version'], { encoding: 'utf8' });
    if (r.status === 0) return (pythonExe = exe);
  }
  throw new Error('Python introuvable (variable PYTHON pour donner le chemin)');
}

// [[loadProject]]
// Renvoie { config, dir, levels, errors, files } comme /api/project.
export function loadProject(projectDir) {
  const r = spawnSync(python(), [SERVER, projectDir, '--dump'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error((r.stdout || r.stderr || 'server.py --dump a échoué').trim());
  return JSON.parse(r.stdout);
}

// [[ensureFront]]
// Construit le front React (web/dist) s'il manque ; le serveur Python envoie cette version compilée.
export function ensureFront() {
  const web = join(ROOT, 'web');
  if (existsSync(join(web, 'dist', 'index.html'))) return;
  console.log('Première utilisation : construction de la page (quelques secondes)…');
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const run = args => {
    const r = spawnSync(npm, args, { cwd: web, stdio: 'inherit', shell: process.platform === 'win32' });
    if (r.status !== 0) throw new Error(`npm ${args.join(' ')} a échoué dans web/`);
  };
  if (!existsSync(join(web, 'node_modules'))) run(['install']);
  run(['run', 'build']);
}
