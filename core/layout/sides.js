// Outils communs aux mises en page de fichiers.

export const FLOW_H = 48, FLOW_GAP = 18, SIDE_GAP = 90, SIDE_PAD = 12;

// [[placeSides]]
// Noms utilisés plusieurs fois : posés en colonne, à hauteur de ce qui les utilise.
export function placeSides(lvl, sideX, mkEdge) {
  const N = lvl.nodes;
  const center = id => N[id].y + N[id].h / 2;
  // Hauteur voulue = moyenne des blocs qui l'utilisent ; triés de haut en bas.
  const sides = Object.values(N).filter(n => n.side).map(n => {
    const ys = n.usedBy.map(center);
    return { n, want: ys.reduce((a, b) => a + b, 0) / ys.length - FLOW_H / 2 };
  }).sort((a, b) => a.want - b.want);
  // Pose sans chevauchement, puis une flèche vers chaque utilisateur.
  let bottom = -Infinity;
  for (const s of sides) {
    Object.assign(s.n, { x: sideX, y: Math.max(s.want, bottom + SIDE_PAD), w: lvl.sideW, h: FLOW_H });
    bottom = s.n.y + FLOW_H;
    for (const u of s.n.usedBy) lvl.edges.push(mkEdge(s.n, N[u]));
  }
  return sides.length ? sides[0].n.y : null;
}
