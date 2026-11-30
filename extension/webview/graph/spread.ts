// Écart minimal entre deux zones : tout ce qui est sous une zone trop proche descend (blocs, zones, coudes des flèches).
// Pur : testé sous Node.
import type { Point, Rect } from './labels';

export const ZONE_GAP = 32;

export function spreadZones(zones: Rect[], blocks: Rect[], lines: Point[][], gap = ZONE_GAP): void {
  const order = [...zones].sort((a, b) => a.y - b.y);
  for (let i = 1; i < order.length; i++) {
    const prev = order[i - 1], next = order[i];
    if (!prev || !next) continue;
    const delta = gap - (next.y - (prev.y + prev.h));
    if (delta <= 0) continue;
    // Seuil pris avant de bouger : tout ce qui commence à la hauteur de la zone suivante ou plus bas.
    const from = next.y;
    for (const r of [...zones, ...blocks]) if (r.y >= from) r.y += delta;
    for (const line of lines) for (const p of line) if (p.y >= from) p.y += delta;
  }
}
