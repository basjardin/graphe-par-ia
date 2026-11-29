// Capture chaque vue d'un projet .docia en PNG.
// Usage : node tools/shots.mjs [dossier projet] [dossier sortie]   (défaut : exemples/wildgenes, shots)   (lance son propre serveur)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openBrowser, openLevel, waitFor } from './browser.mjs';
import { startServer } from './lib/serve.mjs';
import { levelChains } from './lib/levels.mjs';
import { EXAMPLE } from './lib/project.mjs';

// [[contenu]]
const [project = EXAMPLE, out = 'shots'] = process.argv.slice(2);

const server = await startServer(project);
const page = await openBrowser();
try {
  mkdirSync(out, { recursive: true });
  for (const [lid, chain] of Object.entries(levelChains(project))) {
    await page.goto(server.url);
    await waitFor(page, "document.querySelector('[data-node]')");
    await openLevel(page, chain);
    await new Promise(r => setTimeout(r, 600)); // recadrage du schéma
    writeFileSync(join(out, lid + '.png'), await page.screenshot());
    console.log('capture', join(out, lid + '.png'));
  }
  if (page.errors.length) console.log('Erreurs JS :\n' + page.errors.join('\n'));
} finally {
  await page.close();
  server.stop();
}
