// Caméra : déplacer (glisser) et zoomer (molette, boutons) le schéma.
import { GRID } from './constants.js';
import { state, current } from './state.js';
import { nw, nh } from './model.js';
import { isWide } from './layout/index.js';
import { stage, world, zpct, treeEl } from './render/dom.js';

// [[applyView]]
// Applique state.view au SVG et à la grille de fond.
export function applyView() {
  const view = state.view;
  world.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.k})`);
  const g = GRID * view.k;
  stage.style.backgroundSize = `${g}px ${g}px`;
  stage.style.backgroundPosition = `${view.x}px ${view.y}px`;
  zpct.textContent = Math.round(view.k * 100) + '%';
}

// [[fit]]
// Cadre toute la vue courante dans l'espace libre (entre la liste et le panneau).
export function fit() {
  const lvl = current(), view = state.view;
  // Boîte englobante : blocs, titres, zones.
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of Object.values(lvl.nodes)) {
    minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + nw(n)); maxY = Math.max(maxY, n.y + nh(n));
  }
  for (const h of lvl.heads || []) minY = Math.min(minY, h.y - 14);
  for (const z of lvl.zones || []) {
    minX = Math.min(minX, z.x); minY = Math.min(minY, z.y);
    maxX = Math.max(maxX, z.x + z.w); maxY = Math.max(maxY, z.y + z.h);
  }
  // Zoom qui tient dans l'écran ; une vue détaillée reste lisible (75 % min) et se lit depuis le haut.
  const W = stage.clientWidth, H = stage.clientHeight;
  const padL = treeEl.getClientRects().length ? treeEl.offsetWidth + 40 : 40, padR = W > 900 ? 380 : 40, padT = 80, padB = 80;
  const bw = maxX - minX, bh = maxY - minY;
  const kw = (W - padL - padR) / bw;
  let k = Math.max(0.2, Math.min(kw, (H - padT - padB) / bh, 1.4));
  let tall = false;
  if (isWide(lvl) && k < 0.75) { k = 0.75; tall = true; }
  view.k = k;
  view.x = padL + Math.max(0, (W - padL - padR - bw * k) / 2) - minX * k;
  view.y = tall ? padT - minY * k : padT + (H - padT - padB - bh * k) / 2 - minY * k;
  applyView();
}

// [[zoomAt]]
// Zoom centré sur le point (mx, my) de l'écran.
export function zoomAt(mx, my, factor) {
  const view = state.view;
  const nk = Math.min(4, Math.max(0.15, view.k * factor));
  const f = nk / view.k;
  view.x = mx - (mx - view.x) * f;
  view.y = my - (my - view.y) * f;
  view.k = nk;
  applyView();
}

let drag = null;
let suppressClick = false;

// [[justDragged]]
// Vrai juste après un glisser : le clic qui suit ne doit pas sélectionner.
export function justDragged() { return suppressClick; }

// [[initCamera]]
export function initCamera() {
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
  }, { passive: false });

  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = { sx: e.clientX, sy: e.clientY, ox: state.view.x, oy: state.view.y, moved: false };
  });

  // Le glisser ne commence qu'après 5 px, pour ne pas gêner les clics.
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    stage.classList.add('panning');
    state.view.x = drag.ox + dx;
    state.view.y = drag.oy + dy;
    applyView();
  });

  window.addEventListener('pointerup', () => {
    if (drag && drag.moved) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 60);
    }
    drag = null;
    stage.classList.remove('panning');
  });
}
