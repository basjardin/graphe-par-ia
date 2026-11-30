// Mise en page d'une vue avec ELK : zones = bandes de haut en bas, blocs en couches,
// flèches à angles droits qui contournent les blocs ; textes des flèches placés ensuite (labels.ts).
import ELK, { type ElkNode, type ElkExtendedEdge } from 'elkjs/lib/elk.bundled.js';
import type { Link, View } from '../../src/core/format';
import { freeSpot, placeLabels, segmentRects, type Point, type Rect } from './labels';
import { edgeFont, textWidth, zoneFont } from './measure';
import { spreadZones } from './spread';

const elk = new ELK();
export const BLOCK_W = 184;
export const BLOCK_H = 62;
const LABEL_H = 18;

const OPTIONS: Record<string, string> = {
  'elk.algorithm': 'layered',
  'elk.direction': 'DOWN',
  'elk.edgeRouting': 'ORTHOGONAL',
  'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.layered.spacing.nodeNodeBetweenLayers': '64',
  'elk.layered.spacing.edgeNodeBetweenLayers': '24',
  'elk.spacing.nodeNode': '32',
  'elk.spacing.edgeNode': '20',
  'elk.spacing.edgeEdge': '14',
  'elk.spacing.edgeLabel': '4',
  'elk.edgeLabels.inline': 'true',
  'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
  'elk.layered.unnecessaryBendpoints': 'true',
  'elk.padding': '[top=40,left=20,bottom=20,right=20]',
  'elk.json.shapeCoords': 'ROOT',
  'elk.json.edgeCoords': 'ROOT',
};

export type Box = Rect & { id: string };
export type { Point };
export type EdgeShape = { id: string; index: number; link: Link; points: Point[]; label: Point | null; labelW: number };
export type ZoneShape = Box & { label: string; title: Rect };
export interface Laid { blocks: Box[]; zones: ZoneShape[]; edges: EdgeShape[] }

const zoneId = (i: number): string => `__zone${i}`;
export const validLinks = (v: View): Link[] => (v.links ?? []).filter(l => l.from in v.nodes && l.to in v.nodes && l.from !== l.to);
const labelWidth = (l: Link): number => (l.text ? Math.ceil(textWidth(l.text, edgeFont(), 6.4)) + 10 : 0);

// Rang de zone de chaque bloc (-1 : hors zone).
function zoneRank(v: View): Map<string, number> {
  const rank = new Map<string, number>();
  (v.zones ?? []).forEach((z, i) => z.nodes.forEach(id => rank.set(id, i)));
  return rank;
}

// Flèche qui remonte vers une zone du dessus : ELK la dessine dans l'autre sens (pas de grand détour),
// puis on retourne ses points pour que la pointe reste du bon côté.
const goesUp = (l: Link, rank: Map<string, number>): boolean => (rank.get(l.from) ?? -1) > (rank.get(l.to) ?? -1) && rank.has(l.to);

// Zone de chaque bloc pour ELK : un bloc hors zone prend celle de son premier voisin (sinon la première).
function partitions(v: View, rank: Map<string, number>): Map<string, number> {
  const part = new Map(rank);
  for (const id of Object.keys(v.nodes)) {
    if (part.has(id)) continue;
    const near = validLinks(v).map(l => (l.from === id ? l.to : l.to === id ? l.from : '')).find(n => rank.has(n));
    part.set(id, near ? rank.get(near) ?? 0 : 0);
  }
  return part;
}

// Graphe à plat : chaque zone = une « partition » ELK, donc une bande de couches sous la précédente.
function toElk(v: View): ElkNode {
  const rank = zoneRank(v);
  const zoned = (v.zones ?? []).length > 0;
  const part = partitions(v, rank);
  const children: ElkNode[] = Object.keys(v.nodes).map(id => ({
    id, width: BLOCK_W, height: BLOCK_H,
    ...(zoned ? { layoutOptions: { 'elk.partitioning.partition': String(part.get(id) ?? 0) } } : {}),
  }));
  const edges: ElkExtendedEdge[] = validLinks(v).map((l, i) => {
    const up = goesUp(l, rank);
    return { id: `e${i}`, sources: [up ? l.to : l.from], targets: [up ? l.from : l.to],
      labels: l.text ? [{ text: l.text, width: labelWidth(l), height: LABEL_H }] : [] };
  });
  // Réglages ELK d'essai, posés par scripts/shot.mjs (variable ELK) pour comparer des mises en page.
  const trial = (globalThis as { __elk?: Record<string, string> }).__elk ?? {};
  const zoneOpts = zoned ? { 'elk.partitioning.activate': 'true', 'elk.layered.spacing.nodeNodeBetweenLayers': '84' } : {};
  return { id: 'root', layoutOptions: { ...OPTIONS, ...zoneOpts, ...trial }, children, edges };
}

const box = (n: ElkNode): Box => ({ id: n.id, x: n.x ?? 0, y: n.y ?? 0, w: n.width ?? BLOCK_W, h: n.height ?? BLOCK_H });

// Positions absolues des blocs, zones, flèches et textes.
export async function layoutView(v: View): Promise<Laid> {
  const res = await elk.layout(toElk(v));
  const blocks: Box[] = [];
  const zones: ZoneShape[] = [];
  for (const c of res.children ?? []) blocks.push(box(c));
  // Chaque zone : rectangle autour de ses blocs, au moins aussi large que son titre.
  (v.zones ?? []).forEach((z, i) => {
    const mine = blocks.filter(b => z.nodes.includes(b.id));
    if (!mine.length) return;
    const x = Math.min(...mine.map(b => b.x)) - 18, y = Math.min(...mine.map(b => b.y)) - 44;
    const right = Math.max(...mine.map(b => b.x + b.w)) + 18, bottom = Math.max(...mine.map(b => b.y + b.h)) + 16;
    const tw = Math.ceil(textWidth(z.label, zoneFont(), 7.4)) + 16;
    zones.push({ id: zoneId(i), x, y, w: Math.max(right - x, tw + 28), h: bottom - y, label: z.label, title: { x: x + 10, y: y + 8, w: tw, h: 22 } });
  });
  const links = validLinks(v);
  const rank = zoneRank(v);
  const edges: EdgeShape[] = (res.edges ?? []).flatMap(e => {
    const index = Number(e.id.slice(1));
    const link = e.id.startsWith('e') ? links[index] : undefined;
    if (!link) return [];
    const s = e.sections?.[0];
    const points = s ? [s.startPoint, ...(s.bendPoints ?? []), s.endPoint] : [];
    if (goesUp(link, rank)) points.reverse();
    return [{ id: e.id, index, link, points, label: null, labelW: labelWidth(link) }];
  });
  edges.sort((a, b) => a.index - b.index);
  // Zones trop proches écartées, titres recalés sur leur zone.
  spreadZones(zones, blocks, edges.map(e => e.points));
  for (const z of zones) z.title.y = z.y + 8;
  // Titres de zone poussés hors du passage des flèches.
  const segs = edges.flatMap(e => segmentRects(e.points));
  for (const z of zones) {
    const x = freeSpot({ x: z.x + 10, y: z.title.y, w: z.w - 20, h: z.title.h }, z.title.w, segs);
    if (x !== null) z.title.x = x;
  }
  const placed = placeLabels(edges.map(e => ({ points: e.points, w: e.labelW, h: LABEL_H })), [...blocks, ...zones.map(z => z.title)]);
  edges.forEach((e, i) => { e.label = placed[i] ?? null; });
  return { blocks, zones, edges };
}
