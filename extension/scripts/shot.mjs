// Aperçu du panneau Schéma dans Chrome sans fenêtre, sur un projet (wildgenes par défaut) :
// capture de chaque vue + contrôles (blocs qui se chevauchent, textes de flèches sur un bloc, erreurs JS, double-clic).
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { openBrowser, waitFor } from './browser.mjs';
import { previewHtml } from './preview.mjs';

const project = resolve(process.argv[2] ?? '../exemples/wildgenes');
const out = resolve('shots');
mkdirSync(out, { recursive: true });

// Lecture du projet avec le vrai code de l'extension (compilé à la volée).
const tmp = mkdtempSync(join(tmpdir(), 'docia-shot-'));
await build({ entryPoints: ['src/project/read.ts'], bundle: true, platform: 'node', format: 'esm', outfile: join(tmp, 'read.mjs'), logLevel: 'error' });
const { readProject } = await import(pathToFileURL(join(tmp, 'read.mjs')).href);
const checked = readProject(project);
if (!checked) throw new Error(`Pas de .docia dans ${project}`);
const snapshot = { project: checked.project, errors: checked.errors, warnings: checked.warnings, building: null };
const page = join(tmp, 'index.html');
writeFileSync(page, previewHtml(resolve('dist')));

// Problèmes de mise en page mesurés dans la page.
const MEASURE = `(() => {
  const r = el => el.getBoundingClientRect();
  const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const blocks = [...document.querySelectorAll('[data-node]')].map(e => ({ id: e.dataset.node, box: r(e) }));
  const labels = [...document.querySelectorAll('[data-edge]')].map(e => ({ text: e.textContent, box: r(e) }));
  const bad = [];
  blocks.forEach((a, i) => blocks.slice(i + 1).forEach(b => { if (hit(a.box, b.box)) bad.push('blocs ' + a.id + ' / ' + b.id); }));
  labels.forEach(l => blocks.forEach(b => { if (hit(l.box, b.box)) bad.push('texte « ' + l.text + ' » sur ' + b.id); }));
  document.querySelectorAll('.zone-label').forEach(z => { if (z.scrollWidth > z.clientWidth + 1) bad.push('titre de zone coupé : ' + z.textContent); });
  const zones = [...document.querySelectorAll('.zone')].map(z => ({ t: z.textContent, box: r(z) }));
  zones.forEach((a, i) => zones.slice(i + 1).forEach(b => { if (hit(a.box, b.box)) bad.push('zones ' + a.t + ' / ' + b.t); }));
  return { blocks: blocks.length, bad };
})()`;

const browser = await openBrowser({ width: 1440, height: 900 });
const problems = [];
try {
  await browser.goto(pathToFileURL(page).href);
  await browser.eval(`window.postMessage(${JSON.stringify({ type: 'snapshot', snapshot })}, '*')`);
  for (const view of Object.keys(snapshot.project.views)) {
    const first = Object.keys(snapshot.project.views[view].nodes)[0];
    await browser.eval(`window.postMessage(${JSON.stringify({ type: 'reveal', view, id: first })}, '*')`);
    await waitFor(browser, `document.querySelectorAll('[data-node]').length === ${Object.keys(snapshot.project.views[view].nodes).length}`, 8000);
    await new Promise(r => setTimeout(r, 400));
    const m = await browser.eval(MEASURE);
    problems.push(...m.bad.map(b => `${view} : ${b}`));
    writeFileSync(join(out, `${view}.png`), await browser.screenshot());
    console.log(`${view} : ${m.blocks} blocs, ${m.bad.length} problème(s)`);
  }
  // Double-clic sur un bloc qui a un fichier : l'extension doit recevoir « open ».
  const root = snapshot.project.views[snapshot.project.root];
  const withPath = Object.entries(root.nodes).find(([, n]) => n.path && !n.child)?.[0];
  if (withPath) {
    await browser.eval(`window.postMessage(${JSON.stringify({ type: 'reveal', view: snapshot.project.root, id: withPath })}, '*')`);
    await waitFor(browser, `document.querySelector('[data-node="${withPath}"]')`, 8000);
    await browser.eval(`document.querySelector('[data-node="${withPath}"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))`);
    const sent = await browser.eval('JSON.stringify(window.__sent)');
    if (!sent.includes(`"type":"open","view":"${snapshot.project.root}","id":"${withPath}"`)) problems.push(`double-clic sur ${withPath} : pas de message « open »`);
  }
  problems.push(...browser.errors.map(e => `erreur JS : ${e}`));
} finally {
  await browser.close();
}

for (const p of problems) console.log(`ÉCHEC ${p}`);
console.log(problems.length ? `\nSchéma : ${problems.length} problème(s)` : `\nSchéma : OK (captures dans ${out})`);
process.exit(problems.length ? 1 : 0);
