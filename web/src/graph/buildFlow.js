// Vue .docia -> blocs et flèches React Flow.
// Vues d'ensemble (« graph ») : mise en page ELK. Vues de détail : positions calculées par core/layout.
import { MarkerType } from '@xyflow/react';
import { kindOf, stateOf, hasChild, nw, nh } from '@core/model.js';
import { filesOf, fileSub } from '@core/files.js';
import { isWide } from '@core/layout/index.js';
import { layoutGraphElk } from './elkLayout.js';

// [[blockData]]
// Ce que dessine un bloc : titre, sous-titre, type, état, lignes de code.
function blockData(lid, id, n, overview) {
  const kind = kindOf(n);
  const fsub = overview && kind !== 'ext' ? fileSub(filesOf(lid, id)) : null;
  return { id, title: n.t, sub: fsub ? fsub.s : n.s || '', mono: !!fsub, lines: fsub ? fsub.lc : '',
    kind, state: stateOf(n), group: hasChild(n), shape: n.shape, side: n.side };
}

// [[overviewFlow]]
// Vue « graph » : ELK place blocs, zones et flèches.
async function overviewFlow(lid, lvl) {
  const { blocks, zones, edges } = await layoutGraphElk(lvl);
  const nodes = [
    ...zones.map(z => ({ id: z.id, type: 'zone', position: { x: z.x, y: z.y }, data: { label: z.label },
      width: z.w, height: z.h, selectable: false, draggable: false, zIndex: -1 })),
    ...blocks.map(b => ({ id: b.id, type: 'block', position: { x: b.x, y: b.y }, data: blockData(lid, b.id, lvl.nodes[b.id], true),
      style: { width: b.w, height: b.h } })),
  ];
  const flowEdges = edges.map(e => ({ id: e.id, source: e.from, target: e.to, type: 'elk', data: e,
    markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: 'var(--muted-foreground)' } }));
  return { nodes, edges: flowEdges };
}

// [[detailFlow]]
// Vue de détail (ou ancienne vue à positions écrites) : blocs aux positions de core, traits dessinés en fond.
function detailFlow(lid, lvl) {
  const wide = isWide(lvl);
  const nodes = Object.entries(lvl.nodes).map(([id, n]) => {
    const base = { id, position: { x: n.x, y: n.y }, style: { width: nw(n), height: nh(n) } };
    if (n.row) return { ...base, type: 'row', data: { ...blockData(lid, id, n, false), row: n.row, odd: n.odd, cols: lvl.cols } };
    return { ...base, type: wide ? 'wide' : 'block', data: blockData(lid, id, n, !wide) };
  });
  // Fond : traits, titres, en-tête de tableau, zones écrites à la main.
  const lines = lvl.edges || [], heads = lvl.heads || [];
  const xs = [...lines.flatMap(e => [e.x1, e.x2]), ...heads.map(h => h.x), 0];
  const ys = [...lines.flatMap(e => [e.y1, e.y2]), ...heads.map(h => h.y - 14), 0];
  const ox = Math.min(...xs) - 20, oy = Math.min(...ys) - 20;
  const w = Math.max(...xs, lvl.tableW || 0) - ox + 400, h = Math.max(...ys) - oy + 60;
  const thead = lvl.layout === 'table' ? { y: lvl.tableY, w: lvl.tableW, cols: lvl.cols } : null;
  nodes.unshift({ id: '__fond', type: 'backdrop', position: { x: ox, y: oy }, data: { w, h, ox, oy, lines, heads, thead },
    selectable: false, draggable: false, zIndex: -1 });
  for (const [i, z] of (lvl.zones || []).entries()) {
    if (z.x === undefined) continue;
    nodes.unshift({ id: 'zone' + i, type: 'zone', position: { x: z.x, y: z.y }, data: { label: z.label },
      width: z.w, height: z.h, selectable: false, draggable: false, zIndex: -2 });
  }
  return { nodes, edges: [] };
}

// [[buildFlow]]
export async function buildFlow(lid, lvl) {
  return lvl.layout === 'graph' ? overviewFlow(lid, lvl) : detailFlow(lid, lvl);
}
