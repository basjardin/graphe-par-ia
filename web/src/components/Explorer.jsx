// Explorateur de fichiers (colonne de gauche, comme VS Code) : dossiers repliables, fichiers reliés à leur bloc.
import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, File } from 'lucide-react';
import { state } from '@core/state.js';
import { stateOf } from '@core/model.js';
import { levelsUnder } from '@core/files.js';
import { coverage, undescribedDirs } from '@core/advice.js';
import { buildTree, sortedChildren, blockOf, dirStats, ancestors } from '@core/explorer.js';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

// [[useOpenDirs]]
// Dossiers ouverts, gardés dans le navigateur pour chaque projet ; par défaut le premier niveau.
function useOpenDirs(dir, tree) {
  const key = 'docia-open:' + dir;
  const [open, setOpen] = useState(() => new Set());
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      setOpen(new Set(Array.isArray(saved) ? saved : [...tree.dirs.keys()]));
    } catch { setOpen(new Set([...tree.dirs.keys()])); }
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const update = next => { setOpen(next); try { localStorage.setItem(key, JSON.stringify([...next])); } catch { /* stockage indisponible */ } };
  return [open, update];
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
export function Explorer({ project, lid, selectedFiles, version, onFile }) {
  const tree = useMemo(() => buildTree(state.RAW_FILES), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useOpenDirs(project.dir, tree);
  const here = useMemo(() => new Set(lid && state.LEVELS[lid] ? levelsUnder(lid) : []), [lid, version]);
  const toggle = p => { const n = new Set(open); n.has(p) ? n.delete(p) : n.add(p); setOpen(n); };

  // Les fichiers du bloc sélectionné sont rendus visibles : on ouvre leurs dossiers.
  useEffect(() => {
    const need = [...selectedFiles].flatMap(ancestors).filter(d => !open.has(d));
    if (need.length) setOpen(new Set([...open, ...need]));
  }, [selectedFiles]); // eslint-disable-line react-hooks/exhaustive-deps

  const info = p => {
    const at = blockOf(p);
    const n = at && state.LEVELS[at.split(':')[0]]?.nodes[at.split(':')[1]];
    return { lost: !at, away: !at || !here.has(at.split(':')[0]), state: n ? stateOf(n) : null, on: selectedFiles.has(p) };
  };
  const s = dirStats(tree);
  const lost = state.RAW_FILES.filter(f => !blockOf(f.p)).length;
  const todo = useMemo(() => undescribedDirs(state.RAW_FILES), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  const left = coverage(state.RAW_FILES, 8);

  return (
    <div id="tree" className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="border-b px-3 py-2">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Explorateur</div>
        <div className="truncate text-sm font-medium">{project.name}</div>
        <div className="text-xs text-muted-foreground">{s.count} fichiers · {s.lines} lignes</div>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <ul className="p-1.5"><Rows dir={tree} depth={0} open={open} toggle={toggle} info={info} onFile={onFile} todo={todo} /></ul>
      </ScrollArea>
      <div className="border-t px-3 py-2 text-xs text-muted-foreground">
        {lost > 0 && <div className="font-medium text-amber-600 dark:text-amber-400">{lost} fichier(s) pas encore sur la carte (en orange).</div>}
        {todo.size > 0 && <div className="font-medium text-amber-600 dark:text-amber-400">{todo.size} dossier(s) à décrire (en orange).</div>}
        {left.length
          ? <div className="tcover" title={left.join('\n')}><b className="text-amber-600 dark:text-amber-400">Carte incomplète : {left.length} point(s).</b> Survoler pour le détail.</div>
          : <div className="tcover">Chaque fichier et dossier est décrit.</div>}
      </div>
    </div>
  );
}
