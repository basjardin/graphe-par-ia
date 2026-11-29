// Fil d'Ariane en haut : vues ouvertes, cliquables pour remonter.
import { state } from '../state.js';
import { crumbs } from './dom.js';

// [[drawCrumbs]]
export function drawCrumbs() {
  const trail = state.trail;
  crumbs.innerHTML = '<button type="button" class="home-btn" data-home>Projets</button><span class="sep">|</span>' + trail.map((id, i) => {
    const title = state.LEVELS[id].title;
    const sep = i > 0 ? '<span class="sep">›</span>' : '';
    return sep + (i === trail.length - 1
      ? `<span class="here">${title}</span>`
      : `<button type="button" data-crumb="${i}">${title}</button>`);
  }).join('');
}
