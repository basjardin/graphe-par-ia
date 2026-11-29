// Flèche : trajet à angles droits d'ELK, texte cliquable s'il y a une explication (« how »).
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

// Milieu du plus long tronçon (texte qu'ELK n'a pas placé).
function midPoint(points: Point[]): Point {
  let best = { len: -1, x: points[0]?.x ?? 0, y: points[0]?.y ?? 0 };
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], c = points[i];
    if (!p || !c) continue;
    const len = Math.hypot(c.x - p.x, c.y - p.y);
    if (len > best.len) best = { len, x: (p.x + c.x) / 2, y: (p.y + c.y) / 2 };
  }
  return best;
}

export function ElkEdge({ id, data, selected, markerEnd }: EdgeProps<FlowEdge>) {
  if (!data) return null;
  const l = data.label;
  const c = l ? { x: l.x + l.w / 2, y: l.y + l.h / 2 } : midPoint(data.points);
  const how = !!data.link.how;
  return <>
    <BaseEdge id={id} path={roundedPath(data.points)} {...(markerEnd ? { markerEnd } : {})} interactionWidth={18}
      className={selected ? 'edge selected' : 'edge'} />
    {data.link.text && (
      <EdgeLabelRenderer>
        <button type="button" data-edge={data.index} disabled={!how} title={how ? 'Comment ils communiquent' : undefined}
          className={`edge-label nodrag nopan${selected ? ' selected' : ''}${how ? ' has-how' : ''}`}
          style={{ transform: `translate(-50%, -50%) translate(${c.x}px, ${c.y}px)` }}>
          {data.link.text}{how && <span className="info">i</span>}
        </button>
      </EdgeLabelRenderer>
    )}
  </>;
}

export const edgeTypes = { elk: ElkEdge };
