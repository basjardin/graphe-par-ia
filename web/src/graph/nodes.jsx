// Types de blocs dessinés par React Flow : bloc de vue d'ensemble, zone, bloc de détail, ligne de tableau, fond.
import { Handle, Position } from '@xyflow/react';
import { File, Folder, Rows3, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

const KIND_ICON = { file: File, folder: Folder, part: Rows3, ext: ExternalLink };

// Couleurs selon l'état de relecture (mêmes repères que la légende).
export const STATE_CLASS = {
  ok: 'border-border bg-card',
  warn: 'border-amber-500 bg-amber-500/15',
  bad: 'border-red-500 bg-red-500/15',
  ext: 'border-dashed border-muted-foreground/50 bg-muted/40',
};

// Poignées invisibles : React Flow en a besoin pour accrocher les flèches.
function Handles() {
  return <>
    <Handle type="target" position={Position.Left} className="!opacity-0 !pointer-events-none" />
    <Handle type="source" position={Position.Right} className="!opacity-0 !pointer-events-none" />
  </>;
}

// [[BlockNode]]
// Bloc d'une vue d'ensemble : titre, sous-titre (fichier ou nombre de fichiers), lignes de code.
export function BlockNode({ data, selected }) {
  const Icon = KIND_ICON[data.kind] || File;
  return (
    <div data-node={data.id} data-state={data.state} className={cn('docia-node h-full w-full rounded-lg border px-3 py-2 shadow-sm transition-colors',
      STATE_CLASS[data.state], data.group && 'border-2', selected && 'ring-2 ring-primary')}>
      <Handles />
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
        {data.kind !== 'ext' && <Icon className="size-3 shrink-0" />}
        <span className="ml-auto tabular-nums">{data.lines}</span>
      </div>
      <div className="truncate text-sm font-medium leading-tight" title={data.title}>{data.title}</div>
      <div className={cn('truncate text-[11px] text-muted-foreground', data.mono && 'font-mono')} title={data.sub}>{data.sub}</div>
    </div>
  );
}

// [[ZoneNode]]
// Zone de fond (un groupe de blocs), avec son titre en haut à gauche.
export function ZoneNode({ data }) {
  return (
    <div className="h-full w-full rounded-xl border border-dashed border-border bg-muted/20">
      <div className="px-4 pt-2.5 text-xs font-medium text-muted-foreground">{data.label}</div>
    </div>
  );
}

// [[WideNode]]
// Bloc d'une vue de détail (organigramme) : titre lisible + code court ; condition en hexagone.
export function WideNode({ data, selected }) {
  const Icon = KIND_ICON[data.kind] || Rows3;
  const shape = data.shape === 'cond' ? 'docia-cond' : data.shape === 'start' || data.shape === 'end' ? 'rounded-full' : 'rounded-md';
  return (
    <div data-node={data.id} data-state={data.state} className={cn('docia-node flex h-full w-full items-center gap-2 border px-4 shadow-sm', shape,
      STATE_CLASS[data.state], data.side && 'bg-muted/50', selected && 'ring-2 ring-primary')}>
      <Handles />
      {data.kind !== 'ext' && <Icon className="size-3.5 shrink-0 text-muted-foreground" />}
      <div className="min-w-0">
        <div className="truncate text-[13px] font-medium leading-tight">{data.title}</div>
        {data.sub && <div className="truncate font-mono text-[11px] text-muted-foreground">{data.sub}</div>}
      </div>
    </div>
  );
}

// [[RowNode]]
// Ligne d'un tableau de déclarations : une cellule par colonne.
export function RowNode({ data, selected }) {
  return (
    <div data-node={data.id} data-state={data.state} className={cn('docia-node flex h-full w-full items-center border-x border-b text-xs',
      data.odd ? 'bg-muted/40' : 'bg-card', STATE_CLASS[data.state] === STATE_CLASS.ok ? 'border-border' : STATE_CLASS[data.state],
      selected && 'ring-2 ring-primary')}>
      {data.cols.map(c => (
        <div key={c.k} style={{ width: c.w }} className={cn('truncate px-2.5', c.mono && 'font-mono', !data.row[c.k] && 'text-muted-foreground')}>
          {data.row[c.k] || '—'}
        </div>
      ))}
    </div>
  );
}

// [[BackdropNode]]
// Fond d'une vue de détail : traits du déroulé, titres de colonnes, en-tête de tableau (non cliquable).
export function BackdropNode({ data }) {
  const { w, h, ox, oy, lines, heads, thead } = data;
  return (
    <svg width={w} height={h} className="pointer-events-none overflow-visible text-muted-foreground">
      <defs>
        <marker id="docia-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M2 1L8 5L2 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      </defs>
      <g transform={`translate(${-ox} ${-oy})`}>
        {thead && <g>
          <rect x={0} y={thead.y} width={thead.w} height={30} className="fill-muted stroke-border" />
          {thead.cols.map(c => <text key={c.k} x={c.x + 10} y={thead.y + 19} className="fill-muted-foreground text-[11px] font-semibold">{c.label}</text>)}
        </g>}
        {lines.map((e, i) => (
          <g key={i}>
            <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="currentColor" strokeWidth={e.cls === 'seq' ? 1.5 : 1.2}
              strokeDasharray={e.cls === 'use' ? '3 3' : undefined} markerEnd={e.cls === 'flow' || e.cls === 'use' ? 'url(#docia-arrow)' : undefined} />
            {e.text && <text x={e.lx} y={e.ly} className="fill-muted-foreground text-[11px]" textAnchor={e.left ? 'start' : 'middle'}>{e.text}</text>}
          </g>
        ))}
        {heads.map((t, i) => <text key={i} x={t.x} y={t.y} className="fill-muted-foreground text-xs">{t.label}</text>)}
      </g>
    </svg>
  );
}

export const nodeTypes = { block: BlockNode, zone: ZoneNode, wide: WideNode, row: RowNode, backdrop: BackdropNode };
