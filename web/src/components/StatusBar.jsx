// Barre d'état en bas (comme VS Code) : ce qui reste à relire, l'état de la carte, la légende des couleurs.
import { useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { state } from '@core/state.js';
import { countTodo } from '@core/model.js';
import { coverage } from '@core/advice.js';
import { blockOf } from '@core/explorer.js';

function Dot({ className }) { return <i className={`inline-block size-2.5 rounded-sm border ${className}`} />; }

// [[StatusBar]]
export function StatusBar({ project, version }) {
  const todo = countTodo();
  // Couverture de la carte : fichiers hors carte et points à compléter.
  const { lost, left } = useMemo(() => ({
    lost: state.RAW_FILES.filter(f => !blockOf(f.p)).length,
    left: coverage(state.RAW_FILES, 8),
  }), [version]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <footer id="status" className="flex h-6 shrink-0 items-center gap-4 border-t bg-sidebar px-3 text-[11px] text-muted-foreground">
      <strong id="count" className={todo ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}>
        {todo === 0 ? 'Tout est relu' : `${todo} à relire`}
      </strong>
      {project.building && (
        <span id="building" role="status" className="flex items-center gap-1.5 text-primary">
          <Loader2 className="size-3 animate-spin" />Claude construit la carte… {project.building.step || ''}
        </span>
      )}
      <span className="tcover truncate" title={left.length ? left.join('\n') : undefined}>
        {lost > 0 && <b className="text-amber-600 dark:text-amber-400">{lost} fichier(s) hors carte · </b>}
        {left.length ? `Carte incomplète : ${left.length} point(s)` : 'Carte complète'}
      </span>
      <span className="ml-auto flex shrink-0 items-center gap-3">
        <span className="flex items-center gap-1.5"><Dot className="border-border bg-card" />Relu</span>
        <span className="flex items-center gap-1.5"><Dot className="border-amber-500 bg-amber-500/30" />À relire</span>
        <span className="flex items-center gap-1.5"><Dot className="border-red-500 bg-red-500/30" />Problème</span>
      </span>
    </footer>
  );
}
