// Tests des mises en page : chaque vue du projet exemple + cas construits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutLevel } from '../app/js/layout/index.js';
import { loadProject, EXAMPLE } from '../tools/lib/project.mjs';

const data = loadProject(EXAMPLE);
const finite = n => [n.x, n.y, n.w ?? 1, n.h ?? 1].every(Number.isFinite);
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

for (const [id, raw] of Object.entries(data.levels)) {
  test(`wildgenes ${id} : tous les blocs placés, sans chevauchement, flèches valides`, () => {
    const lvl = JSON.parse(JSON.stringify(raw));
    layoutLevel(lvl);
    const nodes = Object.values(lvl.nodes);
    for (const n of nodes) assert.ok(finite(n), `bloc sans position : ${n.t}`);
    for (const e of lvl.edges) assert.ok([e.x1, e.y1, e.x2, e.y2].every(Number.isFinite), 'flèche sans coordonnées');
    // Le chevauchement ne compte que pour les vues mises en page par l'app.
    if (lvl.layout) {
      const sized = nodes.filter(n => n.w && n.h);
      for (let i = 0; i < sized.length; i++) for (let j = i + 1; j < sized.length; j++) {
        assert.ok(!overlap(sized[i], sized[j]), `chevauchement : ${sized[i].t} / ${sized[j].t}`);
      }
    }
  });
}

// [[t1]]
test('layoutLevel ne refait pas une vue déjà placée', () => {
  const lvl = { layout: 'file', flowW: 100, sideW: 80, flow: ['a'], nodes: { a: { t: 'a' } } };
  layoutLevel(lvl);
  lvl.nodes.a.y = 999;
  layoutLevel(lvl);
  assert.equal(lvl.nodes.a.y, 999);
});

// [[t2]]
test('drakon : un « non » vers la sortie part sur le rail, sinon vers un bloc à droite', () => {
  const lvl = {
    layout: 'drakon', flowW: 300, sideW: 100, head: [], exit: 'out', flow: ['c1', 'c2', 'end'],
    nodes: {
      c1: { t: 'c1', shape: 'cond', no: 'out' }, c2: { t: 'c2', shape: 'cond', no: 'fix' },
      fix: { t: 'fix' }, end: { t: 'end' }, out: { t: 'out' },
    },
  };
  layoutLevel(lvl);
  assert.ok(lvl.nodes.fix.x > lvl.flowW, 'branche « non » à droite');
  assert.equal(lvl.nodes.out.y, lvl.nodes.end.y, 'sortie alignée sur le dernier bloc');
  assert.ok(lvl.edges.some(e => e.text === 'oui'));
});

// [[t3]]
test('drakon : un « non » vers un bloc du déroulé revient dans ce bloc par un rail à droite', () => {
  const lvl = {
    layout: 'drakon', flowW: 300, sideW: 100, head: [], exit: 'out', flow: ['c', 'a', 'b'],
    nodes: { c: { t: 'c', shape: 'cond', no: 'b' }, a: { t: 'a' }, b: { t: 'b' }, out: { t: 'out' } },
  };
  layoutLevel(lvl);
  const b = lvl.nodes.b, last = lvl.edges.find(e => e.x2 === 302 && e.y2 === b.y + b.h / 2);
  assert.ok(last, 'flèche qui entre dans le bloc « b » par la droite');
  assert.equal(lvl.nodes.b.x, 0, 'le bloc reste dans le déroulé');
});
