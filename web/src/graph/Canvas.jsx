// Schéma de la vue courante (React Flow) : zoom, déplacement, clic = sélectionner, double-clic = ouvrir.
import { useEffect, useMemo, useState } from 'react';
import { ReactFlow, Background, Controls, MiniMap, ReactFlowProvider, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { nodeTypes } from './nodes.jsx';
import { edgeTypes } from './ElkEdge.jsx';
import { buildFlow } from './buildFlow.js';

// [[FlowInner]]
function FlowInner({ lid, lvl, version, selected, selectedEdge, onSelect, onSelectEdge, onOpen }) {
  const [flow, setFlow] = useState({ nodes: [], edges: [], lid: null });
  
  // Mise en page à chaque vue ou rechargement (ELK travaille en arrière-plan).
  useEffect(() => {
    let alive = true;
    buildFlow(lid, lvl).then(f => { if (alive) setFlow({ ...f, lid }); });
    return () => { alive = false; };
  }, [lid, lvl, version]);

  // Recadrage à chaque changement de vue (pas à chaque rechargement en direct), une fois les blocs mesurés.
  const { fitView } = useReactFlow();
  useEffect(() => {
    if (!flow.lid) return;
    const t = setTimeout(() => fitView({ padding: 0.1, maxZoom: 1.2 }), 250);
    return () => clearTimeout(t);
  }, [flow.lid]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sélection venue de l'app (panneau, explorateur) appliquée aux blocs et flèches.
  const nodes = useMemo(() => flow.nodes.map(n => ({ ...n, selected: n.id === selected })), [flow.nodes, selected]);
  const edges = useMemo(() => flow.edges.map(e => ({ ...e, selected: e.data?.index === selectedEdge })), [flow.edges, selectedEdge]);

  return (
    <div id="canvas" className="h-full w-full" onClick={e => {
      // Pastille « i » d'une flèche : comment les deux blocs communiquent.
      const b = e.target.closest('[data-edge]');
      if (b) { e.stopPropagation(); onSelectEdge(+b.dataset.edge); }
    }}>
      <ReactFlow key={flow.lid} nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
        zoomOnDoubleClick={false} nodesDraggable={false} nodesConnectable={false} elementsSelectable minZoom={0.15} maxZoom={3}
        onNodeClick={(_, n) => onSelect(n.type === 'zone' || n.type === 'backdrop' ? null : n.id)}
        onNodeDoubleClick={(_, n) => n.type !== 'zone' && n.type !== 'backdrop' && onOpen(n.id)}
        onEdgeClick={(_, e) => e.data?.how && onSelectEdge(e.data.index)}
        onPaneClick={() => onSelect(null)}
        proOptions={{ hideAttribution: true }} colorMode="system">
        <Background gap={24} size={1} />
        <Controls showInteractive={false} position="bottom-left" />
        <MiniMap pannable zoomable position="bottom-right" className="!bg-card" />
      </ReactFlow>
    </div>
  );
}

// [[Canvas]]
export function Canvas(props) {
  return <ReactFlowProvider><FlowInner {...props} /></ReactFlowProvider>;
}
