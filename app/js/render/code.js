// Lecteur de code : fichier, dossier ou image, avec les lignes du bloc surlignées.
import { ICONS } from '../constants.js';
import { state } from '../state.js';
import { stateOf } from '../model.js';
import { keyOf } from '../review.js';
import { fixMojibake, parseSections, nodeRanges, changedRanges, highlight, inRanges } from '../sections.js';
import { baseName, isDir, esc } from '../util.js';
import { codeEl } from './dom.js';
import { renderPanel } from './panel.js';
import { renderMode } from './mode.js';

const codeCache = {};

// [[loadText]]
// Texte d'un fichier du projet (gardé en cache).
async function loadText(path) {
  if (codeCache[path]) return codeCache[path];
  const r = await fetch('/code/' + encodeURI(path));
  if (!r.ok) throw new Error('fichier introuvable');
  const t = fixMojibake(await r.text());
  codeCache[path] = t;
  return t;
}

// [[forgetCode]]
// Oublie le texte gardé en cache (fichiers modifiés sur le disque).
export function forgetCode(paths) {
  for (const p of paths) delete codeCache[p];
}

// [[openCode]]
// Ouvre le lecteur sur le fichier du bloc n, ou sur un autre chemin (fichier rattaché).
export async function openCode(n, path) {
  const target = path || n.path;
  state.viewer = { node: n, key: keyOf(n), path: target, from: path ? n.path : null };
  state.selectedEdge = null;
  codeEl.classList.remove('full');
  codeEl.hidden = false;
  renderPanel();
  await renderCode();
}

// [[closeCode]]
export function closeCode() {
  const wasFull = state.viewer && state.viewer.full;
  state.viewer = null;
  codeEl.classList.remove('full');
  codeEl.hidden = true;
  renderPanel();
  // Code en grand fermé avec × : retour au mode « Organigramme ».
  if (wasFull) { state.mode = 'chart'; renderMode(); }
}

// [[headHtml]]
// En-tête du lecteur : titre, chemin, boutons.
function headHtml(node, path, from, canRead) {
  let head = `<div class="chead"><div class="ctitle"><strong>${esc(node ? node.t : baseName(path))}</strong>` +
    `<span>${esc(path)}</span></div><div class="cbtns">`;
  if (from && from !== path) head += '<button type="button" data-act="up">← Retour</button>';
  head += '<button type="button" data-act="copy">Copier le chemin</button>';
  if (canRead) head += '<button type="button" data-act="read">Marquer relu</button>';
  return head + '<button type="button" data-act="cclose" aria-label="Fermer">×</button></div></div>';
}

// [[renderCode]]
export async function renderCode() {
  const { node, path, from } = state.viewer;
  const sameAsNode = node && node.path === path;
  const st = node ? stateOf(node) : 'ok';

  codeEl.innerHTML = headHtml(node, path, from, sameAsNode && st !== 'ok') +
    '<div class="cbody" id="cbody"><p class="hint">Chargement…</p></div>';
  const body = document.getElementById('cbody');

  try {
    // Dossier : liste cliquable de son contenu.
    if (isDir(path)) {
      const r = await fetch('/list/' + encodeURI(path));
      if (!r.ok) throw new Error('dossier introuvable');
      const items = await r.json();
      body.innerHTML = '<ul class="files">' + items.map(it =>
        `<li><button type="button" data-open="${esc(path.replace(/\/$/, '') + '/' + it.name)}">` +
        `<svg class="ico" width="12" height="12" viewBox="0 0 10 10">${it.dir ? ICONS.folder : ICONS.file}</svg>${esc(it.name)}</button></li>`).join('') + '</ul>';
      return;
    }

    // Image : affichée telle quelle.
    if (/\.(png|jpe?g|gif|webp)$/i.test(path)) {
      body.innerHTML = `<div class="img"><img src="/code/${encodeURI(path)}" alt="${esc(baseName(path))}"></div>`;
      return;
    }

    // Code : lignes numérotées, celles du bloc et celles à relire surlignées.
    const text = await loadText(path);
    const lines = text.replace(/\r\n/g, '\n').split('\n');
    const sections = parseSections(lines);
    const mine = sameAsNode ? nodeRanges(node, sections, lines) : [];
    const changed = changedRanges(path, sections, lines);

    let legend = '';
    if (mine.length) legend += '<span class="lg mine">Ce bloc</span>';
    if (changed.length) legend += '<span class="lg chg">À relire</span>';
    if (!mine.length && sameAsNode) legend += '<span class="lg">Fichier entier</span>';

    body.innerHTML = (legend ? `<div class="clegend">${legend}</div>` : '') +
      '<div class="lines">' + lines.map((l, i) => {
        const cls = ['ln', inRanges(i, mine) ? 'mine' : '', inRanges(i, changed) ? 'chg' : '',
          /^\s*\/\/\s*={5,}/.test(l) || /\[\[\w+\]\]/.test(l) ? 'sec' : ''].join(' ');
        return `<div class="${cls}"><span class="num">${i + 1}</span><span class="txt">${highlight(l) || ' '}</span></div>`;
      }).join('') + '</div>';

    // Fait défiler jusqu'à la première ligne du bloc.
    const first = body.querySelector('.ln.mine');
    if (first) body.scrollTop = Math.max(0, first.offsetTop - 80);
  } catch (err) {
    body.innerHTML = `<p class="hint">Impossible de lire ce fichier (${esc(err.message)}). Le serveur server.py est-il lancé ?</p>`;
  }
}
