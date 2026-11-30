// Vue mise en page -> blocs et flèches React Flow.
import { MarkerType, type Edge, type Node } from '@xyflow/react';
import type { Project } from '../../src/core/format';
import { kindOf, stateOf, type Kind, type State } from '../../src/core/model';
import { summaryOf, type TestSummary } from '../../src/core/tests';
import { layoutView, type EdgeShape } from './layout';

export interface BlockData extends Record<string, unknown> {
  view: string; id: string; title: string; sub: string; kind: Kind; state: State; group: boolean; focus?: boolean; tests: TestSummary;
}
export interface ZoneData extends Record<string, unknown> { label: string }
export type EdgeData = EdgeShape & Record<string, unknown>;

export type BlockNode = Node<BlockData, 'block'>;
export type ZoneNode = Node<ZoneData, 'zone' | 'zoneLabel'>;
export type FlowEdge = Edge<EdgeData, 'elk'>;

// Sous-titre : celui écrit, sinon le nom du fichier ou dossier.
function subOf(s: string | undefined, path: string | undefined): string {
  if (s) return s;
  if (!path) return '';
  return path.replace(/\/$/, '').split('/').pop() ?? path;
}

export async function buildFlow(p: Project, view: string): Promise<{ nodes: (BlockNode | ZoneNode)[]; edges: FlowEdge[] }> {
  const v = p.views[view];
  if (!v) return { nodes: [], edges: [] };
  const { blocks, zones, edges } = await layoutView(v);
  const nodes: (BlockNode | ZoneNode)[] = zones.map(z => ({
    id: z.id, type: 'zone', position: { x: z.x, y: z.y }, data: { label: z.label },
    width: z.w, height: z.h, selectable: false, draggable: false, zIndex: -1,
  }));
  // Titre de zone à part, au-dessus des flèches : une flèche ne le barre jamais.
  for (const z of zones) {
    nodes.push({ id: `${z.id}-titre`, type: 'zoneLabel', position: { x: z.title.x, y: z.title.y }, data: { label: z.label },
      width: z.title.w, height: z.title.h, selectable: false, draggable: false, zIndex: 1 });
  }
  for (const b of blocks) {
    const n = v.nodes[b.id];
    if (!n) continue;
    nodes.push({
      id: b.id, type: 'block', position: { x: b.x, y: b.y }, width: b.w, height: b.h,
      data: { view, id: b.id, title: n.t, sub: subOf(n.s, n.path), kind: kindOf(n), state: stateOf(p, view, b.id), group: !!n.child, tests: summaryOf(p, view, b.id) },
    });
  }
  const flowEdges: FlowEdge[] = edges.map(e => ({
    id: e.id, source: e.link.from, target: e.link.to, type: 'elk', data: e,
    markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: 'var(--vscode-descriptionForeground)' },
  }));
  return { nodes, edges: flowEdges };
}
