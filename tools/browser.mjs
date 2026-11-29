// Pilote Chrome sans fenêtre via le protocole DevTools (aucune dépendance npm).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CANDIDATES = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

export function findChrome() {
  return CANDIDATES.find(p => p && existsSync(p)) || null;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// [[openBrowser]]
// Lance Chrome, ouvre un onglet et renvoie un petit client CDP.
export async function openBrowser({ width = 1440, height = 900 } = {}) {
  const exe = findChrome();
  if (!exe) throw new Error('Chrome introuvable (variable CHROME pour donner le chemin)');
  const profile = mkdtempSync(join(tmpdir(), 'docia-chrome-'));
  const port = 9300 + Math.floor(Math.random() * 500);
  const proc = spawn(exe, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', `--window-size=${width},${height}`,
    'about:blank',
  ], { stdio: 'ignore' });

  // Attend que Chrome expose la liste des onglets.
  let target = null;
  for (let i = 0; i < 100 && !target; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      target = list.find(t => t.type === 'page');
    } catch { /* pas encore prêt */ }
    if (!target) await sleep(100);
  }
  if (!target) { proc.kill(); throw new Error('Chrome ne répond pas'); }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
    }
    // Collecte des erreurs JS de la page.
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      errors.push((d.exception && d.exception.description) || d.text);
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(msg.params.args.map(a => a.value ?? a.description).join(' '));
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      errors.push(msg.params.entry.text + (msg.params.entry.url ? ' ' + msg.params.entry.url : ''));
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  return {
    errors,
    send,
    // Charge une URL et attend la fin du chargement.
    async goto(url) {
      await send('Page.navigate', { url });
      for (let i = 0; i < 100; i++) {
        const r = await this.eval('document.readyState');
        if (r === 'complete') break;
        await sleep(50);
      }
    },
    // Évalue une expression JS dans la page (promesses attendues).
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async screenshot() {
      const r = await send('Page.captureScreenshot', { format: 'png' });
      return Buffer.from(r.data, 'base64');
    },
    async close() {
      try { ws.close(); } catch { /* déjà fermé */ }
      proc.kill();
      await sleep(300);
      try { rmSync(profile, { recursive: true, force: true }); } catch { /* fichier encore verrouillé */ }
    },
  };
}

// [[waitFor]]
// Attend qu'une condition JS devienne vraie dans la page.
export async function waitFor(page, expr, timeout = 5000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await page.eval(`!!(${expr})`)) return true;
    await sleep(50);
  }
  throw new Error('délai dépassé : ' + expr);
}

// [[openLevel]]
// Va jusqu'à une vue en double-cliquant les blocs du chemin (marche sans accès au code interne).
// Un bloc dessiné = élément [data-node] ; la mise en page ELK prend un instant.
export async function openLevel(page, chain) {
  for (const nodeId of chain) {
    await page.eval(`(() => {
      const g = document.querySelector('[data-node="${nodeId}"]');
      if (!g) throw new Error('bloc introuvable : ${nodeId}');
      g.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    })()`);
    await sleep(400);
  }
}
