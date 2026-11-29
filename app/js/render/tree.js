// Liste de tous les fichiers du projet (à gauche).
import { state, current, currentId } from '../state.js';
import { levelsUnder, filesOf, sumLines, fileLabel } from '../files.js';
import { esc } from '../util.js';
import { coverage } from '../advice.js';
import { treeEl } from './dom.js';

// [[drawTree]]
// Dessine la liste, rangée par groupes.
export function drawTree() {
  const FILES = state.FILES;
  const groups = {};
  FILES.forEach((f, i) => (groups[f.g] = groups[f.g] || []).push(i));
  const code = FILES.filter(f => !f.count);
  treeEl.innerHTML = `<div class="thead"><strong>Tous les fichiers</strong>` +
    `<span>${code.length} fichiers de code · ${sumLines(code)} lignes</span></div>` +
    Object.entries(groups).map(([g, idx]) => `<div class="tgroup">${esc(g)}</div><ul>` +
      idx.map(i => {
        const f = FILES[i];
        return `<li><button type="button" data-fi="${i}"><span class="fn">${esc(fileLabel(f))}</span>` +
          `<span class="fl">${f.count ? f.count + ' fich.' : f.n + ' l.'}</span></button></li>`;
      }).join('') + '</ul>').join('') +
    `<div class="tfoot">${FILES.some(f => !f.at) ? `<b>${FILES.filter(f => !f.at).length} fichier(s) pas encore sur la carte.</b> ` : 'Chaque fichier a sa place sur la carte. '}Clic : le montrer.` +
    coverageHtml() + '</div>';
}

// [[coverageHtml]]
// Ce qui n'est pas encore décrit (mêmes règles que « docia check »), en détail au survol.
function coverageHtml() {
  const left = coverage(state.RAW_FILES, 8);
  return left.length
    ? `<div class="tcover" title="${esc(left.join('\n')).replace(/"/g, '&quot;')}"><b>Carte incomplète : ${left.length} point(s).</b> Survoler pour le détail ; « docia carte » pour compléter.</div>`
    : '<div class="tcover ok">Chaque fichier et dossier est décrit.</div>';
}

// [[paintTree]]
// Grise ce qui est hors de la vue, surligne les fichiers du bloc sélectionné.
export function paintTree() {
  const lid = currentId();
  const here = new Set(levelsUnder(lid));
  const sel = state.selected && current().nodes[state.selected] ? new Set(filesOf(lid, state.selected)) : new Set();
  treeEl.querySelectorAll('[data-fi]').forEach(b => {
    const f = state.FILES[+b.dataset.fi];
    b.classList.toggle('away', !f.at || !here.has(f.at.split(':')[0]));
    b.classList.toggle('lost', !f.at);
    b.classList.toggle('on', sel.has(f));
  });
}
