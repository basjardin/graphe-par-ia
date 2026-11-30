import { describe, expect, it } from 'vitest';
import { freeSpot, placeLabels } from './labels';

const down = (x: number, y1: number, y2: number) => [{ x, y: y1 }, { x, y: y2 }];

describe('placeLabels', () => {
  it('pose le texte au milieu de sa flèche', () => {
    expect(placeLabels([{ points: down(100, 0, 200), w: 40, h: 18 }], [])).toEqual([{ x: 100, y: 100 }]);
  });

  it('évite un bloc posé sur le milieu', () => {
    const [c] = placeLabels([{ points: down(100, 0, 200), w: 40, h: 18 }], [{ x: 60, y: 85, w: 80, h: 30 }]);
    expect(c?.x).toBe(100);
    expect(Math.abs((c?.y ?? 0) - 100)).toBeGreaterThan(20);
  });

  it('ne pose pas un texte sur une autre flèche ni sur un autre texte', () => {
    const edges = [
      { points: down(100, 0, 200), w: 60, h: 18 },
      { points: [{ x: 0, y: 100 }, { x: 300, y: 100 }], w: 60, h: 18 },
    ];
    const [a, b] = placeLabels(edges, []);
    const hit = (p: { x: number; y: number } | null | undefined, q: { x: number; y: number } | null | undefined) =>
      !!p && !!q && Math.abs(p.x - q.x) < 63 && Math.abs(p.y - q.y) < 21;
    expect(hit(a, b)).toBe(false);
    expect(a && Math.abs(a.y - 100) > 9).toBe(true); // pas sur la ligne horizontale
  });

  it('flèche sans texte : rien', () => {
    expect(placeLabels([{ points: down(0, 0, 100), w: 0, h: 18 }], [])).toEqual([null]);
  });
});

describe('freeSpot', () => {
  const strip = { x: 0, y: 0, w: 300, h: 20 };
  it('reste à gauche si rien ne passe', () => {
    expect(freeSpot(strip, 100, [])).toBe(0);
  });
  it('se pousse après une flèche qui traverse', () => {
    expect(freeSpot(strip, 100, [{ x: 50, y: -10, w: 1, h: 50 }])).toBe(57);
  });
  it('aucune place : null', () => {
    expect(freeSpot(strip, 100, [{ x: 150, y: -10, w: 1, h: 50 }, { x: 90, y: -10, w: 1, h: 50 }, { x: 240, y: -10, w: 1, h: 50 }])).toBeNull();
  });
});
