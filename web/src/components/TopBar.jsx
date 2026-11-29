// Fil d'Ariane des vues, sous les onglets (comme le chemin d'un fichier dans VS Code).
import { ChevronRight } from 'lucide-react';

// [[TopBar]]
export function TopBar({ project, trail, onCrumb }) {
  return (
    <nav id="crumbs" aria-label="Chemin" className="flex h-7 shrink-0 items-center gap-1 border-b px-3 text-xs">
      {trail.map((id, i) => (
        <span key={id + i} className="flex min-w-0 items-center gap-1">
          {i > 0 && <ChevronRight className="size-3 shrink-0 text-muted-foreground" />}
          {i === trail.length - 1
            ? <span className="here truncate px-0.5 font-medium">{project.levels[id]?.title}</span>
            : <button type="button" data-crumb={i} onClick={() => onCrumb(i)}
                className="truncate rounded px-0.5 text-muted-foreground hover:text-primary hover:underline">{project.levels[id]?.title}</button>}
        </span>
      ))}
    </nav>
  );
}
