// Choisit la mise en page d'une vue selon son champ « layout ».
import { layoutFile } from './file.js';
import { layoutDrakon } from './drakon.js';
import { layoutTable } from './table.js';

// Sans « layout », la vue garde les x/y écrits dans son JSON.
export function layoutLevel(lvl) {
  if (lvl.laid) return;
  lvl.laid = true;
  lvl.edges = lvl.edges || [];
  if (lvl.layout === 'file') layoutFile(lvl);
  else if (lvl.layout === 'drakon') layoutDrakon(lvl);
  else if (lvl.layout === 'table') layoutTable(lvl);
}
