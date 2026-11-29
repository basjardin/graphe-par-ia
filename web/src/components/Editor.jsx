// Zone centrale façon VS Code : onglets, fil d'Ariane, puis l'organigramme ou le code du fichier ouvert.
import { Network, FileCode, PanelRight, X } from 'lucide-react';
import { baseName } from '@core/util.js';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { TopBar } from './TopBar.jsx';
import { cn } from '@/lib/utils';

// [[Tab]]
function Tab({ active, onClick, onClose, icon: Icon, children, title }) {
  return (
    <div className={cn('group flex h-full max-w-56 items-center gap-1.5 border-r px-3 text-[13px]',
      active ? 'border-t-2 border-t-primary bg-background text-foreground' : 'border-t-2 border-t-transparent text-muted-foreground hover:bg-accent/50')}>
      <button type="button" onClick={onClick} title={title} className="flex min-w-0 items-center gap-1.5">
        <Icon className="size-3.5 shrink-0" /><span className="truncate">{children}</span>
      </button>
      {onClose && <button type="button" aria-label="Fermer" onClick={onClose} className="rounded p-0.5 opacity-0 hover:bg-accent group-hover:opacity-70"><X className="size-3" /></button>}
    </div>
  );
}

// [[Editor]]
export function Editor({ project, trail, tabs, active, viewFile, onCrumb, onTab, onClose, onOpenTab, panel, onPanel, chart, code }) {
  return (
    <div className="flex h-full flex-col bg-background">
      {/* Onglets : l'organigramme de la vue, puis un onglet par fichier ouvert. */}
      <div className="flex h-9 shrink-0 items-stretch border-b bg-sidebar">
        <Tab active={active === 'chart'} onClick={() => onTab('chart')} icon={Network}>Organigramme</Tab>
        {tabs.map(t => (
          <Tab key={t.path} active={active === t.path} onClick={() => onTab(t.path)} onClose={() => onClose(t.path)}
            icon={FileCode} title={t.path}>{baseName(t.path)}</Tab>
        ))}
        {viewFile && (
          <ToggleGroup id="mode" type="single" size="sm" variant="outline" className="my-auto ml-auto mr-2"
            value={active === viewFile.path ? 'code' : 'chart'}
            onValueChange={v => v === 'code' ? onOpenTab(viewFile.path, viewFile.key) : v === 'chart' && onTab('chart')}>
            <ToggleGroupItem value="chart" data-mode="chart" className="px-2.5 text-xs">Organigramme</ToggleGroupItem>
            <ToggleGroupItem value="code" data-mode="code" className="px-2.5 text-xs">Code</ToggleGroupItem>
          </ToggleGroup>
        )}
        {/* Bouton des détails, collé au bord droit : du côté du panneau qu'il ouvre. */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" id="btn-panel" aria-label="Détails" aria-pressed={panel} onClick={onPanel}
              className={cn('my-auto mr-1.5 rounded p-1.5 hover:bg-accent', viewFile || 'ml-auto',
                panel ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
              <PanelRight className="size-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Détails</TooltipContent>
        </Tooltip>
      </div>
      <TopBar project={project} trail={trail} onCrumb={onCrumb} />
      {/* L'organigramme reste monté sous le code : revenir dessus garde le zoom et la position. */}
      <div className="relative min-h-0 flex-1">
        <div className={cn('absolute inset-0', active !== 'chart' && 'invisible')}>{chart}</div>
        {code && <div className="absolute inset-0 bg-background">{code}</div>}
      </div>
    </div>
  );
}
