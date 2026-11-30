import { describe, expect, it } from 'vitest';
import { spreadZones } from './spread';

describe('spreadZones', () => {
  it('écarte deux zones collées, avec leurs blocs et les flèches du dessous', () => {
    const zones = [{ x: 0, y: 0, w: 100, h: 100 }, { x: 0, y: 105, w: 100, h: 100 }];
    const blocks = [{ x: 10, y: 20, w: 50, h: 30 }, { x: 10, y: 150, w: 50, h: 30 }];
    const line = [{ x: 30, y: 50 }, { x: 30, y: 150 }];
    spreadZones(zones, blocks, [line], 32);
    expect(zones[1]?.y).toBe(132);
    expect(blocks.map(b => b.y)).toEqual([20, 177]);
    expect(line).toEqual([{ x: 30, y: 50 }, { x: 30, y: 177 }]);
  });

  it('ne touche pas des zones assez loin', () => {
    const zones = [{ x: 0, y: 0, w: 100, h: 100 }, { x: 0, y: 200, w: 100, h: 100 }];
    spreadZones(zones, [], [], 32);
    expect(zones[1]?.y).toBe(200);
  });
});
