// Flèche d'une vue d'ensemble : trajet à angles droits calculé par ELK, texte posé par ELK ;
// cliquer le texte montre comment les deux blocs communiquent.
import { BaseEdge, EdgeLabelRenderer } from '@xyflow/react';
import { cn } from '@/lib/utils';

// [[roundedPath]]
// Chemin SVG qui passe par les points d'ELK, coins légèrement arrondis.
function roundedPath(points, r = 6) {
  if (points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i - 1], c = points[i], n = points[i + 1];
    const d1 = Math.min(r, Math.hypot(c.x - p.x, c.y - p.y) / 2), d2 = Math.min(r, Math.hypot(n.x - c.x, n.y - c.y) / 2);
    const a = { x: c.x - Math.sign(c.x - p.x) * d1, y: c.y - Math.sign(c.y - p.y) * d1 };
    const b = { x: c.x + Math.sign(n.x - c.x) * d2, y: c.y + Math.sign(n.y - c.y) * d2 };
    d += ` L ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`;
  }
  const last = points[points.length - 1];
  return d + ` L ${last.x} ${last.y}`;
}

// [[midPoint]]
// Milieu du plus long tronçon (là où poser le texte d'une flèche qu'ELK n'a pas placé).
function midPoint(points) {
  let best = { len: -1, x: points[0].x, y: points[0].y };
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], c = points[i], len = Math.hypot(c.x - p.x, c.y - p.y);
    if (len > best.len) best = { len, x: (p.x + c.x) / 2, y: (p.y + c.y) / 2 };
  }
  return best;
}

// [[ElkEdge]]
export function ElkEdge({ id, data, selected, markerEnd }) {
  const path = roundedPath(data.points);
  const l = data.label;
  // Centre du texte donné par ELK, ou milieu de la flèche s'il n'y en a pas.
  const c = l ? { x: l.x + l.w / 2, y: l.y + l.h / 2 } : midPoint(data.points);
  return <>
    <BaseEdge id={id} path={path} markerEnd={markerEnd} interactionWidth={18}
      style={{ stroke: selected ? 'var(--primary)' : 'var(--muted-foreground)', strokeWidth: selected ? 2 : 1.25 }} />
    {data.text && (
      <EdgeLabelRenderer>
        <div className="nodrag nopan pointer-events-auto absolute flex items-center gap-1"
          style={{ transform: `translate(-50%, -50%) translate(${c.x}px, ${c.y}px)` }}>
          {/* Le texte de la flèche est le bouton : cliquer dessus montre comment les deux blocs communiquent. */}
          <button type="button" data-edge={data.index} disabled={!data.how} title={data.how ? 'Comment ils communiquent' : undefined}
            className={cn('rounded bg-background/90 px-1 text-[11px] leading-4',
              selected ? 'text-primary underline' : 'text-muted-foreground',
              data.how && 'hover:text-primary hover:underline')}>
            {data.text}
          </button>
        </div>
      </EdgeLabelRenderer>
    )}
  </>;
}

export const edgeTypes = { elk: ElkEdge };
