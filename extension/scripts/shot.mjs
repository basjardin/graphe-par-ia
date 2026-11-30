// Aperçu du panneau Schéma dans Chrome sans fenêtre, sur un projet (wildgenes par défaut) :
// capture de chaque vue + contrôles (blocs qui se chevauchent, textes de flèches sur un bloc, erreurs JS, double-clic).
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { openBrowser, waitFor } from './browser.mjs';
import { MEASURE } from './measure.mjs';
import { previewHtml } from './preview.mjs';

const project = resolve(process.argv[2] ?? '../exemples/wildgenes');
const out = resolve('shots', basename(project));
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


// Taille de la fenêtre : SHOT_W / SHOT_H (défaut 1440 x 900).
const browser = await openBrowser({ width: Number(process.env.SHOT_W ?? 1440), height: Number(process.env.SHOT_H ?? 900) });
const problems = [];
const warnings = [];
try {
  await browser.goto(pathToFileURL(page).href);
  if (process.env.ELK) await browser.eval(`window.__elk = ${process.env.ELK}`);
  await browser.eval(`window.postMessage(${JSON.stringify({ type: 'snapshot', snapshot })}, '*')`);
  for (const view of Object.keys(snapshot.project.views)) {
    const first = Object.keys(snapshot.project.views[view].nodes)[0];
    await browser.eval(`window.postMessage(${JSON.stringify({ type: 'reveal', view, id: first })}, '*')`);
    await waitFor(browser, `document.querySelectorAll('[data-node]').length === ${Object.keys(snapshot.project.views[view].nodes).length}`, 8000);
    await new Promise(r => setTimeout(r, 400));
    const m = await browser.eval(MEASURE);
    problems.push(...m.bad.map(b => `${view} : ${b}`));
    warnings.push(...m.warn.map(w => `${view} : ${w}`));
    // Les tests du projet doivent apparaître sur les blocs de la vue.
    if (snapshot.project.tests.some(t => t.block.startsWith(`${view}:`)) && !(await browser.eval("document.querySelectorAll('[data-tests]').length"))) {
      problems.push(`${view} : tests écrits mais aucune pastille de test sur les blocs`);
    }
    writeFileSync(join(out, `${view}.png`), await browser.screenshot());
    // Vue entière, dézoomée.
    await browser.eval("document.querySelector('.react-flow__controls-fitview').click()");
    await new Promise(r => setTimeout(r, 500));
    writeFileSync(join(out, `${view}-tout.png`), await browser.screenshot());
    console.log(`${view} : ${m.blocks} blocs, ${m.bad.length} problème(s), ${m.warn.length} avertissement(s)`);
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

for (const w of warnings) console.log(`AVERTISSEMENT ${w}`);
for (const p of problems) console.log(`ÉCHEC ${p}`);
console.log(problems.length ? `\nSchéma : ${problems.length} problème(s)` : `\nSchéma : OK (captures dans ${out})`);
process.exit(problems.length ? 1 : 0);
