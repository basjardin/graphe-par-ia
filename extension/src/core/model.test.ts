import { describe, expect, it } from 'vitest';
import type { Project } from './format';
import { ownersOf, sectionLine } from './files';
import { kindOf, readKeys, stateOf, todoList, trailTo } from './model';
import { flag, markRead, markTouched } from './review';

const project = (): Project => ({
  config: {}, root: 'root',
  review: { nodes: {} }, tests: [], results: { results: {} },
  views: {
    root: { title: 'R', nodes: {
      app: { t: 'App', role: 'r', path: 'src/', child: 'src' },
      web: { t: 'Web', role: 'r', state: 'ext' },
    } },
    src: { title: 'S', nodes: {
      main: { t: 'Main', role: 'r', path: 'src/main.ts', files: ['src/extra.ts'] },
      part: { t: 'Partie', role: 'r', path: 'src/main.ts', sections: ['go'] },
      lib: { t: 'Lib', role: 'r', path: 'src/lib' },
    } },
  },
});

describe('blocs', () => {
  it('donne le type', () => {
    const p = project();
    const kind = (view: string, id: string) => {
      const n = p.views[view]?.nodes[id];
      return n ? kindOf(n) : 'absent';
    };
    expect(kind('root', 'app')).toBe('folder');
    expect(kind('src', 'main')).toBe('file');
    expect(kind('src', 'part')).toBe('part');
    expect(kind('root', 'web')).toBe('ext');
  });

  it('un groupe prend le pire état de sa vue', () => {
    const p = project();
    p.review = markTouched(p.review, ['src:lib'], 'modifié', ['src/lib/a.ts'], 'T');
    expect(stateOf(p, 'root', 'app')).toBe('warn');
    p.review = flag(p.review, 'src:main', 'bug', 'T');
    expect(stateOf(p, 'root', 'app')).toBe('bad');
    expect(todoList(p).map(t => t.id)).toEqual(['main', 'lib']);
    p.review = markRead(p.review, readKeys(p, 'root', 'app'), 'T');
    expect(todoList(p)).toEqual([]);
  });

  it('cumule les fichiers et garde un problème', () => {
    let r = markTouched({ nodes: {} }, ['v:a'], 'x', ['a.ts'], 'T');
    r = markTouched(r, ['v:a'], 'y', ['b.ts'], 'T');
    expect(r.nodes['v:a']?.files).toEqual(['a.ts', 'b.ts']);
    r = markTouched(flag(r, 'v:a', 'bug', 'T'), ['v:a'], 'z', [], 'T');
    expect(r.nodes['v:a']?.state).toBe('bad');
  });

  it('fil d’Ariane jusqu’à une vue', () => {
    expect(trailTo(project(), 'src')).toEqual(['root', 'src']);
  });
});

describe('fichiers', () => {
  it('chemin exact, puis dossier le plus proche, vue la plus profonde', () => {
    const p = project();
    expect(ownersOf(p, 'src/main.ts')).toEqual([{ view: 'src', id: 'main' }]);
    expect(ownersOf(p, 'src/extra.ts')).toEqual([{ view: 'src', id: 'main' }]);
    expect(ownersOf(p, 'src/lib/a.ts')).toEqual([{ view: 'src', id: 'lib' }]);
    expect(ownersOf(p, 'src/other.ts')).toEqual([{ view: 'root', id: 'app' }]);
    expect(ownersOf(p, 'README.md')).toEqual([]);
  });

  it('trouve la ligne d’une section', () => {
    expect(sectionLine('a\n// [[go]]\nb', 'go')).toBe(1);
    expect(sectionLine('a', 'go')).toBe(-1);
  });
});

describe('acceptFile', () => {
  it('retire le fichier ; bloc sans fichier restant = relu ; problème gardé', async () => {
    const { acceptFile } = await import('./review');
    let r = markTouched({ nodes: {} }, ['v:a'], 'x', ['a.ts', 'b.ts'], 'T');
    r = markTouched(r, ['v:b'], 'x', ['a.ts'], 'T');
    r = flag(r, 'v:c', 'bug', 'T');
    r = markTouched(r, ['v:c'], 'x', ['a.ts'], 'T');
    r = acceptFile(r, 'a.ts', 'T');
    expect(r.nodes['v:a']).toMatchObject({ state: 'warn', files: ['b.ts'] });
    expect(r.nodes['v:b']).toEqual({ state: 'ok', at: 'T' });
    expect(r.nodes['v:c']?.state).toBe('bad');
  });
});
