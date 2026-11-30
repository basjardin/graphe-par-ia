// Flèche : trajet à angles droits d'ELK ; texte posé sur la flèche (labels.ts), cliquable s'il a une explication.
import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from '@xyflow/react';
import type { FlowEdge } from './flow';
import type { Point } from './layout';

// Chemin SVG par les points d'ELK, coins arrondis.
export function roundedPath(points: Point[], r = 6): string {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last || points.length < 2) return '';
  let d = `M ${first.x} ${first.y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i - 1] ?? first, c = points[i] ?? first, n = points[i + 1] ?? last;
    const d1 = Math.min(r, Math.hypot(c.x - p.x, c.y - p.y) / 2), d2 = Math.min(r, Math.hypot(n.x - c.x, n.y - c.y) / 2);
    const a = { x: c.x - Math.sign(c.x - p.x) * d1, y: c.y - Math.sign(c.y - p.y) * d1 };
    const b = { x: c.x + Math.sign(n.x - c.x) * d2, y: c.y + Math.sign(n.y - c.y) * d2 };
    d += ` L ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`;
  }
  return `${d} L ${last.x} ${last.y}`;
}

export function ElkEdge({ id, data, selected, markerEnd }: EdgeProps<FlowEdge>) {
  if (!data) return null;
  const how = !!data.link.how;
  const c = data.label;
  return <>
    <BaseEdge id={id} path={roundedPath(data.points)} {...(markerEnd ? { markerEnd } : {})} interactionWidth={18}
      className={selected ? 'edge selected' : 'edge'} />
    {data.link.text && c && (
      <EdgeLabelRenderer>
        <button type="button" data-edge={data.index} disabled={!how} title={how ? data.link.how : undefined}
          className={`edge-label nodrag nopan${selected ? ' selected' : ''}${how ? ' has-how' : ''}`}
          style={{ width: data.labelW, transform: `translate(-50%, -50%) translate(${c.x}px, ${c.y}px)` }}>
          {data.link.text}
        </button>
      </EdgeLabelRenderer>
    )}
  </>;
}

export const edgeTypes = { elk: ElkEdge };
