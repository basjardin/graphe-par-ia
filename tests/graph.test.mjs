// Tests de la mise en page automatique « graph ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutGraph, COL_W } from '../app/js/layout/graph.js';
import { validateLevel } from '../app/js/validate.js';

const node = t => ({ t, role: 'r' });
const graph = (nodes, links, extra = {}) => ({
  title: 'G', layout: 'graph', links,
  nodes: Object.fromEntries(nodes.map(id => [id, node(id)])), ...extra,
});

// [[t1]]
test('colonnes : chaque lien pousse sa cible d\'une colonne à droite', () => {
  const lvl = graph(['a', 'b', 'c'], [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'a', to: 'c' }]);
  layoutGraph(lvl);
  const { a, b, c } = lvl.nodes;
  assert.ok(a.x < b.x && b.x < c.x);
  assert.equal(c.x - a.x, 2 * COL_W);
});

// [[t2]]
test('un bloc qui lance plusieurs blocs se centre sur eux', () => {
  const lvl = graph(['main', 'x', 'y', 'z'], [{ from: 'main', to: 'x' }, { from: 'main', to: 'y' }, { from: 'main', to: 'z' }]);
  layoutGraph(lvl);
  assert.equal(lvl.nodes.main.y, lvl.nodes.y.y);
});

// [[t3]]
test('col force la colonne sans pousser les autres blocs', () => {
  const lvl = graph(['a', 'ext'], [{ from: 'ext', to: 'a' }]);
  lvl.nodes.ext.col = 2;
  layoutGraph(lvl);
  assert.equal(lvl.nodes.a.x, lvl.nodes.ext.x - 2 * COL_W);
});

// [[t4]]
test('zones : bandes empilées, cadres calculés ; liens entre zones sans décalage forcé', () => {
  const lvl = graph(['a', 'b', 'c'], [{ from: 'a', to: 'b' }, { from: 'b', to: 'c', how: 'h' }],
    { zones: [{ label: 'Z1', nodes: ['a', 'b'] }, { label: 'Z2', nodes: ['c'] }] });
  layoutGraph(lvl);
  const [z1, z2] = lvl.zones;
  assert.ok(z1.y + z1.h < z2.y, 'Z2 sous Z1');
  assert.equal(lvl.nodes.c.x, lvl.nodes.b.x, 'même colonne permise entre deux zones');
  const e = lvl.edges[1];
  assert.deepEqual([e.from, e.to, e.how], ['b', 'c', 'h']);
  assert.ok(e.y1 >= lvl.nodes.b.y + 50 - 0.01 && e.y2 <= lvl.nodes.c.y, 'flèche entre les bords des blocs');
});

// [[t5]]
test('zone sans lien : grille de 4 par ligne ; boucle dans les liens sans blocage', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  const lvl = graph(ids, [], { zones: [{ label: 'Z', nodes: ids }] });
  layoutGraph(lvl);
  assert.equal(lvl.nodes.e.x, lvl.nodes.a.x);
  assert.ok(lvl.nodes.e.y > lvl.nodes.a.y);
  const loop = graph(['p', 'q'], [{ from: 'p', to: 'q' }, { from: 'q', to: 'p' }]);
  layoutGraph(loop);
  assert.ok(Number.isFinite(loop.nodes.p.x) && Number.isFinite(loop.nodes.q.x));
});

// [[t6]]
test('validateur : liens et zones de « graph »', () => {
  const lvl = graph(['a'], [{ from: 'a', to: 'zz' }], { zones: [{ label: 'Z', nodes: ['a', 'nope'] }], edges: [] });
  const errs = validateLevel('g', lvl, { g: lvl }).join('\n');
  assert.match(errs, /« to » doit citer un bloc existant/);
  assert.match(errs, /bloc inconnu « nope »/);
  assert.match(errs, /pas « edges »/);
});
