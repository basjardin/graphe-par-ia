// Lance server.py sur un port libre le temps d'un test.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { python, ROOT, ensureFront } from './project.mjs';

// [[freePort]]
// Demande un port libre au système.
function freePort() {
  return new Promise((res, rej) => {
    const s = createServer();
    s.unref();
    s.on('error', rej);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); });
  });
}

// [[startServer]]
// Renvoie { url, stop() } une fois que /api/project répond.
// projectDir null : serveur sans projet (accueil). env : variables en plus (ex. DOCIA_HOME de test).
export async function startServer(projectDir, args = [], env = {}) {
  ensureFront();
  const port = await freePort();
  const proc = spawn(python(), [join(ROOT, 'app', 'server.py'), ...(projectDir ? [projectDir] : []), String(port), ...args],
    { stdio: 'ignore', env: { ...process.env, DOCIA_HOME: mkdtempSync(join(tmpdir(), 'docia-home-')), ...env } });
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(url + '/api/home')).ok) return { url, port, stop: () => proc.kill() }; } catch { /* démarre encore */ }
    await new Promise(r => setTimeout(r, 100));
  }
  proc.kill();
  throw new Error('server.py ne démarre pas');
}
