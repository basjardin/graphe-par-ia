// Panneau Schéma : reçoit le projet de l'extension, affiche une vue, le détail du bloc choisi.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Project } from '../src/core/format';
import type { Snapshot } from '../src/core/messages';
import { ownersOf, sectionsOf } from '../src/core/files';
import { nodeKey, ownState, todoList, trailTo } from '../src/core/model';
import { Canvas } from './graph/Canvas';
import { BlockDetails, LinkDetails } from './Details';
import { TestsSection } from './TestsSection';
import { Banners, TopBar } from './TopBar';
import { onMessage, post } from './vscode';

export function App() {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [trail, setTrail] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [edge, setEdge] = useState<number | null>(null);
  const [focusFile, setFocusFile] = useState<string | null>(null);
  const projectRef = useRef<Project | null>(null);
  const pending = useRef<{ view: string; id: string } | null>(null);

  // Messages de l'extension.
  useEffect(() => {
    const off = onMessage(msg => {
      // « reveal » : montre un bloc ; attend le projet s'il n'est pas encore arrivé.
      const reveal = (p: Project, r: { view: string; id: string }): void => {
        setTrail(trailTo(p, r.view)); setSelected(r.id); setEdge(null); pending.current = null;
      };
      if (msg.type === 'snapshot') {
        setSnap(msg.snapshot);
        projectRef.current = msg.snapshot.project;
        if (msg.snapshot.project && pending.current) reveal(msg.snapshot.project, pending.current);
      }
      if (msg.type === 'focus') setFocusFile(msg.file);
      if (msg.type === 'reveal') {
        if (projectRef.current) reveal(projectRef.current, msg);
        else pending.current = msg;
      }
    });
    post({ type: 'ready' });
    return off;
  }, []);

  const project = snap?.project ?? null;

  // Fil des vues ouvertes ; retour à la vue de départ si une vue du fil a disparu.
  const shown = project && trail.length && trail.every(t => project.views[t]) ? trail : project ? [project.root] : [];
  const view = shown[shown.length - 1] ?? '';

  const focus = useMemo(() => {
    if (!project || !focusFile) return new Set<string>();
    return new Set([...ownersOf(project, focusFile), ...sectionsOf(project, focusFile)].filter(o => o.view === view).map(o => o.id));
  }, [project, focusFile, view]);

  if (!snap) return <div className="empty"><p>Chargement…</p></div>;
  if (!project || !project.views[view]) {
    return (
      <div className="empty">
        <Banners building={snap.building} errors={snap.errors} />
        <p>{snap.building ? 'L’IA construit le schéma, il apparaît ici dès qu’il est prêt.' : 'Pas encore de schéma pour ce projet.'}</p>
        {!snap.building && <button type="button" onClick={() => post({ type: 'createMap' })}>Créer le schéma</button>}
      </div>
    );
  }

  const v = project.views[view];
  const node = selected ? v?.nodes[selected] : undefined;
  const link = edge !== null ? v?.links?.filter(l => l.from in v.nodes && l.to in v.nodes && l.from !== l.to)[edge] : undefined;
  const openBlock = (id: string): void => {
    const n = v?.nodes[id];
    if (n?.child && project.views[n.child]) { setTrail([...shown, n.child]); setSelected(null); setEdge(null); }
    else if (n?.path) post({ type: 'open', view, id });
  };

  return (
    <div className="app">
      <TopBar project={project} trail={shown} todo={todoList(project).length} busy={!!snap.building} onFix={() => post({ type: 'fixMap' })}
        onTrail={i => { setTrail(shown.slice(0, i + 1)); setSelected(null); setEdge(null); }} />
      <Banners building={snap.building} errors={snap.errors} />
      <div className="main">
        <Canvas project={project} view={view} selected={selected} selectedEdge={edge} focus={focus}
          onSelect={id => { setSelected(id); setEdge(null); }} onSelectEdge={i => { setEdge(i); setSelected(null); }} onOpen={openBlock} />
        {node && selected && (
          <BlockDetails node={node} state={ownState(project, view, selected)} note={project.review.nodes[nodeKey(view, selected)]}
            tests={<TestsSection project={project} view={view} id={selected} onRun={() => post({ type: 'runTests', view, id: selected })} />}
            onOpenCode={() => post({ type: 'open', view, id: selected })} onOpenView={() => openBlock(selected)}
            onRead={() => post({ type: 'markRead', view, id: selected })} onAsk={() => post({ type: 'ask', view, id: selected })}
            onCreateTests={() => post({ type: 'createTests', view, id: selected })}
            onClose={() => setSelected(null)} />
        )}
        {link && <LinkDetails link={link} from={v?.nodes[link.from]?.t ?? link.from} to={v?.nodes[link.to]?.t ?? link.to} onClose={() => setEdge(null)} />}
      </div>
    </div>
  );
}
