// Barre d'icônes tout à gauche (comme VS Code) : montre ou cache l'explorateur, retour aux projets.
// Le bouton des détails est à droite, dans la barre d'onglets (Editor.jsx), du côté du panneau qu'il ouvre.
import { Files, LayoutGrid } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

// [[IconButton]]
function IconButton({ icon: Icon, label, active, onClick, id, ...rest }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" id={id} aria-label={label} aria-pressed={active} onClick={onClick} {...rest}
          className={cn('relative flex size-12 items-center justify-center text-muted-foreground hover:text-foreground',
            active && 'text-foreground before:absolute before:left-0 before:h-6 before:w-0.5 before:bg-primary')}>
          <Icon className="size-5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

// [[ActivityBar]]
export function ActivityBar({ side, onSide, onHome }) {
  return (
    <nav id="activity" aria-label="Barres latérales" className="flex w-12 shrink-0 flex-col items-center border-r bg-sidebar">
      <IconButton id="btn-side" icon={Files} label="Explorateur" active={side} onClick={onSide} />
      <div className="flex-1" />
      <IconButton icon={LayoutGrid} label="Tous les projets" onClick={onHome} data-home="" />
    </nav>
  );
}
