// Conseils : ce qui manque pour qu'une carte soit complète (pas des erreurs de format).
// Ils guident Claude quand il construit la carte : « docia check » les affiche, il les traite un par un.
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { state } from '../../app/js/state.js';
import { isWide } from '../../app/js/layout/index.js';

const CODE = /\.(java|kt|py|js|mjs|ts|tsx|jsx|cs|go|rs|rb|php|c|cpp|h|swift|dart|lua|html)$/i;
const BIG = 40; // lignes à partir desquelles un fichier de code mérite sa vue de détail

export function adviceFor(projectDir, files) {
  const out = [];
  const lines = new Map(files.map(f => [f.p, f.n]));
  // Lignes de code sous un dossier (pour un bloc qui pointe vers un dossier).
  const codeUnder = dir => files.filter(f => f.p.startsWith(dir) && CODE.test(f.p)).reduce((a, f) => a + f.n, 0);

  for (const [lid, lvl] of Object.entries(state.LEVELS)) {
    for (const [id, n] of Object.entries(lvl.nodes)) {
      if (n.row || n.state === 'ext' || (n.child && state.LEVELS[n.child])) continue;
      const at = `${lid}:${id}`;
      if (isWide(lvl)) {
        // Vue de détail : chaque bloc montre son morceau de code.
        if (n.shape === 'end' || n.shape === 'start') continue;
        if (!n.path) out.push(`${at} « ${n.t} » : pas de « path », on ne peut pas voir son code`);
        else if (!(n.sections && n.sections.length) && !n.ident) out.push(`${at} « ${n.t} » : pas de « sections » ([[id]] dans le code) pour montrer ses lignes`);
        continue;
      }
      if (!n.path) continue;
      const full = join(projectDir, n.path);
      if (!existsSync(full)) continue;
      // Vue d'ensemble : un gros fichier ou un dossier de code doit s'ouvrir sur une vue de détail.
      if (statSync(full).isDirectory()) {
        const total = codeUnder(n.path.replace(/\/?$/, '/'));
        if (total >= BIG) out.push(`${at} « ${n.t} » : dossier de ${total} lignes de code sans vue de détail (« child »)`);
      } else if (CODE.test(n.path) && (lines.get(n.path) || 0) >= BIG) {
        out.push(`${at} « ${n.t} » : ${lines.get(n.path)} lignes sans vue de détail (« child »)`);
      }
    }
  }
  return out;
}
