// Mise en page « file » : les parties d'un fichier en liste, de haut en bas.
import { FLOW_H, FLOW_GAP, SIDE_GAP, placeSides } from './sides.js';

// [[layoutFile]]
export function layoutFile(lvl) {
  lvl.edges = [];
  const sideX = lvl.flowW + SIDE_GAP;
  // Colonne principale, reliée par des flèches simples.
  let y = 0;
  lvl.flow.forEach((id, i) => {
    Object.assign(lvl.nodes[id], { x: 0, y, w: lvl.flowW, h: FLOW_H });
    if (i > 0) lvl.edges.push({ x1: lvl.flowW / 2, y1: y - FLOW_GAP, x2: lvl.flowW / 2, y2: y, cls: 'seq' });
    y += FLOW_H + FLOW_GAP;
  });
  // Colonne de droite : ce qui est utilisé plusieurs fois.
  const sTop = placeSides(lvl, sideX, (s, u) => ({ x1: sideX, y1: s.y + FLOW_H / 2, x2: lvl.flowW + 2, y2: u.y + FLOW_H / 2, cls: 'use' }));
  lvl.heads = [
    { x: 0, y: -14, label: 'Dans l’ordre du fichier, de haut en bas' },
  ];
  // Titre de la colonne de droite seulement s'il y a des blocs dedans.
  if (sTop !== null) lvl.heads.push({ x: sideX, y: -14, label: 'Utilisé plusieurs fois' });
}
