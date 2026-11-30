// Place le texte de chaque flèche : posé sur sa propre flèche, sans toucher un bloc, un titre de zone,
// un autre texte ni une autre flèche. Pur : testé sous Node.
export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };
export interface LabelInput { points: Point[]; w: number; h: number }

const GAP = 3;
const FRACTIONS = [0.5, 0.35, 0.65, 0.2, 0.8];

const overlaps = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const grow = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });
const around = (c: Point, w: number, h: number): Rect => ({ x: c.x - w / 2, y: c.y - h / 2, w, h });

// Un segment de flèche vu comme un rectangle fin.
export function segmentRects(points: Point[]): Rect[] {
  const out: Rect[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (!a || !b) continue;
    out.push({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) || 1, h: Math.abs(a.y - b.y) || 1 });
  }
  return out;
}

// Positions candidates, de la meilleure à la moins bonne : sur la ligne, puis à côté (flèches verticales).
function candidates(e: LabelInput): Point[] {
  const segs: { a: Point; b: Point; len: number }[] = [];
  for (let i = 1; i < e.points.length; i++) {
    const a = e.points[i - 1], b = e.points[i];
    if (a && b) segs.push({ a, b, len: Math.hypot(b.x - a.x, b.y - a.y) });
  }
  segs.sort((s, t) => t.len - s.len);
  const on: Point[] = [];
  const beside: Point[] = [];
  for (const s of segs) {
    const vertical = Math.abs(s.a.x - s.b.x) < 1;
    // Loin des bouts : la pointe et le départ de la flèche restent visibles.
    const margin = (vertical ? e.h : e.w) / 2 + 8;
    if (s.len < 2 * margin) continue;
    for (const t of FRACTIONS) {
      const c = { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t };
      const dist = Math.min(Math.hypot(c.x - s.a.x, c.y - s.a.y), Math.hypot(c.x - s.b.x, c.y - s.b.y));
      if (dist < margin) continue;
      on.push(c);
      if (vertical) beside.push({ x: c.x + e.w / 2 + 5, y: c.y }, { x: c.x - e.w / 2 - 5, y: c.y });
    }
  }
  return [...on, ...beside];
}

// Milieu du plus long segment (dernier recours).
function middle(points: Point[]): Point {
  let best = { len: -1, x: points[0]?.x ?? 0, y: points[0]?.y ?? 0 };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (!a || !b) continue;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len > best.len) best = { len, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  return best;
}

// Centre de chaque texte (null : flèche sans texte, w = 0).
export function placeLabels(edges: LabelInput[], obstacles: Rect[]): (Point | null)[] {
  const taken: Rect[] = obstacles.map(r => grow(r, GAP));
  const lines = edges.map(e => segmentRects(e.points));
  // Les textes larges d'abord : ils ont le moins de places possibles.
  const order = edges.map((_, i) => i).sort((a, b) => (edges[b]?.w ?? 0) - (edges[a]?.w ?? 0));
  const out: (Point | null)[] = edges.map(() => null);
  for (const i of order) {
    const e = edges[i];
    if (!e || !e.w || e.points.length < 2) continue;
    const others = lines.flatMap((l, j) => (j === i ? [] : l));
    const free = (c: Point): boolean => {
      const r = around(c, e.w, e.h);
      return !taken.some(t => overlaps(r, t)) && !others.some(s => overlaps(r, grow(s, 1)));
    };
    const best = candidates(e).find(free) ?? middle(e.points);
    out[i] = best;
    taken.push(grow(around(best, e.w, e.h), GAP));
  }
  return out;
}

// Titre de zone : première place libre (de gauche à droite) dans sa bande, là où aucune flèche ne passe.
export function freeSpot(strip: Rect, width: number, segments: Rect[]): number | null {
  const blocked = segments.filter(s => overlaps(s, strip)).map(s => [s.x - 6, s.x + s.w + 6] as const).sort((a, b) => a[0] - b[0]);
  let x = strip.x;
  for (const [a, b] of blocked) {
    if (a >= x + width) break;
    if (b > x) x = b;
  }
  return x + width <= strip.x + strip.w ? x : null;
}
