// Barre du haut : fil d'Ariane des vues, nombre de blocs à relire ; bandeaux d'avancement et d'erreurs.
import { useState } from 'react';
import type { Project } from '../src/core/format';

interface Props { project: Project; trail: string[]; todo: number; busy: boolean; onTrail: (i: number) => void; onFix: () => void }

export function TopBar({ project, trail, todo, busy, onTrail, onFix }: Props) {
  return (
    <div className="topbar">
      <nav className="trail">
        {trail.map((v, i) => (
          <span key={v}>
            {i > 0 && <span className="sep">›</span>}
            <button type="button" disabled={i === trail.length - 1} onClick={() => onTrail(i)}>{project.views[v]?.title ?? v}</button>
          </span>
        ))}
      </nav>
      <button type="button" className="fix" disabled={busy} onClick={onFix} title="Demander à l’IA de corriger ou de refaire le schéma">Corriger le schéma</button>
      <span className={todo ? 'todo has' : 'todo'}>{todo ? `${todo} à relire` : 'Tout est relu'}</span>
    </div>
  );
}

export function Banners({ building, errors }: { building: string | null; errors: string[] }) {
  const [open, setOpen] = useState(false);
  return <>
    {building && <div className="banner building" data-banner="building"><span className="spin" />{building}</div>}
    {errors.length > 0 && (
      <div className="banner errors" data-banner="errors">
        <button type="button" onClick={() => setOpen(!open)}>
          {errors.length === 1 ? '1 erreur dans la carte' : `${errors.length} erreurs dans la carte`} {open ? '▴' : '▾'}
        </button>
        {open && <ul>{errors.map(e => <li key={e}>{e}</li>)}</ul>}
      </div>
    )}
  </>;
}
