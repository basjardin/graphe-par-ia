// Capture chaque vue d'un projet .docia : node tools/shots.mjs <url> <dossier projet> <dossier sortie>
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openBrowser, openLevel, waitFor } from './browser.mjs';

const [url = 'http://localhost:5174', project = 'wildgenes', out = 'shots'] = process.argv.slice(2);

// Lit les vues et retrouve, pour chacune, le chemin de blocs depuis la racine.
export function levelChains(projectDir) {
  const dir = join(projectDir, '.docia', 'levels');
  const levels = {};
  for (const f of readdirSync(dir)) if (f.endsWith('.json')) levels[f.slice(0, -5)] = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  const cfg = JSON.parse(readFileSync(join(projectDir, '.docia', 'docia.json'), 'utf8'));
  const root = cfg.root || 'root';
  const chains = { [root]: [] };
  const todo = [root];
  while (todo.length) {
    const lid = todo.shift();
    for (const [id, n] of Object.entries(levels[lid].nodes || {})) {
      if (n.child && levels[n.child] && !(n.child in chains)) {
        chains[n.child] = [...chains[lid], id];
        todo.push(n.child);
      }
    }
  }
  return chains;
}

const page = await openBrowser();
try {
  mkdirSync(out, { recursive: true });
  for (const [lid, chain] of Object.entries(levelChains(project))) {
    await page.goto(url);
    await waitFor(page, "document.querySelector('#nodes .node')");
    await openLevel(page, chain);
    writeFileSync(join(out, lid + '.png'), await page.screenshot());
    console.log('ok', lid);
  }
  if (page.errors.length) console.log('Erreurs JS :\n' + page.errors.join('\n'));
} finally {
  await page.close();
}
