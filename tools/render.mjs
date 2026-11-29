// Test de rendu : ouvre chaque vue dans Chrome sans fenêtre et échoue à la moindre erreur JS.
// Usage : node tools/render.mjs [dossier du projet]   (sortie 0 = OK, 1 = erreur, 2 = Chrome absent)
import { join } from 'node:path';
import { findChrome, openBrowser, openLevel, waitFor } from './browser.mjs';
import { startServer } from './lib/serve.mjs';
import { ROOT } from './lib/project.mjs';
import { levelChains } from './lib/levels.mjs';

export async function renderCheck(projectDir) {
  const problems = [];
  const server = await startServer(projectDir);
  const page = await openBrowser();
  try {
    for (const [lid, chain] of Object.entries(levelChains(projectDir))) {
      const before = page.errors.length;
      await page.goto(server.url);
      await waitFor(page, "document.querySelector('#nodes .node')");
      await openLevel(page, chain);
      // La vue affichée doit être la bonne, sans bandeau d'erreur.
      const shown = await page.eval("document.querySelector('#crumbs .here')?.textContent");
      const banner = await page.eval("document.getElementById('errors').hidden ? '' : document.getElementById('errors').textContent");
      if (banner) problems.push(`${lid} : bandeau d'erreur « ${banner} »`);
      const nodes = await page.eval("[...document.querySelectorAll('#nodes .node')].map(g => g.dataset.id)");
      if (!nodes.length) problems.push(`${lid} : aucun bloc dessiné (titre affiché : ${shown})`);
      // Clic sur chaque bloc : le panneau doit s'ouvrir sans erreur.
      for (const id of nodes) {
        await page.eval(`document.querySelector('#nodes .node[data-id="${id}"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
        await page.eval("document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))");
      }
      for (const e of page.errors.slice(before)) problems.push(`${lid} : erreur JS : ${e}`);
      await new Promise(r => setTimeout(r, 450)); // évite qu'un clic compte comme double-clic à la vue suivante
    }
  } finally {
    await page.close();
    server.stop();
  }
  return problems;
}

// Lancé directement (pas importé) : affiche le résultat.
if (process.argv[1] && process.argv[1].endsWith('render.mjs')) {
  if (!findChrome()) { console.log('Chrome introuvable : test de rendu sauté.'); process.exit(2); }
  const problems = await renderCheck(process.argv[2] || join(ROOT, 'wildgenes'));
  for (const p of problems) console.log('ERREUR : ' + p);
  console.log(problems.length ? `${problems.length} problème(s) de rendu.` : 'Rendu OK : toutes les vues s\'affichent sans erreur.');
  process.exit(problems.length ? 1 : 0);
}
