// Tests de l'explorateur de fichiers : arbre, ordre, stats, dossiers parents.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTree, sortedChildren, dirStats, ancestors } from '../app/js/explorer.js';

const FILES = [{ p: 'src/b.js', n: 10 }, { p: 'src/a/x.js', n: 5 }, { p: 'README.md', n: 2 }, { p: 'src/A.js', n: 1 }];

// [[t1]]
test('arbre : dossiers puis fichiers, ordre alphabétique sans tenir compte des majuscules', () => {
  const tree = buildTree(FILES);
  const root = sortedChildren(tree);
  assert.deepEqual(root.dirs.map(d => d.name), ['src']);
  assert.deepEqual(root.files.map(f => f.name), ['README.md']);
  const src = sortedChildren(tree.dirs.get('src'));
  assert.deepEqual(src.dirs.map(d => d.path), ['src/a']);
  assert.deepEqual(src.files.map(f => f.name), ['A.js', 'b.js']);
});

// [[t2]]
test('stats d\'un dossier et dossiers parents d\'un chemin', () => {
  assert.deepEqual(dirStats(buildTree(FILES).dirs.get('src')), { count: 3, lines: 16 });
  assert.deepEqual(ancestors('a/b/c.js'), ['a', 'a/b']);
  assert.deepEqual(ancestors('c.js'), []);
});
