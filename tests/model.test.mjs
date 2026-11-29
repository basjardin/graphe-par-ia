// Tests des règles de blocs : type, état, relecture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kindOf, stateOf, markRead, countTodo, hasChild } from '../app/js/model.js';
import { setLevels, level } from './helpers.mjs';

// [[t1]]
test('kindOf : externe, partie, dossier, fichier', () => {
  assert.equal(kindOf({ state: 'ext', path: 'a.java' }), 'ext');
  assert.equal(kindOf({}), 'part');
  assert.equal(kindOf({ path: 'a.java', sections: ['x'] }), 'part');
  assert.equal(kindOf({ path: 'src/main' }), 'folder');
  assert.equal(kindOf({ path: 'src/A.java' }), 'file');
});

// [[t2]]
test('stateOf : un groupe prend le pire état de ses enfants, sans compter les externes', () => {
  const L = setLevels({
    root: level('R', { g: { child: 'sub' }, leaf: {} }),
    sub: level('S', { a: { state: 'warn' }, b: { state: 'bad' }, e: { state: 'ext' } }),
  });
  assert.equal(stateOf(L.root.nodes.g), 'bad');
  assert.equal(stateOf(L.root.nodes.leaf), 'ok');
  assert.equal(stateOf(L.sub.nodes.e), 'ext');
  assert.ok(hasChild(L.root.nodes.g));
});

// [[t3]]
test('countTodo puis markRead sur un groupe : tout redevient relu', () => {
  const L = setLevels({
    root: level('R', { g: { child: 'sub' }, w: { state: 'warn' } }),
    sub: level('S', { a: { state: 'warn' }, b: { state: 'bad' }, e: { state: 'ext' } }),
  });
  assert.equal(countTodo(), 3);
  markRead(L.root.nodes.g);
  assert.equal(countTodo(), 1);
  assert.equal(L.sub.nodes.e.state, 'ext', 'un bloc externe ne change jamais');
  markRead(L.root.nodes.w);
  assert.equal(countTodo(), 0);
});
