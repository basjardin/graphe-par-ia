import { describe, expect, it } from 'vitest';
import { coverage, MAX_BLOCKS, MAX_LINKS } from './coverage';
import type { Project } from './format';

const project = (blocks: number, links: [string, string][]): Project => ({
  config: {}, root: 'root', review: { nodes: {} },
  views: { root: { title: 'R', nodes: Object.fromEntries(Array.from({ length: blocks }, (_, i) => [`b${i}`, { t: `B${i}`, role: 'r', path: `f${i}.js` }])),
    links: links.map(([from, to]) => ({ from, to })) } },
});

describe('coverage', () => {
  it('fichier hors carte', () => {
    expect(coverage(project(1, []), ['f0.js', 'oublie.js'])).toEqual([expect.stringContaining('« oublie.js »')]);
  });

  it('vue trop grande', () => {
    const out = coverage(project(MAX_BLOCKS + 1, []), []);
    expect(out).toEqual([expect.stringMatching(/^à simplifier : vue « root » : 16 blocs/)]);
  });

  it('bloc relié à trop d’autres', () => {
    const links = Array.from({ length: MAX_LINKS + 1 }, (_, i): [string, string] => ['b0', `b${i + 1}`]);
    expect(coverage(project(MAX_LINKS + 2, links), [])).toEqual([expect.stringMatching(/^à simplifier : root:b0 a 7 flèches/)]);
  });
});
