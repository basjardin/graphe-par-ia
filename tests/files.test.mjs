// Tests du rattachement des fichiers aux blocs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../app/js/state.js';
import { attachFiles, filesOf, levelPath, fileSub } from '../app/js/files.js';
import { UNMAPPED } from '../app/js/constants.js';
import { setLevels, level } from './helpers.mjs';

const RAW = [
  { p: 'src/A.java', n: 10 },
  { p: 'src/util/B.java', n: 20 },
  { p: 'src/util/C.java', n: 5 },
  { p: 'README.md', n: 3 },
];

function setup() {
  setLevels({
    root: level('R', { app: { child: 'app', path: 'src' }, ext: { state: 'ext', path: 'src/A.java' } }),
    app: level('A', { a: { path: 'src/A.java' }, part: { path: 'src/A.java', sections: ['x'] }, util: { path: 'src/util/' } }),
  }, { groups: [['Code', 'src/'], ['Projet', '']] });
}

// [[t1]]
test('chemin exact > dossier ; vue la plus profonde gagne ; parties et externes ignorés', () => {
  setup();
  const out = attachFiles(RAW);
  const a = out.find(f => f.p === 'src/A.java');
  assert.equal(a.at, 'app:a');
  assert.equal(a.g, 'Code');
});

// [[t2]]
test('les fichiers pris par un dossier deviennent une seule ligne avec compte et lignes', () => {
  setup();
  const util = attachFiles(RAW).find(f => f.p === 'src/util');
  assert.deepEqual({ count: util.count, n: util.n, at: util.at }, { count: 2, n: 25, at: 'app:util' });
});

// [[t3]]
test('fichier rattaché à rien : groupe « pas encore sur la carte », placé en premier', () => {
  setup();
  const out = attachFiles(RAW);
  assert.equal(out[0].p, 'README.md');
  assert.equal(out[0].g, UNMAPPED);
  assert.equal(out[0].at, null);
});

// [[t4]]
test('filesOf compte aussi les fichiers des vues en dessous ; levelPath remonte à la racine', () => {
  setup();
  state.FILES = attachFiles(RAW);
  assert.deepEqual(filesOf('root', 'app').map(f => f.p).sort(), ['src/A.java', 'src/util']);
  assert.deepEqual(levelPath('app'), ['root', 'app']);
  assert.deepEqual(fileSub(filesOf('root', 'app')), { s: '3 fichiers', lc: '10 l.' });
});
