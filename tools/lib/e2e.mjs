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
    await waitFor(page, "document.querySelector('[data-node]')");

    // 1. « Marquer relu » sur un groupe : enregistré dans review.json pour lui et ses blocs.
    await step('Marquer relu', async () => {
      await click('[data-node="tree"]');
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
      await waitFor(page, "document.querySelector('[data-node=\"main\"]').dataset.state === 'warn'", 5000);
    });

    // 4. docia.json illisible un instant (l'outil l'écrit) : la surveillance survit, le direct marche encore.
    await step('Direct : survit à un docia.json cassé', async () => {
      const p = join(dir, '.docia', 'docia.json');
      const saved = readFileSync(p, 'utf8');
      writeFileSync(p, '{ "name": ');   // JSON tronqué, comme pendant une écriture
      await sleep(900);                 // deux tours de surveillance (POLL = 0,4 s)
      writeFileSync(p, saved);
      setStates(dir, { 'root:main': 'bad' }, 'test');
      await waitFor(page, "document.querySelector('[data-node=\"main\"]').dataset.state === 'bad'", 5000);
    });

    // 5. Code ouvert puis modifié sur le disque : le lecteur montre la nouvelle ligne.
    await step('Direct : code', async () => {
      await click('[data-node="main"]');
      await click('#panel [data-act="code"]');
      await waitFor(page, "document.querySelector('#code .ln')");
      const before = await page.eval("document.querySelectorAll('#code .ln').length");
      appendFileSync(join(dir, 'src/main/java/fr/commandbrine/wildgenes/wildgenes/Wildgenes.java'), '// ajout\n');
      await waitFor(page, `document.querySelectorAll('#code .ln').length === ${before + 1}`, 5000);
    });

    // 6. Vue d'un fichier : bouton « Code » = le code en grand ; « Organigramme » = retour au schéma.
    await step('Bouton Organigramme / Code', async () => {
      await page.eval("document.querySelector('[data-node=\"mix\"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))");
      await waitFor(page, "document.getElementById('mode')");
      await click('#mode [data-mode="code"]');
      await waitFor(page, "document.querySelector('#code .ln')");
      await click('#mode [data-mode="chart"]');
      await waitFor(page, "!document.getElementById('code')");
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
