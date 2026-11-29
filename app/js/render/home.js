// Accueil de l'app : projets récents, ouvrir un projet, faire créer sa carte par Claude.
import { esc } from '../util.js';

const homeEl = document.getElementById('home');
let timer = null;

// [[api]]
async function api(path, body) {
  const r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'réponse ' + r.status);
  return data;
}

// [[card]]
// Une carte de projet récent.
function card(p) {
  const what = p.building ? '<span class="pstate busy">Claude construit la carte…</span>'
    : p.starter ? '<span class="pstate todo">Carte pas encore créée</span>'
    : `<span class="pstate">${p.views} vue${p.views > 1 ? 's' : ''}</span>`;
  return `<li class="pcard"><div class="pinfo"><strong>${esc(p.name)}</strong><span class="pdir">${esc(p.dir)}</span>${what}</div>` +
    `<div class="pbtns"><button type="button" class="primary" data-open="${esc(p.dir)}">Ouvrir</button>` +
    `<button type="button" data-build="${esc(p.dir)}"${p.building ? ' disabled' : ''}>${p.starter ? 'Créer la carte' : 'Refaire la carte'}</button>` +
    `<button type="button" class="ghost" data-forget="${esc(p.dir)}" aria-label="Retirer de la liste">×</button></div></li>`;
}

// [[render]]
async function render() {
  const { recent } = await api('/api/home');
  homeEl.innerHTML = `<div class="hbox"><header><h1>Lecteur de code</h1>` +
    `<p>Une carte de chaque projet, construite par Claude, pour suivre ce que l'IA code.</p></header>` +
    `<div class="hactions"><button type="button" class="primary" data-act="new">Créer la carte d'un projet…</button>` +
    `<button type="button" data-act="pick">Ouvrir un projet…</button></div>` +
    `<p class="herr" hidden></p>` +
    (recent.length ? `<h2>Projets récents</h2><ul class="plist">${recent.map(card).join('')}</ul>`
      : '<p class="hempty">Aucun projet pour l\'instant. Choisis le dossier d\'un projet : Claude en fera la carte.</p>') +
    '</div>';
}

// [[open]]
// Ouvre un projet (build : faire construire la carte par Claude) puis recharge l'app sur lui.
async function open(dir, build) {
  try {
    await api('/api/open', { dir, build });
    location.reload();
  } catch (err) { showError(err.message); }
}

// [[showError]]
function showError(msg) {
  const e = homeEl.querySelector('.herr');
  if (e) { e.hidden = false; e.textContent = msg; }
}

// [[showHome]]
export async function showHome() {
  document.body.classList.add('at-home');
  homeEl.hidden = false;
  document.title = 'Lecteur de code';
  await render();
  // L'état des projets (construction en cours) se met à jour tout seul.
  clearInterval(timer);
  timer = setInterval(() => render().catch(() => {}), 3000);
}

homeEl.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  try {
    if (b.dataset.open) return open(b.dataset.open, false);
    if (b.dataset.build) return open(b.dataset.build, true);
    if (b.dataset.forget) { await api('/api/forget', { dir: b.dataset.forget }); return render(); }
    // Choix d'un dossier : fenêtre Windows ouverte par le serveur.
    if (b.dataset.act === 'new' || b.dataset.act === 'pick') {
      b.disabled = true;
      const { dir } = await api('/api/pick', {});
      b.disabled = false;
      if (dir) open(dir, b.dataset.act === 'new');
    }
  } catch (err) { b.disabled = false; showError(err.message); }
});

// [[goHome]]
// Retour à l'accueil depuis un projet.
export async function goHome() {
  await api('/api/close', {});
  location.reload();
}
