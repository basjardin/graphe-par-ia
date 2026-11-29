// Mise en page « drakon » : algorigramme, on descend tant que c'est « oui », chaque « non » part à droite.
import { FLOW_H, placeSides } from './sides.js';

// [[layoutDrakon]]
export function layoutDrakon(lvl) {
  const N = lvl.nodes, W = lvl.flowW, h = FLOW_H, gap = 34, E = (lvl.edges = []);
  // En-tête : blocs côte à côte au-dessus du déroulé.
  const hw = (W - 20) / 2;
  lvl.head.forEach((id, i) => Object.assign(N[id], { x: i * (hw + 20), y: 0, w: hw, h }));
  const top = h + 60, railX = W + 270, exits = [];
  let y = top, prev = null, branch = null, loops = 0;

  // Déroulé principal, un bloc par ligne.
  for (const id of lvl.flow) {
    const n = N[id];
    Object.assign(n, { x: 0, y, w: W, h });
    if (prev) E.push({ x1: W / 2, y1: prev.y + h, x2: W / 2, y2: y, cls: 'flow',
      text: prev.shape === 'cond' ? 'oui' : '', lx: W / 2 + 8, ly: prev.y + h + 13, left: true });
    // Une branche « non » ouverte revient sur la colonne principale ici.
    if (branch) {
      const bx = branch.x + branch.w / 2, jy = y - 9;
      E.push({ x1: bx, y1: branch.y + h, x2: bx, y2: jy, cls: 'seg' });
      E.push({ x1: bx, y1: jy, x2: W / 2 + 4, y2: jy, cls: 'flow' });
      branch = null;
    }
    // Condition : le « non » va soit au rail de sortie, soit à un bloc posé à droite.
    if (n.shape === 'cond') {
      const cy = y + h / 2;
      const back = lvl.flow.indexOf(n.no);
      if (back >= 0) {
        // « non » vers un bloc du déroulé : rail court à droite, puis retour dans ce bloc.
        const rx = W + 30 + 10 * (loops++), ty = top + back * (h + gap) + h / 2;
        E.push({ x1: W, y1: cy, x2: rx, y2: cy, cls: 'seg', text: 'non', lx: W + 6, ly: cy - 6, left: true });
        E.push({ x1: rx, y1: cy, x2: rx, y2: ty, cls: 'seg' });
        E.push({ x1: rx, y1: ty, x2: W + 2, y2: ty, cls: 'flow' });
      } else if (n.no === lvl.exit) {
        E.push({ x1: W, y1: cy, x2: railX, y2: cy, cls: 'seg', text: 'non', lx: W + 10, ly: cy - 6, left: true });
        exits.push(cy);
      } else {
        branch = N[n.no];
        Object.assign(branch, { x: W + 60, y, w: 190, h });
        E.push({ x1: W, y1: cy, x2: W + 58, y2: cy, cls: 'flow', text: 'non', lx: W + 10, ly: cy - 6, left: true });
      }
    }
    prev = n;
    y += h + gap;
  }

  // Sortie commune en bas du rail de droite.
  Object.assign(N[lvl.exit], { x: railX - 105, y: prev.y, w: 210, h });
  if (exits.length) E.push({ x1: railX, y1: exits[0], x2: railX, y2: prev.y, cls: 'flow' });

  // Colonne de gauche : ce qui est utilisé plusieurs fois.
  const sideX = -(lvl.sideW + 80);
  const sTop = placeSides(lvl, sideX, (s, u) => ({ x1: sideX + lvl.sideW, y1: s.y + h / 2, x2: u.x - 2, y2: u.y + h / 2, cls: 'use' }));
  lvl.heads = [
    { x: 0, y: -14, label: 'En-tête du fichier' },
    { x: 0, y: top - 14, label: 'Déroulé : on descend tant que la réponse est « oui »' },
  ];
  if (sTop !== null) lvl.heads.push({ x: sideX, y: Math.min(sTop, 0) - 14, label: 'Utilisé plusieurs fois' });
}
