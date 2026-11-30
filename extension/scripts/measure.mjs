// Contrôles de mise en page, évalués dans la page du schéma (Chrome) : renvoie { blocks, bad, warn }.
// bad = illisible (bloquant) ; warn = moins joli (flèche sous un titre de zone opaque, flèche tordue).
// Blocs, zones, textes qui se chevauchent ; flèche qui passe sur un texte ou un bloc ; flèche trop tordue.
export const MAX_BENDS = 6;

export const MEASURE = `(() => {
  const r = el => el.getBoundingClientRect();
  const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const inside = (p, b, d) => p.x > b.left + d && p.x < b.right - d && p.y > b.top + d && p.y < b.bottom - d;
  const blocks = [...document.querySelectorAll('[data-node]')].map(e => ({ id: e.dataset.node, box: r(e) }));
  const labels = [...document.querySelectorAll('[data-edge]')].map(e => ({ edge: 'e' + e.dataset.edge, text: e.textContent, box: r(e) }));
  const titles = [...document.querySelectorAll('.zone-label')].map(e => ({ text: e.textContent, box: r(e), el: e }));
  const bad = [], warn = [];
  const pairs = (list, f) => list.forEach((a, i) => list.slice(i + 1).forEach(b => f(a, b)));
  pairs(blocks, (a, b) => { if (hit(a.box, b.box)) bad.push('blocs ' + a.id + ' / ' + b.id); });
  pairs(labels, (a, b) => { if (hit(a.box, b.box)) bad.push('textes « ' + a.text + ' » / « ' + b.text + ' »'); });
  labels.forEach(l => blocks.forEach(b => { if (hit(l.box, b.box)) bad.push('texte « ' + l.text + ' » sur ' + b.id); }));
  labels.forEach(l => titles.forEach(t => { if (hit(l.box, t.box)) bad.push('texte « ' + l.text + ' » sur la zone ' + t.text); }));
  titles.forEach(t => { if (t.el.scrollWidth > t.el.clientWidth + 1) bad.push('titre de zone coupé : ' + t.text); });
  const zones = [...document.querySelectorAll('.zone')].map((z, i) => ({ i, box: r(z) }));
  pairs(zones, (a, b) => { if (hit(a.box, b.box)) bad.push('zones n°' + (a.i + 1) + ' / n°' + (b.i + 1)); });
  // Trajet de chaque flèche, échantillonné à l'écran.
  for (const g of document.querySelectorAll('.react-flow__edge')) {
    const id = g.dataset.id, path = g.querySelector('path.react-flow__edge-path');
    if (!path) continue;
    const name = labels.find(l => l.edge === id)?.text || id;
    const bends = (path.getAttribute('d').match(/Q/g) || []).length;
    if (bends > ${MAX_BENDS}) warn.push('flèche « ' + name + ' » tordue (' + bends + ' coudes)');
    const m = path.getScreenCTM(), len = path.getTotalLength();
    const seen = new Set();
    for (let s = 0; s <= len; s += 3) {
      const q = path.getPointAtLength(s), p = new DOMPoint(q.x, q.y).matrixTransform(m);
      for (const l of labels) if (l.edge !== id && !seen.has(l.text) && inside(p, l.box, 1)) { seen.add(l.text); bad.push('flèche « ' + name + ' » passe sur le texte « ' + l.text + ' »'); }
      for (const t of titles) if (!seen.has(t.text) && inside(p, t.box, 1)) { seen.add(t.text); warn.push('flèche « ' + name + ' » passe sur la zone ' + t.text); }
      for (const b of blocks) if (!seen.has(b.id) && inside(p, b.box, 4)) { seen.add(b.id); bad.push('flèche « ' + name + ' » traverse le bloc ' + b.id); }
    }
  }
  return { blocks: blocks.length, bad, warn };
})()`;
