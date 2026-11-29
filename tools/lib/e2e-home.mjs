// Test bout-en-bout de l'accueil : sans projet -> accueil, ouvrir un projet, revenir, projet dans les récents.
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openBrowser, waitFor } from '../browser.mjs';
import { startServer } from './serve.mjs';
import { EXAMPLE } from './project.mjs';

// [[homeCheck]]
export async function homeCheck() {
  const problems = [];
  const dir = mkdtempSync(join(tmpdir(), 'docia-accueil-'));
  cpSync(join(EXAMPLE, '.docia'), join(dir, '.docia'), { recursive: true });
  const server = await startServer(null);
  const page = await openBrowser();
  const step = async (name, fn) => { try { await fn(); } catch (err) { problems.push(`${name} : ${err.message}`); } };
  try {
    await page.goto(server.url);
    await step('Accueil sans projet', () => waitFor(page, "!document.getElementById('home').hidden && document.querySelector('.hempty')"));
    // Ouvrir un projet comme le ferait le bouton « Ouvrir » (la fenêtre de choix de dossier n'est pas testable).
    await step('Ouvrir un projet', async () => {
      await page.eval(`fetch('/api/open', { method: 'POST', body: JSON.stringify({ dir: ${JSON.stringify(dir)} }) }).then(r => r.ok || Promise.reject(new Error('open ' + r.status)))`);
      await page.goto(server.url);
      await waitFor(page, "document.querySelector('#nodes .node') && document.getElementById('home').hidden");
    });
    await step('Retour à l\'accueil', async () => {
      await page.eval("document.querySelector('#crumbs [data-home]').click()");
      await waitFor(page, "document.querySelector('.pcard strong')?.textContent === 'Wildgenes'", 5000);
    });
    for (const e of page.errors) if (!/api\/(project|events)/.test(e)) problems.push('erreur JS : ' + e);
  } finally {
    await page.close();
    server.stop();
    await new Promise(r => setTimeout(r, 200));
    rmSync(dir, { recursive: true, force: true });
  }
  return problems;
}
