// Tests du placement des textes de flèches : jamais sur un bloc, flèches parallèles écartées.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spreadParallel, placeLabels } from '../app/js/layout/labels.js';

const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// [[t1]]
test('deux flèches entre les mêmes blocs sont écartées l\'une de l\'autre', () => {
  const edges = [{ from: 'a', to: 'b', x1: 0, y1: 0, x2: 100, y2: 0 }, { from: 'b', to: 'a', x1: 0, y1: 0, x2: 100, y2: 0 }];
  spreadParallel(edges);
  assert.ok(Math.abs(edges[0].y1 - edges[1].y1) >= 10);
});

// [[t2]]
test('le texte d\'une flèche évite un bloc posé au milieu', () => {
  const block = { x: 30, y: -30, w: 40, h: 40 };
  const e = { from: 'a', to: 'b', x1: 0, y1: 0, x2: 200, y2: 0, text: 'lit', how: 'h' };
  placeLabels([e], [block]);
  const box = { x: e.lx - 10, y: e.ly - 10, w: 20, h: 13 };
  assert.ok(!overlap(box, block), `texte posé sur le bloc (${e.lx}, ${e.ly})`);
  assert.ok(e.px > 0 && e.px < 200, 'pastille sur la flèche');
});
