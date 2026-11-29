// Explorateur de fichiers à gauche (comme VS Code) : dossiers repliables, fichiers reliés à leur bloc.
import { state, current, currentId } from '../state.js';
import { levelsUnder, filesOf } from '../files.js';
import { stateOf } from '../model.js';
import { esc } from '../util.js';
import { coverage } from '../advice.js';
import { buildTree, sortedChildren, blockOf, dirStats, ancestors } from '../explorer.js';
import { ICONS } from '../constants.js';
import { treeEl } from './dom.js';

let open = new Set();      // dossiers ouverts
let storeKey = '';         // clé de sauvegarde (par projet) dans le navigateur

// [[loadOpen]]
// Dossiers ouverts gardés d'une visite à l'autre ; par défaut : ceux du premier niveau.
function loadOpen(tree) {
  storeKey = 'docia-open:' + state.PROJECT_DIR;
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey) || 'null');
    if (Array.isArray(saved)) { open = new Set(saved); return; }
  } catch { /* stockage indisponible : valeurs par défaut */ }
  open = new Set([...tree.dirs.keys()]);
}

function saveOpen() {
  try { localStorage.setItem(storeKey, JSON.stringify([...open])); } catch { /* stockage indisponible */ }
}

// [[rowsHtml]]
// Lignes d'un dossier, récursivement ; les dossiers fermés ne montrent pas leur contenu.
function rowsHtml(dir, depth) {
  const { dirs, files } = sortedChildren(dir);
  const pad = d => `style="padding-left:${6 + d * 12}px"`;
  return dirs.map(d0 => {
    // Dossiers compacts (comme VS Code) : une chaîne de dossiers à un seul sous-dossier tient sur une ligne.
    let d = d0, name = d0.name;
    while (!d.files.length && d.dirs.size === 1) { d = [...d.dirs.values()][0]; name += '/' + d.name; }
    const isOpen = open.has(d.path), s = dirStats(d);
    return `<li><button type="button" class="tdir" data-dir="${esc(d.path)}" ${pad(depth)} aria-expanded="${isOpen}" title="${esc(d.path)}">` +
      `<span class="chev">${isOpen ? '▾' : '▸'}</span><span class="fn">${esc(name)}</span><span class="fl">${s.count}</span></button>` +
      (isOpen ? `<ul>${rowsHtml(d, depth + 1)}</ul>` : '') + '</li>';
  }).join('') + files.map(f =>
    `<li><button type="button" class="tfile" data-file="${esc(f.path)}" ${pad(depth)}><span class="chev"></span>` +
    `<svg class="ico" width="10" height="10" viewBox="0 0 10 10">${ICONS.file}</svg>` +
    `<span class="fn">${esc(f.name)}</span><span class="fl">${f.n ? f.n + ' l.' : ''}</span></button></li>`).join('');
}

// [[drawTree]]
export function drawTree() {
  const tree = buildTree(state.RAW_FILES);
  if (storeKey !== 'docia-open:' + state.PROJECT_DIR) loadOpen(tree);
  const s = dirStats(tree);
  const lost = state.RAW_FILES.filter(f => !blockOf(f.p)).length;
  treeEl.innerHTML = `<div class="thead"><strong>${esc(state.CONFIG.name || 'Fichiers')}</strong>` +
    `<span>${s.count} fichiers · ${s.lines} lignes</span></div>` +
    `<ul class="troot">${rowsHtml(tree, 0)}</ul>` +
    `<div class="tfoot">${lost ? `<b>${lost} fichier(s) pas encore sur la carte.</b> ` : ''}Clic sur un fichier : montrer son bloc.` +
    coverageHtml() + '</div>';
  paintTree();
}

// [[coverageHtml]]
// Ce qui n'est pas encore décrit (mêmes règles que « docia check »), en détail au survol.
function coverageHtml() {
  const left = coverage(state.RAW_FILES, 8);
  return left.length
    ? `<div class="tcover" title="${esc(left.join('\n')).replace(/"/g, '&quot;')}"><b>Carte incomplète : ${left.length} point(s).</b> Survoler pour le détail ; « docia carte » pour compléter.</div>`
    : '<div class="tcover ok">Chaque fichier et dossier est décrit.</div>';
}

// [[toggleDir]]
// Ouvre ou ferme un dossier de l'explorateur.
export function toggleDir(path) {
  open.has(path) ? open.delete(path) : open.add(path);
  saveOpen();
  drawTree();
}

// [[paintTree]]
// Grise ce qui est hors de la vue, colore les fichiers à relire, surligne ceux du bloc sélectionné (dossiers ouverts).
export function paintTree() {
  const lid = currentId();
  if (!lid || !current()) return;
  const here = new Set(levelsUnder(lid));
  const sel = state.selected && current().nodes[state.selected] ? filesOf(lid, state.selected) : [];
  const selPaths = new Set(sel.filter(f => !f.count).map(f => f.p));
  const selDirs = sel.filter(f => f.count).map(f => f.p + '/');
  // Les fichiers du bloc sélectionné sont rendus visibles : on ouvre leurs dossiers.
  const need = [...selPaths].flatMap(ancestors).filter(d => !open.has(d));
  if (need.length) { need.forEach(d => open.add(d)); saveOpen(); return drawTree(); }
  treeEl.querySelectorAll('[data-file]').forEach(b => {
    const p = b.dataset.file, at = blockOf(p);
    const n = at && state.LEVELS[at.split(':')[0]] && state.LEVELS[at.split(':')[0]].nodes[at.split(':')[1]];
    const st = n ? stateOf(n) : null;
    b.classList.toggle('away', !at || !here.has(at.split(':')[0]));
    b.classList.toggle('lost', !at);
    b.classList.toggle('warn', st === 'warn');
    b.classList.toggle('bad', st === 'bad');
    b.classList.toggle('on', selPaths.has(p) || selDirs.some(d => p.startsWith(d)));
  });
}
