// Conseils « à compléter » de docia check : couverture de la carte + blocs de détail sans code.
// Ils guident Claude quand il construit la carte : il les traite jusqu'à ce qu'il n'en reste aucun.
import { state } from '../../app/js/state.js';
import { isWide } from '../../app/js/layout/index.js';
import { coverage } from '../../app/js/advice.js';

// [[adviceFor]]
export function adviceFor(projectDir, files) {
  const out = coverage(files);
  // Vue de détail : chaque bloc montre son morceau de code (path + sections).
  for (const [lid, lvl] of Object.entries(state.LEVELS)) {
    if (!isWide(lvl)) continue;
    for (const [id, n] of Object.entries(lvl.nodes)) {
      if (n.row || n.state === 'ext' || n.shape === 'end' || n.shape === 'start') continue;
      const at = `${lid}:${id} « ${n.t} »`;
      if (!n.path) out.push(`${at} : pas de « path », on ne peut pas voir son code`);
      else if (!(n.sections && n.sections.length) && !n.ident) out.push(`${at} : pas de « sections » ([[id]] dans le code) pour montrer ses lignes`);
    }
  }
  return out;
}
