// Test bout-en-bout dans Chrome, sur une copie de wildgenes : relecture enregistrée + rechargement en direct.
import { cpSync, mkdtempSync, rmSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { openBrowser, waitFor } from '../browser.mjs';
import { startServer } from './serve.mjs';
import { setStates, loadReview } from './review.mjs';
import { EXAMPLE } from './project.mjs';

const SKIP = [`${sep}build`, `${sep}.gradle`, `${sep}run`].map(s => EXAMPLE + s);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// [[liveCheck]]
export async function liveCheck() {
  const problems = [];
  const dir = mkdtempSync(join(tmpdir(), 'docia-e2e-'));
  cpSync(EXAMPLE, dir, { recursive: true, filter: src => !SKIP.some(s => src === s || src.startsWith(s + sep)) });
  const server = await startServer(dir);
  const page = await openBrowser();
  const click = sel => page.eval(`document.querySelector(${JSON.stringify(sel)}).dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
  const step = async (name, fn) => { try { await fn(); } catch (err) { problems.push(`${name} : ${err.message}`); } };
  try {
    await page.goto(server.url);
    await waitFor(page, "document.querySelector('#nodes .node')");

    // 1. « Marquer relu » sur un groupe : enregistré dans review.json pour lui et ses blocs.
    await step('Marquer relu', async () => {
      await click('#nodes .node[data-id="tree"]');
      await click('#panel [data-act="read"]');
      for (let i = 0; i < 40 && !loadReview(dir).nodes['tree:leaves']; i++) await sleep(50);
      const r = loadReview(dir).nodes;
      if (!r['root:tree'] || !r['tree:leaves'] || r['tree:leaves'].state !== 'ok') throw new Error('review.json non écrit');
    });

    // 2. Carte modifiée sur le disque : le titre change sans recharger la page.
    await step('Direct : carte', async () => {
      const p = join(dir, '.docia', 'levels', 'root.json');
      const lvl = JSON.parse(readFileSync(p, 'utf8'));
      lvl.title = 'Titre changé';
      writeFileSync(p, JSON.stringify(lvl, null, 2));
      await waitFor(page, "document.querySelector('#crumbs .here')?.textContent === 'Titre changé'", 5000);
    });

    // 3. Bloc marqué « à relire » par l'outil (comme le hook) : il passe en orange.
    await step('Direct : à relire', async () => {
      setStates(dir, { 'root:main': 'warn' }, 'test');
      await waitFor(page, "document.querySelector('#nodes .node[data-id=\"main\"]').classList.contains('warn')", 5000);
    });

    // 4. Code ouvert puis modifié sur le disque : le lecteur montre la nouvelle ligne.
    await step('Direct : code', async () => {
      await click('#nodes .node[data-id="main"]');
      await click('#panel [data-act="code"]');
      await waitFor(page, "document.querySelector('#code .ln')");
      const before = await page.eval("document.querySelectorAll('#code .ln').length");
      appendFileSync(join(dir, 'src/main/java/fr/commandbrine/wildgenes/wildgenes/Wildgenes.java'), '// ajout\n');
      await waitFor(page, `document.querySelectorAll('#code .ln').length === ${before + 1}`, 5000);
    });

    // 5. Vue d'un fichier : bouton « Code » = le code en grand ; « Organigramme » = retour au schéma.
    await step('Bouton Organigramme / Code', async () => {
      await page.eval("document.querySelector('#code [data-act=\"cclose\"]')?.click()");
      await page.eval("document.querySelector('#nodes .node[data-id=\"mix\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
      await page.eval("document.querySelector('#nodes .node[data-id=\"mix\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
      await waitFor(page, "!document.getElementById('mode').hidden");
      await click('#mode [data-mode="code"]');
      await waitFor(page, "document.querySelector('#code.full .ln') && !document.getElementById('code').hidden");
      await click('#mode [data-mode="chart"]');
      await waitFor(page, "document.getElementById('code').hidden");
    });

    for (const e of page.errors) problems.push('erreur JS : ' + e);
  } finally {
    await page.close();
    server.stop();
    await sleep(200);
    rmSync(dir, { recursive: true, force: true });
  }
  return problems;
}
