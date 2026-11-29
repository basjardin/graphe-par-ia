// Schéma d'une vue (React Flow) : zoom, déplacement, clic = sélectionner, double-clic = ouvrir.
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { Background, Controls, ReactFlow, ReactFlowProvider, getNodesBounds, useReactFlow } from '@xyflow/react';
import type { Project } from '../../src/core/format';
import { buildFlow, type BlockNode, type FlowEdge, type ZoneNode } from './flow';
import { nodeTypes } from './nodes';
import { edgeTypes } from './Edge';

export interface CanvasProps {
  project: Project;
  view: string;
  selected: string | null;
  selectedEdge: number | null;
  focus: Set<string>;
  onSelect: (id: string | null) => void;
  onSelectEdge: (index: number) => void;
  onOpen: (id: string) => void;
}

interface Flow { nodes: (BlockNode | ZoneNode)[]; edges: FlowEdge[]; view: string | null }

function Inner({ project, view, selected, selectedEdge, focus, onSelect, onSelectEdge, onOpen }: CanvasProps) {
  const [flow, setFlow] = useState<Flow>({ nodes: [], edges: [], view: null });

  // Mise en page à chaque vue ou rechargement (ELK travaille en arrière-plan).
  useEffect(() => {
    let alive = true;
    void buildFlow(project, view).then(f => { if (alive) setFlow({ ...f, view }); });
    return () => { alive = false; };
  }, [project, view]);

  // Recadrage quand la vue change (pas à chaque rechargement en direct).
  // Cadrage lisible : toute la largeur si possible, sans descendre sous un texte lisible ; on commence en haut.
  const { setViewport } = useReactFlow();
  const box = useRef<HTMLDivElement>(null);
  const fitted = useRef<string | null>(null);
  useEffect(() => {
    if (!flow.view || !box.current || fitted.current === flow.view) return;
    fitted.current = flow.view;
    const b = getNodesBounds(flow.nodes);
    const w = box.current.clientWidth, h = box.current.clientHeight;
    const zoom = Math.max(0.8, Math.min(1.1, (w - 40) / b.width, b.height > h ? 1.1 : (h - 40) / b.height));
    void setViewport({ x: Math.max(20, (w - b.width * zoom) / 2) - b.x * zoom, y: 20 - b.y * zoom, zoom });
  }, [flow.view, flow.nodes, setViewport]);

  const nodes = useMemo(() => flow.nodes.map(n => n.type === 'block'
    ? { ...n, selected: n.id === selected, data: { ...n.data, focus: focus.has(n.id) } }
    : n), [flow.nodes, selected, focus]);
  const edges = useMemo(() => flow.edges.map(e => ({ ...e, selected: e.data?.index === selectedEdge })), [flow.edges, selectedEdge]);

  // Texte d'une flèche : montre comment les deux blocs communiquent.
  const onClick = (e: MouseEvent): void => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-edge]');
    if (b?.dataset.edge) { e.stopPropagation(); onSelectEdge(Number(b.dataset.edge)); }
  };

  return (
    <div className="canvas" ref={box} onClick={onClick}>
      <ReactFlow key={flow.view} nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
        zoomOnDoubleClick={false} nodesDraggable={false} nodesConnectable={false} elementsSelectable minZoom={0.15} maxZoom={3}
        onNodeClick={(_, n) => onSelect(n.type === 'block' ? n.id : null)}
        onNodeDoubleClick={(_, n) => { if (n.type === 'block') onOpen(n.id); }}
        onEdgeClick={(_, e) => { if (e.data?.link.how) onSelectEdge(e.data.index); }}
        onPaneClick={() => onSelect(null)}
        proOptions={{ hideAttribution: true }}>
        <Background gap={24} size={1} />
        <Controls showInteractive={false} position="bottom-left" />
      </ReactFlow>
    </div>
  );
}

export function Canvas(props: CanvasProps) {
  return <ReactFlowProvider><Inner {...props} /></ReactFlowProvider>;
}
