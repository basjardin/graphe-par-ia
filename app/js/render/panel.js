// Panneau d'infos à droite : bloc ou flèche sélectionné.
import { LABELS, VERDICTS, ICONS } from '../constants.js';
import { state, current, currentId } from '../state.js';
import { kindOf, stateOf, hasChild } from '../model.js';
import { filesOf, fileSub, sumCount, fileLabel } from '../files.js';
import { baseName, esc } from '../util.js';
import { panel } from './dom.js';

// [[list]]
function list(items, cls) {
  return items.length ? `<ul class="${cls}">${items.map(i => `<li>${i}</li>`).join('')}</ul>` : '';
}

// [[noteText]]
// « Modifié le 29/11 à 14:02 : raison » à partir de l'état enregistré dans review.json.
function noteText(note) {
  const d = note.at ? new Date(note.at) : null;
  const when = d && !isNaN(d) ? `le ${d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : '';
  return ['Signalé', when].filter(Boolean).join(' ') + (note.why ? ' : ' + note.why : '');
}

// [[edgeHtml]]
// Flèche sélectionnée : qui parle à qui, et comment.
function edgeHtml(lvl) {
  const e = lvl.edges[state.selectedEdge];
  const from = lvl.nodes[e.from], to = lvl.nodes[e.to];
  return `<button type="button" class="close" data-act="close" aria-label="Fermer">×</button>` +
    `<div class="head"><h2>${from.t} → ${to.t}</h2></div>` +
    `<p>${e.text ? `« ${e.text} »` : ''}</p>` +
    `<h3>Comment ils communiquent</h3><p class="how">${e.how}</p>`;
}

// [[renderPanel]]
export function renderPanel() {
  // Caché quand le lecteur de code est ouvert.
  if (state.viewer) { panel.hidden = true; return; }
  const lvl = current();

  if (state.selectedEdge !== null) {
    panel.hidden = false;
    panel.innerHTML = edgeHtml(lvl);
    return;
  }

  const n = state.selected && lvl.nodes[state.selected];
  panel.hidden = !n;
  if (!n) return;
  const st = stateOf(n);
  const k = kindOf(n);

  // En-tête : titre, état, type.
  let html = `<button type="button" class="close" data-act="close" aria-label="Fermer">×</button>` +
    `<div class="head"><h2>${n.t}</h2><span class="badge ${st}">${LABELS[st]}</span></div>`;

  const fs = k === 'ext' ? [] : filesOf(currentId(), state.selected);
  if (k !== 'ext') {
    const what = fs.length > 1 ? `${sumCount(fs)} fichiers` : k === 'part' ? (n.path ? `Partie du fichier ${baseName(n.path)}` : 'Partie')
      : k === 'folder' ? `Dossier ${baseName(n.path)}` : `Fichier ${baseName(n.path)}`;
    html += `<div class="kind"><svg class="ico" width="12" height="12" viewBox="0 0 10 10">${ICONS[k]}</svg>${what}</div>`;
  }
  if (n.note && st !== 'ok') html += `<p class="why">${esc(noteText(n.note))}</p>`;
  html += `<p>${n.role}</p>`;

  // Fichiers rattachés (si autres que le fichier du bloc lui-même).
  if (fs.length > 1 || (fs.length === 1 && fs[0].p !== n.path)) {
    const sum = fileSub(fs);
    html += `<h3>Fichiers <span class="hcount">${esc(sum.s)}${sum.lc ? ' · ' + esc(sum.lc) : ''}</span></h3><ul class="flist">` +
      fs.map(f => `<li><button type="button" data-file="${esc(f.p)}">${esc(fileLabel(f))}</button>` +
        `<span>${f.count ? f.count + ' fichiers' : f.n + ' l.'}</span></li>`).join('') + '</ul>';
  }

  if (n.usedBy) {
    html += '<h3>Utilisé dans</h3><ul class="names">' +
      n.usedBy.map(id => `<li><code>${esc(lvl.nodes[id].t)}</code></li>`).join('') + '</ul>';
  }

  // Bloc externe : seulement ce qu'il envoie et reçoit.
  if (st === 'ext') {
    if (n.sends) html += `<div class="io"><span>→ ${n.sends}</span><span>← ${n.gets}</span></div>`;
    panel.innerHTML = html;
    return;
  }

  if (n.uses) {
    html += '<h3>Outils utilisés</h3><ul class="uses">' +
      n.uses.map(([name, what]) => `<li><code>${esc(name)}</code><span>${what}</span></li>`).join('') + '</ul>';
  } else if (n.names) {
    html += '<h3>Dans le code</h3><ul class="names">' +
      n.names.map(name => `<li><code>${esc(name)}</code></li>`).join('') + '</ul>';
  }

  // Avis de relecture écrit par l'IA.
  if (n.review) {
    html += `<h3>Avis sur le code <span class="verdict ${n.review.verdict}">${VERDICTS[n.review.verdict]}</span></h3>` +
      list(n.review.good, 'good') + list(n.review.watch, 'watch') +
      '<p class="note">Avis écrit par une IA : à vérifier avec le code.</p>';
  }

  // Boutons d'action.
  html += '<div class="actions">';
  if (hasChild(n)) html += '<button type="button" data-act="zoom">Zoomer dedans</button>';
  if (n.path) html += '<button type="button" data-act="code">Voir le code</button>';
  if (st !== 'ok') html += '<button type="button" data-act="read">Marquer relu</button>';
  html += '</div>';
  html += `<div class="tip">${hasChild(n) ? 'Double-clic : zoomer dans ce bloc.' : 'Double-clic : voir le code.'}</div>`;
  panel.innerHTML = html;
}
