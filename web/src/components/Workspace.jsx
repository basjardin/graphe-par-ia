// Espace de travail façon VS Code : explorateur | onglets (organigramme + fichiers ouverts) | détails.
import { useEffect, useMemo, useState } from 'react';
import { Network, FileCode, X } from 'lucide-react';
import { hasChild, markRead } from '@core/model.js';
import { filesOf } from '@core/files.js';
import { readKeys } from '@core/review.js';
import { baseName } from '@core/util.js';
import { api } from '@/lib/api.js';
import { fileOfView, locate, nodeOf } from '@/lib/view.js';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Canvas } from '@/graph/Canvas.jsx';
import { TopBar } from './TopBar.jsx';
import { Explorer } from './Explorer.jsx';
import { Details } from './Details.jsx';
import { CodeView } from './CodeView.jsx';
import { cn } from '@/lib/utils';

// [[Tab]]
function Tab({ active, onClick, onClose, icon: Icon, children, title }) {
  return (
    <div className={cn('group flex h-full max-w-56 items-center gap-1.5 border-r px-3 text-[13px]', active ? 'bg-background text-foreground' : 'text-muted-foreground hover:bg-accent/50')}>
      <button type="button" onClick={onClick} title={title} className="flex min-w-0 items-center gap-1.5"><Icon className="size-3.5 shrink-0" /><span className="truncate">{children}</span></button>
      {onClose && <button type="button" aria-label="Fermer" onClick={onClose} className="rounded p-0.5 opacity-60 hover:bg-accent hover:opacity-100"><X className="size-3" /></button>}
    </div>
  );
}

// [[Workspace]]
export function Workspace({ project, changed, onHome, reload }) {
  const [trail, setTrail] = useState([project.root]);
  const [selected, setSelected] = useState(null);
  const [edgeIdx, setEdgeIdx] = useState(null);
  const [tabs, setTabs] = useState([]);           // fichiers ouverts : [{ path, key }]
  const [active, setActive] = useState('chart');  // 'chart' ou le chemin d'un onglet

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
  const onAct = act => {
    const n = lvl.nodes[selected];
    if (act === 'zoom') open(selected);
    else if (act === 'code' && n.path) openTab(n.path, `${lid}:${selected}`);
    else if (act === 'read') markReadKey(`${lid}:${selected}`);
  };
  const tab = tabs.find(t => t.path === active);

  return (
    <div className="flex h-full flex-col">
      <TopBar project={project} trail={trail} onHome={onHome} onCrumb={i => goLevel(trail.slice(0, i + 1))} />
      {project.errors.length > 0 && (
        <div id="errors" role="alert" className="max-h-24 overflow-auto border-b border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
          {project.errors.map(e => <div key={e}>{e}</div>)}
        </div>
      )}
      <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
        <ResizablePanel defaultSize="20" minSize="12">
          <Explorer project={project} lid={lid} selectedFiles={selectedFiles} version={changed.n} onFile={showFile} />
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel defaultSize="58" minSize="30">
          <div className="flex h-full flex-col">
            {/* Onglets : l'organigramme de la vue, puis un onglet par fichier ouvert. */}
            <div className="flex h-9 shrink-0 items-stretch border-b bg-sidebar">
              <Tab active={active === 'chart'} onClick={() => setActive('chart')} icon={Network}>Organigramme</Tab>
              {tabs.map(t => <Tab key={t.path} active={active === t.path} onClick={() => setActive(t.path)} onClose={() => closeTab(t.path)} icon={FileCode} title={t.path}>{baseName(t.path)}</Tab>)}
              {viewFile && (
                <ToggleGroup id="mode" type="single" size="sm" variant="outline" className="my-auto ml-auto mr-2"
                  value={active === viewFile.path ? 'code' : 'chart'}
                  onValueChange={v => v === 'code' ? openTab(viewFile.path, viewFile.key) : v === 'chart' && setActive('chart')}>
                  <ToggleGroupItem value="chart" data-mode="chart" className="px-2.5 text-xs">Organigramme</ToggleGroupItem>
                  <ToggleGroupItem value="code" data-mode="code" className="px-2.5 text-xs">Code</ToggleGroupItem>
                </ToggleGroup>
              )}
            </div>
            <div className="relative min-h-0 flex-1">
              <div className={cn('absolute inset-0', active !== 'chart' && 'invisible')}>
                {lvl && <Canvas lid={lid} lvl={lvl} version={changed.n} selected={selected} selectedEdge={edgeIdx}
                  onSelect={select} onSelectEdge={i => { setSelected(null); setEdgeIdx(i); }} onOpen={open} />}
              </div>
              {tab && <div className="absolute inset-0 bg-background">
                <CodeView path={tab.path} node={nodeOf(tab.key)} version={changed.files.includes(tab.path) ? changed.n : 0}
                  onOpenPath={p => openTab(p)} onRead={() => markReadKey(tab.key)} />
              </div>}
            </div>
          </div>
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel defaultSize="22" minSize="14">
          <Details lid={lid} lvl={lvl} selected={selected} edge={edge} onAct={onAct} onFile={p => openTab(p)} />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
