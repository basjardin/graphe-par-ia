// Choisit la mise en page d'une vue selon son champ « layout ».
import { layoutFile } from './file.js';
import { layoutDrakon } from './drakon.js';
import { layoutTable } from './table.js';
import { layoutGraph } from './graph.js';

const LAYOUTS = { file: layoutFile, drakon: layoutDrakon, table: layoutTable, graph: layoutGraph };

// [[isWide]]
// Vues « détail d'un fichier » : blocs larges, lecture de haut en bas.
export function isWide(lvl) { return ['file', 'drakon', 'table'].includes(lvl.layout); }

// [[layoutLevel]]
// Sans « layout », la vue garde les x/y écrits dans son JSON.
export function layoutLevel(lvl) {
  if (lvl.laid) return;
  lvl.laid = true;
  lvl.edges = lvl.edges || [];
  if (LAYOUTS[lvl.layout]) LAYOUTS[lvl.layout](lvl);
}
