// Barre du haut : retour aux projets, fil d'Ariane des vues, état de la construction, légende et compteur.
import { ChevronRight, LayoutGrid, Loader2 } from 'lucide-react';
import { countTodo } from '@core/model.js';
import { Separator } from '@/components/ui/separator';

function Dot({ className }) { return <i className={`inline-block size-2.5 rounded-sm border ${className}`} />; }

// [[TopBar]]
export function TopBar({ project, trail, onHome, onCrumb }) {
  const todo = countTodo();
  return (
    <header className="flex h-10 shrink-0 items-center gap-2 border-b bg-sidebar px-2 text-sm">
      <nav id="crumbs" aria-label="Chemin" className="flex min-w-0 items-center gap-1">
        <button type="button" data-home onClick={onHome} className="flex items-center gap-1.5 rounded px-2 py-1 text-muted-foreground hover:bg-accent hover:text-foreground">
          <LayoutGrid className="size-3.5" />Projets
        </button>
        <Separator orientation="vertical" className="!h-4" />
        {trail.map((id, i) => (
          <span key={id + i} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />}
            {i === trail.length - 1
              ? <span className="here truncate px-1 font-medium">{project.levels[id]?.title}</span>
              : <button type="button" data-crumb={i} onClick={() => onCrumb(i)} className="truncate rounded px-1 text-primary hover:underline">{project.levels[id]?.title}</button>}
          </span>
        ))}
      </nav>
      {project.building && (
        <div id="building" role="status" className="mx-auto flex items-center gap-2 rounded-full border bg-background px-3 py-0.5 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin text-primary" />Claude construit la carte… {project.building.step || ''}
        </div>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><Dot className="border-border bg-card" />Relu</span>
        <span className="flex items-center gap-1.5"><Dot className="border-amber-500 bg-amber-500/30" />À relire</span>
        <span className="flex items-center gap-1.5"><Dot className="border-red-500 bg-red-500/30" />Problème</span>
        <strong id="count" className="text-foreground">{todo === 0 ? 'Tout est relu' : `${todo} à relire`}</strong>
      </div>
    </header>
  );
}
