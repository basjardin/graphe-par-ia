// « docia open » : lance le lecteur de code pour un projet et l'ouvre dans le navigateur.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { python, ROOT } from './project.mjs';

// Premier port libre à partir de start (5174, 5175...).
function firstFreePort(start) {
  return new Promise(res => {
    const s = createServer();
    s.once('error', () => res(firstFreePort(start + 1)));
    s.listen(start, '127.0.0.1', () => s.close(() => res(start)));
  });
}

function openBrowser(url) {
  const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).unref();
}

// Le serveur reste au premier plan : Ctrl+C l'arrête.
export async function openApp(projectDir, { port = 5174, browser = true } = {}) {
  const free = await firstFreePort(port);
  const url = `http://localhost:${free}`;
  const proc = spawn(python(), [join(ROOT, 'app', 'server.py'), projectDir, String(free)], { stdio: 'inherit' });
  // docia arrêté (Ctrl+C, fermeture) : le serveur s'arrête avec lui.
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { proc.kill(); process.exit(0); });
  process.on('exit', () => proc.kill());
  // Ouvre le navigateur dès que le serveur répond.
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(url + '/api/project')).ok) break; } catch { /* démarre encore */ }
    await new Promise(r => setTimeout(r, 100));
  }
  if (browser) openBrowser(url);
  console.log('Ctrl+C pour arrêter.');
  await new Promise(res => proc.on('exit', res));
}
