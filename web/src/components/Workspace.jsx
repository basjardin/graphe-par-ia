// Espace de travail façon VS Code : barre d'icônes | explorateur | onglets et vue | détails, barre d'état en bas.
import { useEffect, useMemo, useState } from 'react';
import { hasChild, markRead } from '@core/model.js';
import { filesOf } from '@core/files.js';
import { readKeys } from '@core/review.js';
import { api } from '@/lib/api.js';
import { fileOfView, locate, nodeOf } from '@/lib/view.js';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { Canvas } from '@/graph/Canvas.jsx';
import { ActivityBar } from './ActivityBar.jsx';
import { StatusBar } from './StatusBar.jsx';
import { Explorer } from './Explorer.jsx';
import { Details } from './Details.jsx';
import { CodeView } from './CodeView.jsx';
import { Editor } from './Editor.jsx';

// [[Workspace]]
export function Workspace({ project, changed, onHome, reload }) {
  const [trail, setTrail] = useState([project.root]);
  const [selected, setSelected] = useState(null);
  const [edgeIdx, setEdgeIdx] = useState(null);
  const [tabs, setTabs] = useState([]);           // fichiers ouverts : [{ path, key }]
  const [active, setActive] = useState('chart');  // 'chart' ou le chemin d'un onglet
  const [side, setSide] = useState(true);         // explorateur visible
  const [panel, setPanel] = useState(true);       // panneau de détails visible
  const [asking, setAsking] = useState(false);    // demande « refaire la carte » en cours

  // Rechargement : la vue ouverte est gardée si elle existe encore.
  useEffect(() => {
    const kept = trail.filter(id => project.levels[id]);
    if (kept.length !== trail.length) setTrail(kept.length ? kept : [project.root]);
    if (selected && !project.levels[kept[kept.length - 1]]?.nodes[selected]) setSelected(null);
  }, [project]); // eslint-disable-line react-hooks/exhaustive-deps

  const lid = trail[trail.length - 1], lvl = project.levels[lid];
  const viewFile = useMemo(() => fileOfView(lid), [lid, project]);
  const edge = edgeIdx !== null && lvl?.edges?.[edgeIdx]?.how ? lvl.edges[edgeIdx] : null;
  const selectedFiles = useMemo(() => new Set(selected && lvl?.nodes[selected] ? filesOf(lid, selected).filter(f => !f.count).map(f => f.p) : []), [selected, lid, project]);
  const activePath = active === 'chart' ? null : active;

  // Ouvre (ou montre) l'onglet d'un fichier.
  const openTab = (path, key = null) => {
    setTabs(t => t.some(x => x.path === path) ? t.map(x => x.path === path ? { path, key: key ?? x.key } : x) : [...t, { path, key }]);
    setActive(path);
  };
  const closeTab = path => {
    setTabs(t => t.filter(x => x.path !== path));
    if (active === path) setActive('chart');
  };
  const select = id => { setSelected(id); setEdgeIdx(null); };
  const goLevel = next => { setTrail(next); setSelected(null); setEdgeIdx(null); setActive('chart'); };
  // Double-clic : entre dans la vue du bloc, sinon ouvre son code.
  const open = id => {
    const n = lvl.nodes[id];
    if (!n || n.state === 'ext') return;
    if (hasChild(n)) goLevel([...trail, n.child]);
    else if (n.path) openTab(n.path, `${lid}:${id}`);
  };
  // Fichier choisi dans l'explorateur : son bloc sur la carte, sinon son code.
  const showFile = path => {
    const at = locate(path);
    if (!at) return openTab(path);
    setTrail(at.trail); setSelected(at.id); setEdgeIdx(null); setActive('chart');
  };
  const markReadKey = key => {
    const n = nodeOf(key);
    if (!n) return;
    const [l, i] = key.split(':');
    api.review(readKeys(l, i), 'ok').catch(() => {});
    markRead(n); reload();
  };
  // Refait la carte : Claude repart du projet ouvert, le bandeau d'avancement prend la suite.
  const rebuild = async () => {
    setAsking(true);
    try { await api.open(project.dir, true); } catch { /* erreur montrée par le bandeau rouge */ }
    setAsking(false);
    reload();
  };
  const onAct = act => {
    const n = lvl.nodes[selected];
    if (act === 'zoom') open(selected);
    else if (act === 'code' && n.path) openTab(n.path, `${lid}:${selected}`);
    else if (act === 'read') markReadKey(`${lid}:${selected}`);
  };
  const tab = tabs.find(t => t.path === active);

  return (
    <div className="flex h-full flex-col">
      {project.errors.length > 0 && (
        <div id="errors" role="alert" className="max-h-24 overflow-auto border-b border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
          {project.errors.map(e => <div key={e}>{e}</div>)}
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <ActivityBar side={side} onSide={() => setSide(v => !v)} onHome={onHome} />
        <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
          {side && <>
            <ResizablePanel defaultSize="20" minSize="12">
              <Explorer key={project.dir} project={project} lid={lid} selectedFiles={selectedFiles} activePath={activePath}
                version={changed.n} onFile={showFile} onRebuild={rebuild} building={asking || !!project.building} />
            </ResizablePanel>
            <ResizableHandle />
          </>}
          <ResizablePanel defaultSize="58" minSize="30">
            <Editor project={project} trail={trail} tabs={tabs} active={active} viewFile={viewFile}
              panel={panel} onPanel={() => setPanel(v => !v)}
              onCrumb={i => goLevel(trail.slice(0, i + 1))} onTab={setActive} onClose={closeTab} onOpenTab={openTab}
              chart={lvl && <Canvas lid={lid} lvl={lvl} version={changed.n} selected={selected} selectedEdge={edgeIdx}
                onSelect={select} onSelectEdge={i => { setSelected(null); setEdgeIdx(i); }} onOpen={open} />}
              code={tab && <CodeView path={tab.path} node={nodeOf(tab.key)} version={changed.files.includes(tab.path) ? changed.n : 0}
                onOpenPath={p => openTab(p)} onRead={() => markReadKey(tab.key)} />} />
          </ResizablePanel>
          {panel && <>
            <ResizableHandle />
            <ResizablePanel defaultSize="22" minSize="14">
              <Details lid={lid} lvl={lvl} selected={selected} edge={edge} onAct={onAct} onFile={p => openTab(p)} />
            </ResizablePanel>
          </>}
        </ResizablePanelGroup>
      </div>
      <StatusBar project={project} version={changed.n} />
    </div>
  );
}
