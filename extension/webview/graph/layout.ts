// Mise en page d'une vue avec ELK : zones = groupes, blocs en couches de haut en bas,
// flèches à angles droits qui contournent les blocs, textes de flèches placés sans chevauchement.
import ELK, { type ElkNode, type ElkExtendedEdge } from 'elkjs/lib/elk.bundled.js';
import type { Link, View } from '../../src/core/format';

const elk = new ELK();
export const BLOCK_W = 184;
export const BLOCK_H = 62;
const CHAR_W = 6.6;

// Largeur réelle d'un texte avec la police du panneau (repli : estimation).
let ctx: CanvasRenderingContext2D | null | undefined;
function textWidth(text: string, font: string, fallback: number): number {
  if (ctx === undefined) ctx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  if (!ctx) return text.length * fallback;
  ctx.font = font;
  return ctx.measureText(text).width;
}
const zoneFont = (): string => `600 12px ${typeof document === 'undefined' ? 'sans-serif' : getComputedStyle(document.body).fontFamily}`;

const OPTIONS: Record<string, string> = {
  'elk.algorithm': 'layered',
  'elk.direction': 'DOWN',
  'elk.edgeRouting': 'ORTHOGONAL',
  'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.layered.spacing.nodeNodeBetweenLayers': '70',
  'elk.spacing.nodeNode': '28',
  'elk.spacing.edgeNode': '18',
  'elk.spacing.edgeEdge': '12',
  'elk.spacing.edgeLabel': '4',
  'elk.edgeLabels.inline': 'false',
  'elk.layered.edgeLabels.sideSelection': 'SMART_UP',
  'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
  'elk.padding': '[top=40,left=20,bottom=20,right=20]',
  'elk.json.shapeCoords': 'ROOT',
  'elk.json.edgeCoords': 'ROOT',
};

export type Box = { id: string; x: number; y: number; w: number; h: number };
export type Point = { x: number; y: number };
export type EdgeShape = { id: string; index: number; link: Link; points: Point[]; label: Box | null };
export interface Laid { blocks: Box[]; zones: (Box & { label: string })[]; edges: EdgeShape[] }

const zoneId = (i: number): string => `__zone${i}`;
const validLinks = (v: View): Link[] => (v.links ?? []).filter(l => l.from in v.nodes && l.to in v.nodes && l.from !== l.to);

// Vue .docia -> graphe ELK.
function toElk(v: View): ElkNode {
  const inZone = new Map<string, string>();
  (v.zones ?? []).forEach((z, i) => z.nodes.forEach(id => inZone.set(id, zoneId(i))));
  const block = (id: string): ElkNode => ({ id, width: BLOCK_W, height: BLOCK_H });
  const ids = Object.keys(v.nodes);
  const children: ElkNode[] = (v.zones ?? []).map((z, i) => ({
    id: zoneId(i),
    labels: [{ text: z.label }],
    layoutOptions: { 'elk.padding': '[top=42,left=18,bottom=18,right=18]' },
    children: ids.filter(id => inZone.get(id) === zoneId(i)).map(block),
  }));
  for (const id of ids) if (!inZone.has(id)) children.push(block(id));
  const edges: ElkExtendedEdge[] = validLinks(v).map((l, i) => ({
    id: `e${i}`, sources: [l.from], targets: [l.to],
    labels: l.text ? [{ text: l.text, width: l.text.length * CHAR_W + 10, height: 18 }] : [],
  }));
  // Zones de haut en bas dans l'ordre écrit : flèches invisibles prioritaires entre zones voisines.
  for (let i = 0; i + 1 < (v.zones ?? []).length; i++) {
    edges.push({ id: `__order${i}`, sources: [zoneId(i)], targets: [zoneId(i + 1)], layoutOptions: { 'elk.layered.priority.direction': '100' } });
  }
  return { id: 'root', layoutOptions: OPTIONS, children, edges };
}

const box = (n: ElkNode): Box => ({ id: n.id, x: n.x ?? 0, y: n.y ?? 0, w: n.width ?? BLOCK_W, h: n.height ?? BLOCK_H });

// Positions absolues des blocs, zones et flèches.
export async function layoutView(v: View): Promise<Laid> {
  const res = await elk.layout(toElk(v));
  const blocks: Box[] = [];
  const zones: Laid['zones'] = [];
  for (const c of res.children ?? []) {
    if (c.id.startsWith("__zone")) {
      // Zone au moins aussi large que son titre (ELK ignore la taille minimale dès qu'il y a des flèches).
      const label = c.labels?.[0]?.text ?? '';
      const z = box(c);
      zones.push({ ...z, w: Math.max(z.w, Math.ceil(textWidth(label, zoneFont(), 7.4)) + 44), label });
      for (const b of c.children ?? []) blocks.push(box(b));
    } else blocks.push(box(c));
  }
  const links = validLinks(v);
  const real = (res.edges ?? []).filter(e => !e.id.startsWith('__order'));
  const edges: EdgeShape[] = real.flatMap((e, i) => {
    const link = links[i];
    if (!link) return [];
    const s = e.sections?.[0];
    const points = s ? [s.startPoint, ...(s.bendPoints ?? []), s.endPoint] : [];
    const l = e.labels?.[0];
    const label = l ? { id: e.id, x: l.x ?? 0, y: l.y ?? 0, w: l.width ?? 0, h: l.height ?? 0 } : null;
    return [{ id: e.id, index: i, link, points, label }];
  });
  return { blocks, zones, edges };
}
