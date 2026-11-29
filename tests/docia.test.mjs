// Tests de l'outil docia : fichier modifié -> blocs à relire, review.json, API du serveur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, EXAMPLE, loadProject } from '../tools/lib/project.mjs';
import { prepare } from '../tools/lib/checks.mjs';
import { linesOf, blocksFor, relPath } from '../tools/lib/touched.mjs';
import { setStates, loadReview, findProject } from '../tools/lib/review.mjs';
import { notedFiles, fileState } from '../core/review.js';
import { startServer } from '../tools/lib/serve.mjs';
import { state } from '../core/state.js';
import { stateOf } from '../core/model.js';

const WG = EXAMPLE;
const MIXIN = 'src/main/java/fr/commandbrine/wildgenes/wildgenes/mixin/SaplingBlockMixin.java';

// Copie de .docia seul dans un dossier temporaire (les tests y écrivent review.json).
function tempProject() {
  const dir = mkdtempSync(join(tmpdir(), 'docia-test-'));
  cpSync(join(WG, '.docia'), join(dir, '.docia'), { recursive: true });
  return dir;
}

// [[t1]]
test('linesOf : lignes de chaque texte inséré, null si introuvable ou vide', () => {
  assert.deepEqual(linesOf('a\nb\nc\nb', ['b']), [[1, 1], [3, 3]]);
  assert.deepEqual(linesOf('a\nb\nc', ['b\nc']), [[1, 2]]);
  assert.equal(linesOf('a', ['zz']), null);
  assert.equal(linesOf('a', ['']), null);
});

// [[t2]]
test('relPath : ignore .docia et les fichiers hors projet', () => {
  assert.equal(relPath(WG, join(WG, 'src', 'A.java')), 'src/A.java');
  assert.equal(relPath(WG, join(WG, '.docia', 'levels', 'mix.json')), null);
  assert.equal(relPath(WG, join(ROOT, 'app', 'server.py')), null);
  assert.equal(findProject(join(WG, 'src', 'main')), WG);
});

// [[t3]]
test('blocksFor : seulement les parties touchées, sinon le bloc juste au-dessus, sinon tout le fichier', () => {
  prepare(loadProject(WG));
  const text = readFileSync(join(WG, MIXIN), 'utf8').replace(/\r\n/g, '\n');
  const c3 = linesOf(text, ['matchesKey(BiomeKeys.DESERT)) return;']);
  assert.deepEqual(blocksFor(WG, MIXIN, c3), ['mix:c3', 'mix:exit']);
  assert.equal(blocksFor(WG, MIXIN, null).length > 10, true, 'position inconnue : tout le fichier');
  assert.deepEqual(blocksFor(WG, 'src/main/generated/data/wildgenes/recipe/x.json', null), ['files:recipe'], 'fichier pris par un dossier');
  assert.deepEqual(blocksFor(WG, 'build.gradle', null), [], 'fichier hors carte');
});

// [[t4]]
test('setStates écrit review.json ; prepare l\'applique aux blocs', () => {
  const dir = tempProject();
  try {
    setStates(dir, { 'mix:c1': 'warn', 'root:tree': 'ok' }, 'test');
    assert.equal(loadReview(dir).nodes['mix:c1'].why, 'test');
    prepare(loadProject(dir));
    assert.equal(state.LEVELS.mix.nodes.c1.state, 'warn');
    assert.equal(stateOf(state.LEVELS.root.nodes.mix), 'warn');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// [[t5]]
test('serveur : POST /api/review enregistre, /api/project le renvoie, valeur invalide refusée', async () => {
  const dir = tempProject();
  const server = await startServer(dir);
  try {
    const post = body => fetch(server.url + '/api/review', { method: 'POST', body: JSON.stringify(body) });
    assert.equal((await post({ set: { 'mix:c2': 'ok' } })).status, 200);
    const data = await (await fetch(server.url + '/api/project')).json();
    assert.equal(data.review.nodes['mix:c2'].state, 'ok');
    assert.equal((await post({ set: { 'mix:c2': 'fini' } })).status, 400);
  } finally {
    server.stop();
    rmSync(dir, { recursive: true, force: true });
  }
});

// [[t6]]
test('review.json garde les fichiers modifiés : un groupe ne colore que ceux-là', () => {
  const dir = tempProject();
  try {
    // Deux fichiers rattachés au même groupe : seul celui qui est noté reste « à relire ».
    setStates(dir, { 'root:tree': 'warn' }, 'test', ['a.java']);
    setStates(dir, { 'root:tree': 'warn' }, 'test', ['b.java']);
    assert.deepEqual(loadReview(dir).nodes['root:tree'].files, ['a.java', 'b.java']);
    prepare(loadProject(dir));
    const n = state.LEVELS.root.nodes.tree;
    assert.deepEqual([...notedFiles(n)], ['a.java', 'b.java']);
    assert.equal(fileState('a.java', n, 'warn'), 'warn');
    assert.equal(fileState('autre.java', n, 'warn'), 'ok');
    // « Marquer relu » efface les fichiers notés.
    setStates(dir, { 'root:tree': 'ok' });
    assert.equal(loadReview(dir).nodes['root:tree'].files, undefined);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
