import { describe, expect, it } from 'vitest';
import { acceptHunk, diffLines, splitLines } from './diff';

const lines = (...l: string[]) => l.join('\n');

describe('diffLines', () => {
  it('rien de changé', () => {
    expect(diffLines(lines('a', 'b'), lines('a', 'b'))).toEqual([]);
  });

  it('ligne ajoutée, modifiée, supprimée', () => {
    const before = lines('a', 'b', 'c', 'd', 'e');
    const after = lines('a', 'nouveau', 'b', 'C', 'd');
    expect(diffLines(before, after)).toEqual([
      { oldStart: 1, oldCount: 0, newStart: 1, newCount: 1 },
      { oldStart: 2, oldCount: 1, newStart: 3, newCount: 1 },
      { oldStart: 4, oldCount: 1, newStart: 5, newCount: 0 },
    ]);
  });

  it('fichier nouveau : tout est ajouté', () => {
    expect(diffLines('', lines('a', 'b'))).toEqual([{ oldStart: 0, oldCount: 0, newStart: 0, newCount: 2 }]);
  });

  it('fins de ligne Windows ignorées', () => {
    expect(diffLines('a\r\nb', 'a\nb')).toEqual([]);
  });

  it('accepter chaque morceau redonne la version actuelle', () => {
    const before = lines('a', 'b', 'c', 'd', 'e', 'f');
    const after = lines('x', 'a', 'c', 'D', 'e', 'f', 'g');
    let base = before;
    // On accepte toujours le premier morceau restant.
    for (let i = 0; i < 10; i++) {
      const h = diffLines(base, after)[0];
      if (!h) break;
      base = acceptHunk(base, after, h);
    }
    expect(base).toBe(after);
  });

  it('accepter un seul morceau laisse les autres', () => {
    const before = lines('a', 'b', 'c');
    const after = lines('A', 'b', 'C');
    const [first] = diffLines(before, after);
    if (!first) throw new Error('aucun morceau');
    expect(diffLines(acceptHunk(before, after, first), after)).toHaveLength(1);
  });

  it('gros fichier entièrement différent : reste correct', () => {
    const before = Array.from({ length: 3000 }, (_, i) => `a${i}`).join('\n');
    const after = Array.from({ length: 3000 }, (_, i) => `b${i}`).join('\n');
    const hunks = diffLines(before, after);
    expect(hunks.reduce((s, h) => s + h.newCount, 0)).toBe(splitLines(after).length);
  });
});
