import { describe, expect, it } from 'vitest';
import { coverage } from './coverage';
import type { Project } from './format';

const project = (blocks: number, links: [string, string][]): Project => ({
  config: {}, root: 'root', review: { nodes: {} }, tests: [], results: { results: {} },
  views: { root: { title: 'R', nodes: Object.fromEntries(Array.from({ length: blocks }, (_, i) => [`b${i}`, { t: `B${i}`, role: 'r', path: `f${i}.js` }])),
    links: links.map(([from, to]) => ({ from, to })) } },
});

describe('coverage', () => {
  it('fichier hors carte', () => {
    expect(coverage(project(1, []), ['f0.js', 'oublie.js'])).toEqual([expect.stringContaining('« oublie.js »')]);
  });

  it('aucune limite de taille : grosse vue, bloc très relié', () => {
    const links = Array.from({ length: 40 }, (_, i): [string, string] => ['b0', `b${i + 1}`]);
    expect(coverage(project(60, links), [])).toEqual([]);
  });

  it('bloc sans rôle', () => {
    const p = project(1, []);
    const n = p.views.root?.nodes.b0;
    if (n) n.role = ' ';
    expect(coverage(p, [])).toEqual(['à compléter : root:b0 n\'a pas de « role »']);
  });
});
