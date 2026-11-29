// Tests du validateur .docia et de la vérification complète.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { validateProject, validateLevel, findCycles } from '../app/js/validate.js';
import { checkProject } from '../tools/lib/checks.mjs';
import { ROOT } from '../tools/lib/project.mjs';
import { level } from './helpers.mjs';

test('le projet exemple wildgenes est valide', () => {
  const { errors } = checkProject(join(ROOT, 'wildgenes'));
  assert.deepEqual(errors, []);
});

test('erreurs courantes repérées : vue enfant absente, état inconnu, x/y manquants', () => {
  const levels = { root: level('R', { a: { child: 'nope' }, b: { state: 'done' } }) };
  delete levels.root.nodes.a.x;
  const errs = validateProject({}, levels).join('\n');
  assert.match(errs, /vue enfant « nope » introuvable/);
  assert.match(errs, /« state » doit valoir/);
  assert.match(errs, /x et y requis/);
});

test('mise en page drakon : ids inconnus et condition sans « no »', () => {
  const lvl = { title: 'D', layout: 'drakon', flowW: 1, sideW: 1, head: [], exit: 'x', flow: ['c', 'zz'],
    nodes: { c: { t: 'c', role: 'r', shape: 'cond' }, x: { t: 'x', role: 'r' } } };
  const errs = validateLevel('d', lvl, { d: lvl }).join('\n');
  assert.match(errs, /bloc inconnu « zz »/);
  assert.match(errs, /condition « c » sans « no »/);
});

test('boucle entre vues détectée', () => {
  const levels = { root: level('R', { a: { child: 'b' } }), b: level('B', { back: { child: 'root' } }) };
  assert.equal(findCycles(levels).length, 1);
  assert.match(validateProject({}, levels).join('\n'), /Boucle entre vues : root → b → root/);
});

test('docia.json mal formé', () => {
  assert.match(validateProject({ groups: [['seul']] }, { root: level('R', { a: {} }) }).join(), /groups/);
  assert.match(validateProject({}, {}).join(), /Vue de départ « root » introuvable/);
});
