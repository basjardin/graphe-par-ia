// Explorateur de fichiers (colonne de gauche, comme VS Code) : dossiers repliables, fichiers reliés à leur bloc.
import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, ListCollapse, File, RefreshCw } from 'lucide-react';
import { state } from '@core/state.js';
import { stateOf } from '@core/model.js';
import { fileState } from '@core/review.js';
import { levelsUnder } from '@core/files.js';
import { undescribedDirs } from '@core/advice.js';
import { buildTree, sortedChildren, blockOf, dirStats, ancestors } from '@core/explorer.js';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

// [[useOpenDirs]]
// Dossiers ouverts, gardés dans le navigateur pour chaque projet ; tout fermé la première fois.
function useOpenDirs(dir) {
  const key = 'docia-open:v2:' + dir;
  const read = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      return new Set(Array.isArray(saved) ? saved : []);
    } catch { return new Set(); }
  };
  const [open, setOpen] = useState(read);
  const update = next => { setOpen(next); try { localStorage.setItem(key, JSON.stringify([...next])); } catch { /* stockage indisponible */ } };
  return [open, update];
}

// [[HeadButton]]
// Petit bouton d'en-tête de l'explorateur (refaire la carte, tout replier).
function HeadButton({ icon: Icon, label, onClick, id, spin }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" id={id} aria-label={label} onClick={onClick} disabled={spin}
          className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50">
          <Icon className={cn('size-3.5', spin && 'animate-spin')} />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

// [[Row]]
// Une ligne : dossier (repliable, dossiers à un seul sous-dossier regroupés) ou fichier (couleur selon son bloc).
function Rows({ dir, depth, open, toggle, info, onFile, todo }) {
  const { dirs, files } = sortedChildren(dir);
  const pad = { paddingLeft: 6 + depth * 12 };
  return <>
    {dirs.map(d0 => {
      let d = d0, name = d0.name;
      while (!d.files.length && d.dirs.size === 1) { d = [...d.dirs.values()][0]; name += '/' + d.name; }
      const isOpen = open.has(d.path);
      return (
        <li key={d.path}>
          <button type="button" data-dir={d.path} style={pad} title={d.path} aria-expanded={isOpen} onClick={() => toggle(d.path)}
            className="flex w-full items-center gap-1 rounded px-1 py-[3px] text-left text-[13px] hover:bg-accent">
            {isOpen ? <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" /> : <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />}
            <span className={cn('min-w-0 flex-1 truncate', todo.has(d.path) && 'italic text-amber-600 dark:text-amber-400')}
              title={todo.has(d.path) ? 'Dossier pas encore décrit sur la carte' : d.path}>{todo.has(d.path) && '? '}{name}</span>
            <span className="text-[10px] tabular-nums text-muted-foreground">{dirStats(d).count}</span>
          </button>
          {isOpen && <ul><Rows dir={d} depth={depth + 1} open={open} toggle={toggle} info={info} onFile={onFile} todo={todo} /></ul>}
        </li>
      );
    })}
    {files.map(f => {
      const i = info(f.path);
      return (
        <li key={f.path}>
          <button type="button" data-file={f.path} style={pad} onClick={() => onFile(f.path)} title={f.path}
            className={cn('flex w-full items-center gap-1.5 rounded px-1 py-[3px] pl-5 text-left text-[13px] hover:bg-accent',
              i.away && 'text-muted-foreground', i.on && 'bg-accent text-accent-foreground')}>
            <span className="w-2.5 shrink-0" />
            <File className="size-3.5 shrink-0 text-muted-foreground" />
            <span className={cn('min-w-0 flex-1 truncate', i.lost && 'italic text-amber-600 dark:text-amber-400',
              i.state === 'warn' && 'text-amber-600 dark:text-amber-400', i.state === 'bad' && 'text-red-600 dark:text-red-400')}>
              {i.lost && '? '}{f.name}
            </span>
            {(i.state === 'warn' || i.state === 'bad') && <span className={cn('size-1.5 rounded-full', i.state === 'warn' ? 'bg-amber-500' : 'bg-red-500')} />}
            <span className="text-[10px] tabular-nums text-muted-foreground">{f.n ? f.n : ''}</span>
          </button>
        </li>
      );
    })}
  </>;
}

// [[Explorer]]
export function Explorer({ project, lid, selectedFiles, activePath, version, onFile, onRebuild, building }) {
  const tree = useMemo(() => buildTree(state.RAW_FILES), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useOpenDirs(project.dir);
  const here = useMemo(() => new Set(lid && state.LEVELS[lid] ? levelsUnder(lid) : []), [lid, version]);
  const toggle = p => { const n = new Set(open); n.has(p) ? n.delete(p) : n.add(p); setOpen(n); };

  // Le bloc sélectionné et l'onglet ouvert sont rendus visibles : on ouvre leurs dossiers.
  useEffect(() => {
    const shown = activePath ? [...selectedFiles, activePath] : [...selectedFiles];
    const need = shown.flatMap(ancestors).filter(d => !open.has(d));
    if (need.length) setOpen(new Set([...open, ...need]));
  }, [selectedFiles, activePath]); // eslint-disable-line react-hooks/exhaustive-deps

  // Le fichier de l'onglet ouvert est amené dans la partie visible de la liste.
  useEffect(() => {
    if (!activePath || typeof document === 'undefined' || typeof CSS === 'undefined') return;
    const el = document.querySelector('[data-file="' + CSS.escape(activePath) + '"]');
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [activePath, open]);

  const info = p => {
    const at = blockOf(p);
    const n = at && state.LEVELS[at.split(':')[0]]?.nodes[at.split(':')[1]];
    return { lost: !at, away: !at || !here.has(at.split(':')[0]), state: n ? fileState(p, n, stateOf(n)) : null,
      on: selectedFiles.has(p) || p === activePath };
  };
  const s = dirStats(tree);
  const todo = useMemo(() => undescribedDirs(state.RAW_FILES), [version]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div id="tree" className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-9 shrink-0 items-center gap-0.5 pl-3 pr-1.5">
        <span className="flex-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Explorateur</span>
        <HeadButton id="btn-carte" icon={RefreshCw} label="Refaire la carte" onClick={onRebuild} spin={building} />
        <HeadButton id="btn-collapse" icon={ListCollapse} label="Tout replier" onClick={() => setOpen(new Set())} />
      </div>
      <div className="flex items-baseline gap-2 px-3 pb-1.5">
        <span className="truncate text-sm font-medium text-foreground">{project.name}</span>
        <span className="shrink-0 text-[11px] text-muted-foreground">{s.count} fichiers · {s.lines} l.</span>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <ul className="p-1.5"><Rows dir={tree} depth={0} open={open} toggle={toggle} info={info} onFile={onFile} todo={todo} /></ul>
      </ScrollArea>
    </div>
  );
}
