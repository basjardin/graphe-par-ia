// Textes et pastilles des flèches : placés là où ils ne touchent ni un bloc ni un autre texte.
import { NODE_W, NODE_H } from '../constants.js';

const CHAR_W = 6.2, TEXT_H = 13, DOT = 9, PARALLEL = 10;

const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const pad = (r, m) => ({ x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m });

// [[spreadParallel]]
// Deux flèches entre les mêmes blocs (dans un sens ou l'autre) : décalées pour ne pas se superposer.
export function spreadParallel(edges) {
  const groups = new Map();
  for (const e of edges) {
    const k = [e.from, e.to].sort().join('|');
    (groups.get(k) || groups.set(k, []).get(k)).push(e);
  }
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    list.forEach((e, i) => {
      const off = (i - (list.length - 1) / 2) * PARALLEL;
      const dx = e.x2 - e.x1, dy = e.y2 - e.y1, len = Math.hypot(dx, dy) || 1;
      const ox = -dy / len * off, oy = dx / len * off;
      e.x1 += ox; e.x2 += ox; e.y1 += oy; e.y2 += oy;
    });
  }
}

// [[placeLabels]]
// Pour chaque flèche : position de la pastille (px, py) et du texte (lx, ly), sans chevauchement.
export function placeLabels(edges, nodes) {
  const taken = nodes.map(n => pad({ x: n.x, y: n.y, w: n.w || NODE_W, h: n.h || NODE_H }, 3));
  for (const e of edges) {
    const flat = Math.abs(e.x2 - e.x1) >= Math.abs(e.y2 - e.y1);
    const tw = (e.text || '').length * CHAR_W;
    let best = null;
    // Essais le long de la flèche, du milieu vers les bouts ; le premier endroit libre gagne.
    for (const t of [0.5, 0.38, 0.62, 0.28, 0.72, 0.2, 0.8]) {
      const px = e.x1 + (e.x2 - e.x1) * t, py = e.y1 + (e.y2 - e.y1) * t;
      const dot = { x: px - DOT, y: py - DOT, w: 2 * DOT, h: 2 * DOT };
      const lx = flat ? px : px + 12, ly = flat ? py - 11 : py + 4;
      const box = !e.text ? null : flat ? { x: lx - tw / 2, y: ly - TEXT_H + 3, w: tw, h: TEXT_H } : { x: lx, y: ly - TEXT_H + 3, w: tw, h: TEXT_H };
      const free = r => !r || !taken.some(o => hit(r, o));
      const spot = { px, py, lx, ly, left: !flat, dot, box };
      if (!best) best = spot;
      if (free(e.how ? dot : null) && free(box)) { best = spot; break; }
    }
    Object.assign(e, { px: best.px, py: best.py, lx: best.lx, ly: best.ly, left: best.left });
    if (e.how) taken.push(best.dot);
    if (best.box) taken.push(best.box);
  }
}
