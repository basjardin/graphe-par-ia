// « docia app » : l'app dans sa propre fenêtre (Chrome sans barre d'adresse), sans terminal ni onglet.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { findChrome } from '../browser.mjs';
import { python, ROOT, ensureFront } from './project.mjs';

export const HOME = process.env.DOCIA_HOME || join(homedir(), '.docia');
const STATE = join(HOME, 'app.json');

// [[firstFreePort]]
function firstFreePort(start) {
  return new Promise(res => {
    const s = createServer();
    s.once('error', () => res(firstFreePort(start + 1)));
    s.listen(start, '127.0.0.1', () => s.close(() => res(start)));
  });
}

// [[appWindow]]
// Fenêtre d'app sur url ; renvoie le processus (null si Chrome absent : onglet du navigateur par défaut).
export function appWindow(url) {
  const chrome = findChrome();
  if (!chrome) {
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    spawn(cmd, args, { stdio: 'ignore', detached: true }).unref();
    return null;
  }
  // Profil à part : la fenêtre est un vrai processus à elle, qui se ferme avec elle.
  return spawn(chrome, [`--app=${url}`, `--user-data-dir=${join(HOME, 'fenetre')}`, '--window-size=1440,900',
    '--no-first-run', '--no-default-browser-check'], { stdio: 'ignore' });
}

// [[running]]
// App déjà ouverte : son serveur répond encore.
async function running() {
  try {
    const { port } = JSON.parse(readFileSync(STATE, 'utf8'));
    if ((await fetch(`http://127.0.0.1:${port}/api/home`)).ok) return port;
  } catch { /* pas d'app ouverte */ }
  return null;
}

// [[runApp]]
export async function runApp(projectDir = null) {
  mkdirSync(HOME, { recursive: true });
  // Déjà lancée : on ouvre juste une fenêtre de plus sur le même serveur.
  const already = await running();
  if (already) {
    if (projectDir) await fetch(`http://127.0.0.1:${already}/api/open`, { method: 'POST', body: JSON.stringify({ dir: projectDir }) });
    appWindow(`http://localhost:${already}`);
    return;
  }

  // Serveur sans projet (accueil), ou sur le projet demandé.
  const port = await firstFreePort(5174);
  ensureFront();
  const args = [join(ROOT, 'app', 'server.py'), ...(projectDir ? [projectDir] : []), String(port)];
  const server = spawn(python(), args, { stdio: 'ignore', windowsHide: true });
  const stop = () => { try { server.kill(); } catch { /* déjà arrêté */ } };
  process.on('exit', stop);
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(0));
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`http://127.0.0.1:${port}/api/home`)).ok) break; } catch { /* démarre encore */ }
    await new Promise(r => setTimeout(r, 100));
  }
  writeFileSync(STATE, JSON.stringify({ port, pid: process.pid }));

  // La fenêtre fermée, le serveur s'arrête (sans Chrome : il tourne jusqu'à Ctrl+C).
  const win = appWindow(`http://localhost:${port}`);
  await new Promise(res => (win ? win.on('exit', res) : server.on('exit', res)));
  stop();
}
