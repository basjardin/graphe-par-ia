const NODE_W = 130;
const NODE_H = 50;
const GRID = 24;

const LABELS = { ok: 'Relu', warn: 'Modifié, à relire', bad: 'Problème', ext: 'Externe' };
const VERDICTS = { ok: 'Correct', watch: 'À surveiller' };
const RANK = { ok: 0, warn: 1, bad: 2 };

const ICONS = {
  file: '<path d="M1 .5h5.5L9.5 3.5v6H1z"/><path d="M6.5 .5v3h3"/>',
  folder: '<path d="M.5 2h3.5l1 1.2h5v5.8H.5z"/>',
  part: '<path d="M.5 1.5h9M.5 8.5h9" opacity=".45"/><path d="M.5 5h9" stroke-width="2.6"/>',
};
const KIND_LABELS = { file: 'Fichier entier', folder: 'Dossier', part: "Partie d'un fichier", ext: 'Externe' };

const stage = document.getElementById('stage');
const world = document.getElementById('world');
const zonesG = document.getElementById('zones');
const edgesG = document.getElementById('edges');
const nodesG = document.getElementById('nodes');
const panel = document.getElementById('panel');
const codeEl = document.getElementById('code');
const crumbs = document.getElementById('crumbs');
const count = document.getElementById('count');
const zpct = document.getElementById('zpct');

let LEVELS = {}, FILES = [], CONFIG = {}, PROJECT_DIR = '', LOAD_ERRORS = [];
let trail = ['root'];
let selected = null;
let selectedEdge = null;
let viewer = null;
let view = { x: 0, y: 0, k: 1 };

function current() { return LEVELS[trail[trail.length - 1]]; }
function hasChild(n) { return !!(n.child && LEVELS[n.child]); }
function baseName(p) { return p.split('/').filter(Boolean).pop(); }
function isDir(p) { return !/\.[A-Za-z0-9]+$/.test(p); }
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function kindOf(n) {
  if (n.state === 'ext') return 'ext';
  if (!n.path) return 'part';
  if (n.sections) return 'part';
  return isDir(n.path) ? 'folder' : 'file';
}

function stateOf(n) {
  if (n.state === 'ext') return 'ext';
  if (hasChild(n)) {
    let worst = 'ok';
    for (const c of Object.values(LEVELS[n.child].nodes)) {
      const s = stateOf(c);
      if (s !== 'ext' && RANK[s] > RANK[worst]) worst = s;
    }
    return worst;
  }
  return n.state || 'ok';
}

function markRead(n) {
  if (hasChild(n)) {
    for (const c of Object.values(LEVELS[n.child].nodes)) if (c.state !== 'ext') markRead(c);
  } else if (n.state !== 'ext') {
    n.state = 'ok';
  }
}

function countTodo() {
  let todo = 0;
  for (const lvl of Object.values(LEVELS)) {
    for (const n of Object.values(lvl.nodes)) {
      if (n.state === 'ext' || hasChild(n)) continue;
      const s = n.state || 'ok';
      if (s === 'warn' || s === 'bad') todo++;
    }
  }
  return todo;
}

function nativePath(path) { return (PROJECT_DIR + path).replace(/\//g, '\\'); }

/* ---------- fichiers : chaque fichier du projet est rattaché à un bloc ---------- */

let PARENT = {};
function linkParents() {
  PARENT = {};
  for (const [lid, lvl] of Object.entries(LEVELS)) {
    for (const [id, n] of Object.entries(lvl.nodes)) if (n.child && LEVELS[n.child]) PARENT[n.child] = [lid, id];
  }
}

// Rattache chaque fichier du projet au bloc le plus précis : chemin exact (path ou files), sinon dossier parent.
const UNMAPPED = 'Pas encore sur la carte';
function attachFiles(raw) {
  const targets = [];
  for (const [lid, lvl] of Object.entries(LEVELS)) {
    const depth = levelPath(lid).length;
    for (const [id, n] of Object.entries(lvl.nodes)) {
      if (n.state === 'ext' || n.sections || n.side) continue;
      for (const p of [n.path, ...(n.files || [])]) if (p) targets.push({ at: lid + ':' + id, p: p.replace(/\/$/, ''), depth });
    }
  }
  const groups = CONFIG.groups || [];
  const groupOf = p => { for (const [g, pre] of groups) if (p.startsWith(pre)) return g; return 'Projet'; };
  const order = g => g === UNMAPPED ? -1 : (i => (i < 0 ? groups.length : i))(groups.findIndex(([x]) => x === g));
  const out = [], folders = {};
  for (const f of raw) {
    let best = null, score = -1;
    for (const t of targets) {
      const s = f.p === t.p ? 1e6 + t.depth : f.p.startsWith(t.p + '/') ? t.p.length : -1;
      if (s > score) { score = s; best = t; }
    }
    if (!best) out.push({ ...f, g: UNMAPPED, at: null });
    else if (score >= 1e6) out.push({ ...f, g: groupOf(f.p), at: best.at });
    else {
      const key = best.p + '|' + best.at;
      if (!folders[key]) out.push(folders[key] = { p: best.p, count: 0, n: 0, g: groupOf(best.p + '/'), at: best.at });
      folders[key].count++;
      folders[key].n += f.n;
    }
  }
  return out.map((f, i) => [f, i]).sort((a, b) => order(a[0].g) - order(b[0].g) || a[1] - b[1]).map(x => x[0]);
}

function levelsUnder(lid) {
  const out = [lid];
  for (const n of Object.values(LEVELS[lid].nodes)) if (n.child && LEVELS[n.child]) out.push(...levelsUnder(n.child));
  return out;
}

function filesOf(lid, id) {
  const n = LEVELS[lid].nodes[id];
  const subs = n.child && LEVELS[n.child] ? levelsUnder(n.child) : [];
  return FILES.filter(f => f.at && (f.at === lid + ':' + id || subs.includes(f.at.split(':')[0])));
}

function sumLines(fs) { return fs.reduce((a, f) => a + (f.n || 0), 0); }
function sumCount(fs) { return fs.reduce((a, f) => a + (f.count || 1), 0); }
function fileLabel(f) { return f.count ? baseName(f.p) + '/' : baseName(f.p); }

function fileSub(fs) {
  if (!fs.length) return null;
  if (fs.length === 1) {
    const f = fs[0];
    return f.count ? { s: baseName(f.p) + '/', lc: `${f.count} fichiers` } : { s: baseName(f.p).replace(/\.java$/, ''), lc: `${f.n} l.` };
  }
  const code = fs.filter(f => !f.count);
  if (code.length === fs.length) return { s: `${fs.length} fichiers`, lc: `${sumLines(fs)} l.` };
  return { s: `${sumCount(fs)} fichiers`, lc: code.length ? `${sumLines(code)} l.` : '' };
}

function levelPath(lid) {
  const chain = [lid];
  while (PARENT[chain[0]]) chain.unshift(PARENT[chain[0]][0]);
  return chain;
}

function nw(n) { return n.w || NODE_W; }
function nh(n) { return n.h || NODE_H; }

/* ---------- mises en page des fichiers ---------- */

const FLOW_H = 48, FLOW_GAP = 18, SIDE_GAP = 90, SIDE_PAD = 12;

// Noms utilisés plusieurs fois : posés en colonne, à hauteur de ce qui les utilise.
function placeSides(lvl, sideX, mkEdge) {
  const N = lvl.nodes;
  const center = id => N[id].y + N[id].h / 2;
  const sides = Object.values(N).filter(n => n.side).map(n => {
    const ys = n.usedBy.map(center);
    return { n, want: ys.reduce((a, b) => a + b, 0) / ys.length - FLOW_H / 2 };
  }).sort((a, b) => a.want - b.want);
  let bottom = -Infinity;
  for (const s of sides) {
    Object.assign(s.n, { x: sideX, y: Math.max(s.want, bottom + SIDE_PAD), w: lvl.sideW, h: FLOW_H });
    bottom = s.n.y + FLOW_H;
    for (const u of s.n.usedBy) lvl.edges.push(mkEdge(s.n, N[u]));
  }
  return sides.length ? sides[0].n.y : null;
}

// Liste simple : parties de haut en bas.
function layoutFile(lvl) {
  lvl.edges = [];
  const sideX = lvl.flowW + SIDE_GAP;
  let y = 0;
  lvl.flow.forEach((id, i) => {
    Object.assign(lvl.nodes[id], { x: 0, y, w: lvl.flowW, h: FLOW_H });
    if (i > 0) lvl.edges.push({ x1: lvl.flowW / 2, y1: y - FLOW_GAP, x2: lvl.flowW / 2, y2: y, cls: 'seq' });
    y += FLOW_H + FLOW_GAP;
  });
  placeSides(lvl, sideX, (s, u) => ({ x1: sideX, y1: s.y + FLOW_H / 2, x2: lvl.flowW + 2, y2: u.y + FLOW_H / 2, cls: 'use' }));
  lvl.heads = [
    { x: 0, y: -14, label: 'Dans l’ordre du fichier, de haut en bas' },
    { x: sideX, y: -14, label: 'Utilisé plusieurs fois' },
  ];
}

// Algorigramme style DRAKON : on descend tant que c'est « oui », chaque « non » part à droite.
function layoutDrakon(lvl) {
  const N = lvl.nodes, W = lvl.flowW, h = FLOW_H, gap = 34, E = (lvl.edges = []);
  const hw = (W - 20) / 2;
  lvl.head.forEach((id, i) => Object.assign(N[id], { x: i * (hw + 20), y: 0, w: hw, h }));
  const top = h + 60, railX = W + 270, exits = [];
  let y = top, prev = null, branch = null;
  for (const id of lvl.flow) {
    const n = N[id];
    Object.assign(n, { x: 0, y, w: W, h });
    if (prev) E.push({ x1: W / 2, y1: prev.y + h, x2: W / 2, y2: y, cls: 'flow',
      text: prev.shape === 'cond' ? 'oui' : '', lx: W / 2 + 8, ly: prev.y + h + 13, left: true });
    if (branch) {
      const bx = branch.x + branch.w / 2, jy = y - 9;
      E.push({ x1: bx, y1: branch.y + h, x2: bx, y2: jy, cls: 'seg' });
      E.push({ x1: bx, y1: jy, x2: W / 2 + 4, y2: jy, cls: 'flow' });
      branch = null;
    }
    if (n.shape === 'cond') {
      const cy = y + h / 2;
      if (n.no === lvl.exit) {
        E.push({ x1: W, y1: cy, x2: railX, y2: cy, cls: 'seg', text: 'non', lx: W + 10, ly: cy - 6, left: true });
        exits.push(cy);
      } else {
        branch = N[n.no];
        Object.assign(branch, { x: W + 60, y, w: 190, h });
        E.push({ x1: W, y1: cy, x2: W + 58, y2: cy, cls: 'flow', text: 'non', lx: W + 10, ly: cy - 6, left: true });
      }
    }
    prev = n;
    y += h + gap;
  }
  Object.assign(N[lvl.exit], { x: railX - 105, y: prev.y, w: 210, h });
  if (exits.length) E.push({ x1: railX, y1: exits[0], x2: railX, y2: prev.y, cls: 'flow' });

  const sideX = -(lvl.sideW + 80);
  const sTop = placeSides(lvl, sideX, (s, u) => ({ x1: sideX + lvl.sideW, y1: s.y + h / 2, x2: u.x - 2, y2: u.y + h / 2, cls: 'use' }));
  lvl.heads = [
    { x: 0, y: -14, label: 'En-tête du fichier' },
    { x: 0, y: top - 14, label: 'Déroulé : on descend tant que la réponse est « oui »' },
  ];
  if (sTop !== null) lvl.heads.push({ x: sideX, y: Math.min(sTop, 0) - 14, label: 'Utilisé plusieurs fois' });
}

// Tableau : un fichier de déclarations, une ligne par élément déclaré.
const ROW_H = 28, THEAD_H = 30;
const CLASS_INFO = {
  Block: 'Bloc plein.', PillarBlock: 'Bloc qui se tourne selon la face posée, comme une bûche.',
  FenceBlock: 'Barrière : se connecte à ses voisines.', LeavesBlock: "Feuilles : disparaissent s'il n'y a plus de bûche proche.",
  StairsBlock: 'Escalier.', SlabBlock: 'Dalle : demi-bloc.', FenceGateBlock: 'Portillon.',
  DoorBlock: "Porte : deux blocs de haut, s'ouvre.", TrapdoorBlock: "Trappe : s'ouvre.",
  ButtonBlock: 'Bouton : envoie un signal redstone.', PressurePlateBlock: 'Plaque de pression : signal quand on marche dessus.',
};

function layoutTable(lvl) {
  const N = lvl.nodes, path = N[lvl.above[0]].path;
  let x = 0;
  lvl.cols.forEach(c => { c.x = x; x += c.w; });
  const W = (lvl.tableW = x);
  const aw = (W - 20) / 2;
  lvl.above.forEach((id, i) => Object.assign(N[id], { x: i * (aw + 20), y: 0, w: aw, h: FLOW_H }));
  const ty = (lvl.tableY = FLOW_H + 60);
  lvl.rows.forEach((r, i) => {
    N['r_' + r.name] = {
      row: r, odd: i % 2 === 1, t: r.name, s: r.cls, path, sections: [], ident: r.name,
      x: 0, y: ty + THEAD_H + i * ROW_H, w: W, h: ROW_H,
      role: `Bloc de type ${r.cls}, réglages copiés de Blocks.${r.copy}. ` +
        (r.fire ? `Brûle (${r.fire}). ` : 'Ne brûle pas. ') +
        (r.axe ? `Hache : devient ${r.axe}. ` : '') + `Onglet : ${r.tab}.` + (r.note ? ' ' + r.note : ''),
      uses: [[r.cls, CLASS_INFO[r.cls] || ''], [`Settings.copy(Blocks.${r.copy})`, 'Reprend dureté, son et résistance du bloc de chêne.']],
    };
  });
  const by = ty + THEAD_H + lvl.rows.length * ROW_H + 60;
  const bw = (W - 10 * (lvl.below.length - 1)) / lvl.below.length;
  lvl.below.forEach((id, i) => Object.assign(N[id], { x: i * (bw + 10), y: by, w: bw, h: FLOW_H }));
  lvl.edges = [];
  lvl.heads = [
    { x: 0, y: -14, label: 'Fonctions du fichier' },
    { x: 0, y: ty - 14, label: `Les ${lvl.rows.length} blocs : chaque ligne = un appel à register()` },
    { x: 0, y: by - 14, label: 'initialize() : règles appliquées au lancement (elles remplissent Brûle, Hache, Onglet)' },
  ];
}

function layoutLevel(lvl) {
  if (lvl.laid) return;
  lvl.laid = true;
  lvl.edges = lvl.edges || [];
  if (lvl.layout === 'file') layoutFile(lvl);
  else if (lvl.layout === 'drakon') layoutDrakon(lvl);
  else if (lvl.layout === 'table') layoutTable(lvl);
}

/* ---------- dessin d'un bloc ---------- */

function shapeOf(n) {
  const { x, y, w, h } = n;
  if (n.shape === 'cond') {
    const p = 14;
    return `<polygon class="sh" points="${x + p},${y} ${x + w - p},${y} ${x + w},${y + h / 2} ${x + w - p},${y + h} ${x + p},${y + h} ${x},${y + h / 2}"/>`;
  }
  const rx = n.shape === 'start' || n.shape === 'end' ? h / 2 : n.row ? 0 : 6;
  return `<rect class="sh" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
}

function drawWide(id, n, k) {
  const pad = n.shape === 'cond' ? 18 : n.shape ? 16 : 10;
  const icon = k === 'ext' ? '' :
    `<svg class="ico" x="${n.x + pad}" y="${n.y + 12}" width="10" height="10" viewBox="0 0 10 10">${ICONS[k]}</svg>`;
  return `<g class="node fnode${n.side ? ' side' : ''}" data-id="${id}">${shapeOf(n)}` + icon +
    `<text class="t" x="${n.x + pad + 18}" y="${n.y + 20}">${esc(n.s)}</text>` +
    `<text class="s mono" x="${n.x + pad + 18}" y="${n.y + 37}">${esc(n.t)}</text></g>`;
}

function drawRow(id, n, lvl) {
  return `<g class="node fnode row${n.odd ? ' odd' : ''}" data-id="${id}">${shapeOf(n)}` +
    lvl.cols.map(c => {
      const v = n.row[c.k];
      return `<text class="cell${c.mono ? ' mono' : ''}${v ? '' : ' none'}" x="${n.x + c.x + 10}" y="${n.y + 18}">${esc(v || '—')}</text>`;
    }).join('') + '</g>';
}

function tableHead(lvl) {
  if (lvl.layout !== 'table') return '';
  const y = lvl.tableY;
  return `<rect class="thead" x="0" y="${y}" width="${lvl.tableW}" height="${THEAD_H}"/>` +
    lvl.cols.map(c => `<text class="th" x="${c.x + 10}" y="${y + 19}">${esc(c.label)}</text>`).join('');
}

/* ---------- légende ---------- */

document.getElementById('key').innerHTML = ['file', 'folder', 'part'].map(k =>
  `<span><svg class="ico" width="12" height="12" viewBox="0 0 10 10">${ICONS[k]}</svg>${KIND_LABELS[k]}</span>`).join('') +
  `<span><i class="dashed"></i>${KIND_LABELS.ext}</span>` +
  `<span class="tip">Pastille <b>i</b> sur une flèche : comment les deux communiquent</span>`;

/* ---------- dessin du schéma ---------- */

function build() {
  const lvl = current();
  const wide = !!lvl.layout;
  zonesG.innerHTML = (lvl.zones || []).map(z =>
    `<rect class="zone" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="12"/>` +
    `<text class="zl" x="${z.x + 14}" y="${z.y + 22}">${z.label}</text>`).join('') +
    (lvl.heads || []).map(h => `<text class="zl" x="${h.x}" y="${h.y}">${esc(h.label)}</text>`).join('') +
    tableHead(lvl);

  edgesG.innerHTML = lvl.edges.map((e, i) => {
    const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2;
    return `<line${e.cls ? ` class="${e.cls}"` : ''} data-edge="${i}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/>` +
      (e.text ? `<text x="${e.lx}" y="${e.ly}"${e.left ? ' class="left"' : ''}>${e.text}</text>` : '') +
      (e.how ? `<line class="hit" data-edge="${i}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/>` +
        `<g class="einfo" data-edge="${i}"><circle cx="${mx}" cy="${my}" r="7.5"/><text x="${mx}" y="${my + 3.5}">i</text></g>` : '');
  }).join('');

  nodesG.innerHTML = Object.entries(lvl.nodes).map(([id, n]) => {
    const k = kindOf(n);
    if (n.row) return drawRow(id, n, lvl);
    if (wide) return drawWide(id, n, k);
    const icon = k === 'ext' ? '' :
      `<svg class="ico" x="${n.x + 7}" y="${n.y + 6}" width="10" height="10" viewBox="0 0 10 10">${ICONS[k]}</svg>`;
    const fsub = k === 'ext' ? null : fileSub(filesOf(trail[trail.length - 1], id));
    const sub = fsub ? fsub.s : n.s;
    return `<g class="node" data-id="${id}"><rect class="sh" x="${n.x}" y="${n.y}" width="${NODE_W}" height="${NODE_H}" rx="6"/>` +
      icon +
      (fsub && fsub.lc ? `<text class="lc" x="${n.x + NODE_W - 7}" y="${n.y + 14}">${fsub.lc}</text>` : '') +
      `<text class="t" x="${n.x + NODE_W / 2}" y="${n.y + 27}">${esc(n.t)}</text>` +
      `<text class="s${fsub ? ' mono' : ''}" x="${n.x + NODE_W / 2}" y="${n.y + 42}">${esc(sub)}</text></g>`;
  }).join('');
}

function paintStates() {
  const lvl = current();
  nodesG.querySelectorAll('.node').forEach(g => {
    const id = g.dataset.id;
    const n = lvl.nodes[id];
    const s = stateOf(n);
    g.classList.toggle('ext', s === 'ext');
    g.classList.toggle('warn', s === 'warn');
    g.classList.toggle('bad', s === 'bad');
    g.classList.toggle('group', hasChild(n));
    g.classList.toggle('sel', id === selected);
  });
  edgesG.querySelectorAll('.einfo').forEach(g => g.classList.toggle('sel', +g.dataset.edge === selectedEdge));
  const todo = countTodo();
  count.textContent = todo === 0 ? 'Tout est relu' : `${todo} à relire`;
  paintTree();
}

/* ---------- liste de tous les fichiers (à gauche) ---------- */

const treeEl = document.getElementById('tree');

function drawTree() {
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
    `<div class="tfoot">${FILES.some(f => !f.at) ? `<b>${FILES.filter(f => !f.at).length} fichier(s) pas encore sur la carte.</b> ` : 'Chaque fichier a sa place sur la carte. '}Clic : le montrer.</div>`;
}

function paintTree() {
  const lid = trail[trail.length - 1];
  const here = new Set(levelsUnder(lid));
  const sel = selected && current().nodes[selected] ? new Set(filesOf(lid, selected)) : new Set();
  treeEl.querySelectorAll('[data-fi]').forEach(b => {
    const f = FILES[+b.dataset.fi];
    b.classList.toggle('away', !f.at || !here.has(f.at.split(':')[0]));
    b.classList.toggle('lost', !f.at);
    b.classList.toggle('on', sel.has(f));
  });
}

treeEl.addEventListener('click', e => {
  const b = e.target.closest('[data-fi]');
  if (!b) return;
  const f = FILES[+b.dataset.fi];
  if (!f.at) {
    selected = null; selectedEdge = null;
    viewer = { node: null, path: f.p, from: null };
    codeEl.hidden = false;
    paintStates(); renderPanel(); renderCode();
    return;
  }
  const [lid, id] = f.at.split(':');
  trail = levelPath(lid);
  selectedEdge = null;
  if (viewer) { viewer = null; codeEl.hidden = true; }
  selected = id;
  show();
});

/* ---------- panneau d'infos ---------- */

function list(items, cls) {
  return items.length ? `<ul class="${cls}">${items.map(i => `<li>${i}</li>`).join('')}</ul>` : '';
}

function renderPanel() {
  if (viewer) { panel.hidden = true; return; }
  const lvl = current();

  if (selectedEdge !== null) {
    const e = lvl.edges[selectedEdge];
    const from = lvl.nodes[e.from], to = lvl.nodes[e.to];
    panel.hidden = false;
    panel.innerHTML = `<button type="button" class="close" data-act="close" aria-label="Fermer">×</button>` +
      `<div class="head"><h2>${from.t} → ${to.t}</h2></div>` +
      `<p>${e.text ? `« ${e.text} »` : ''}</p>` +
      `<h3>Comment ils communiquent</h3><p class="how">${e.how}</p>`;
    return;
  }

  const n = selected && lvl.nodes[selected];
  panel.hidden = !n;
  if (!n) return;
  const st = stateOf(n);
  const k = kindOf(n);

  let html = `<button type="button" class="close" data-act="close" aria-label="Fermer">×</button>` +
    `<div class="head"><h2>${n.t}</h2><span class="badge ${st}">${LABELS[st]}</span></div>`;

  const fs = k === 'ext' ? [] : filesOf(trail[trail.length - 1], selected);
  if (k !== 'ext') {
    const what = fs.length > 1 ? `${sumCount(fs)} fichiers` : k === 'part' ? (n.path ? `Partie du fichier ${baseName(n.path)}` : 'Partie')
      : k === 'folder' ? `Dossier ${baseName(n.path)}` : `Fichier ${baseName(n.path)}`;
    html += `<div class="kind"><svg class="ico" width="12" height="12" viewBox="0 0 10 10">${ICONS[k]}</svg>${what}</div>`;
  }
  html += `<p>${n.role}</p>`;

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

  if (n.review) {
    html += `<h3>Avis sur le code <span class="verdict ${n.review.verdict}">${VERDICTS[n.review.verdict]}</span></h3>` +
      list(n.review.good, 'good') + list(n.review.watch, 'watch') +
      '<p class="note">Avis écrit par une IA : à vérifier avec le code.</p>';
  }

  html += '<div class="actions">';
  if (hasChild(n)) html += '<button type="button" data-act="zoom">Zoomer dedans</button>';
  if (n.path) html += '<button type="button" data-act="code">Voir le code</button>';
  if (st !== 'ok') html += '<button type="button" data-act="read">Marquer relu</button>';
  html += '</div>';
  html += `<div class="tip">${hasChild(n) ? 'Double-clic : zoomer dans ce bloc.' : 'Double-clic : voir le code.'}</div>`;
  panel.innerHTML = html;
}

/* ---------- lecteur de code ---------- */

const codeCache = {};

function fixMojibake(t) {
  return t.replace(/[Â-ô][\u0080-¿]+/g, m => {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(m, c => c.charCodeAt(0)));
    } catch (e) { return m; }
  });
}

async function loadText(path) {
  if (codeCache[path]) return codeCache[path];
  const r = await fetch('/code/' + encodeURI(path));
  if (!r.ok) throw new Error('fichier introuvable');
  const t = fixMojibake(await r.text());
  codeCache[path] = t;
  return t;
}

function parseSections(lines) {
  const marks = [];
  lines.forEach((l, i) => {
    const m = l.match(/\[\[(\w+)\]\]/);
    if (!m) return;
    const start = i > 0 && /^\s*\/\/\s*={5,}/.test(lines[i - 1]) ? i - 1 : i;
    marks.push({ id: m[1], start });
  });
  const ranges = {};
  const imp = lines.map((l, i) => (/^import\s/.test(l) ? i : -1)).filter(i => i >= 0);
  if (imp.length) ranges.imports = [[imp[0], imp[imp.length - 1]]];
  marks.forEach((m, idx) => {
    let end = (idx + 1 < marks.length ? marks[idx + 1].start : lines.length) - 1;
    const indent = lines[m.start].length - lines[m.start].trimStart().length;
    const closesOuter = l => /^\s*}\s*$/.test(l) && l.length - l.trimStart().length < indent;
    while (end > m.start && (lines[end].trim() === '' || closesOuter(lines[end]))) end--;
    (ranges[m.id] = ranges[m.id] || []).push([m.start, end]);
  });
  return ranges;
}

function nodeRanges(n, sections, lines) {
  const out = [];
  for (const id of n.sections || []) for (const r of sections[id] || []) out.push(r);
  if (n.ident && lines) {
    const re = new RegExp('\\b' + n.ident + '\\b');
    lines.forEach((l, i) => { if (re.test(l)) out.push([i, i]); });
  }
  return out;
}

function changedRanges(path, sections, lines) {
  const out = [];
  for (const lvl of Object.values(LEVELS)) {
    for (const n of Object.values(lvl.nodes)) {
      if (n.state === 'ext' || hasChild(n) || n.path !== path || !n.sections) continue;
      if (n.state === 'warn' || n.state === 'bad') out.push(...nodeRanges(n, sections, lines));
    }
  }
  return out;
}

const TOKEN = /(\/\/.*$)|("(?:[^"\\]|\\.)*")|(@\w+)|\b(package|import|public|private|protected|static|final|class|interface|extends|implements|void|new|return|if|else|null|true|false|this|super|int|boolean|String|throws|try|catch)\b|(\b\d+\b)/g;

function highlight(line) {
  let out = '', last = 0, m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(line))) {
    out += esc(line.slice(last, m.index));
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'a' : m[4] ? 'k' : 'n';
    let text = esc(m[0]);
    if (m[1]) text = text.replace(/\[\[(\w+)\]\]/g, '<span class="tag">$1</span>');
    out += `<span class="${cls}">${text}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(line.slice(last));
}

function inRanges(i, ranges) { return ranges.some(([a, b]) => i >= a && i <= b); }

async function openCode(n, path) {
  const target = path || n.path;
  viewer = { node: n, path: target, from: path ? n.path : null };
  selectedEdge = null;
  codeEl.hidden = false;
  renderPanel();
  await renderCode();
}

async function renderCode() {
  const { node, path, from } = viewer;
  const sameAsNode = node && node.path === path;
  const st = node ? stateOf(node) : 'ok';

  let head = `<div class="chead"><div class="ctitle"><strong>${esc(node ? node.t : baseName(path))}</strong>` +
    `<span>${esc(path)}</span></div><div class="cbtns">`;
  if (from && from !== path) head += '<button type="button" data-act="up">← Retour</button>';
  head += '<button type="button" data-act="copy">Copier le chemin</button>';
  if (sameAsNode && st !== 'ok') head += '<button type="button" data-act="read">Marquer relu</button>';
  head += '<button type="button" data-act="cclose" aria-label="Fermer">×</button></div></div>';

  codeEl.innerHTML = head + '<div class="cbody" id="cbody"><p class="hint">Chargement…</p></div>';
  const body = document.getElementById('cbody');

  try {
    if (isDir(path)) {
      const r = await fetch('/list/' + encodeURI(path));
      if (!r.ok) throw new Error('dossier introuvable');
      const items = await r.json();
      body.innerHTML = '<ul class="files">' + items.map(it =>
        `<li><button type="button" data-open="${esc(path.replace(/\/$/, '') + '/' + it.name)}">` +
        `<svg class="ico" width="12" height="12" viewBox="0 0 10 10">${it.dir ? ICONS.folder : ICONS.file}</svg>${esc(it.name)}</button></li>`).join('') + '</ul>';
      return;
    }

    if (/\.(png|jpe?g|gif|webp)$/i.test(path)) {
      body.innerHTML = `<div class="img"><img src="/code/${encodeURI(path)}" alt="${esc(baseName(path))}"></div>`;
      return;
    }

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

    const first = body.querySelector('.ln.mine');
    if (first) body.scrollTop = Math.max(0, first.offsetTop - 80);
  } catch (err) {
    body.innerHTML = `<p class="hint">Impossible de lire ce fichier (${esc(err.message)}). Le serveur server.py est-il lancé ?</p>`;
  }
}

function closeCode() {
  viewer = null;
  codeEl.hidden = true;
  renderPanel();
}

codeEl.addEventListener('click', e => {
  const open = e.target.closest('[data-open]');
  if (open && viewer) { openCode(viewer.node, open.dataset.open); return; }
  const act = e.target.dataset && e.target.dataset.act;
  if (!act || !viewer) return;
  if (act === 'cclose') closeCode();
  else if (act === 'up') openCode(viewer.node, null);
  else if (act === 'copy') {
    navigator.clipboard.writeText(nativePath(viewer.path)).then(() => { e.target.textContent = 'Chemin copié'; });
  } else if (act === 'read') {
    markRead(viewer.node);
    paintStates();
    renderCode();
  }
});

/* ---------- barre du haut ---------- */

function drawCrumbs() {
  crumbs.innerHTML = trail.map((id, i) => {
    const title = LEVELS[id].title;
    const sep = i > 0 ? '<span class="sep">›</span>' : '';
    return sep + (i === trail.length - 1
      ? `<span class="here">${title}</span>`
      : `<button type="button" data-crumb="${i}">${title}</button>`);
  }).join('');
}

/* ---------- caméra (déplacer / zoomer) ---------- */

function applyView() {
  world.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.k})`);
  const g = GRID * view.k;
  stage.style.backgroundSize = `${g}px ${g}px`;
  stage.style.backgroundPosition = `${view.x}px ${view.y}px`;
  zpct.textContent = Math.round(view.k * 100) + '%';
}

function fit() {
  const lvl = current();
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
  const W = stage.clientWidth, H = stage.clientHeight;
  const padL = treeEl.getClientRects().length ? treeEl.offsetWidth + 40 : 40, padR = W > 900 ? 380 : 40, padT = 80, padB = 80;
  const bw = maxX - minX, bh = maxY - minY;
  const kw = (W - padL - padR) / bw;
  let k = Math.max(0.2, Math.min(kw, (H - padT - padB) / bh, 1.4));
  let tall = false;
  if (lvl.layout && k < 0.75) { k = 0.75; tall = true; }
  view.k = k;
  view.x = padL + Math.max(0, (W - padL - padR - bw * k) / 2) - minX * k;
  view.y = tall ? padT - minY * k : padT + (H - padT - padB - bh * k) / 2 - minY * k;
  applyView();
}

function zoomAt(mx, my, factor) {
  const nk = Math.min(4, Math.max(0.15, view.k * factor));
  const f = nk / view.k;
  view.x = mx - (mx - view.x) * f;
  view.y = my - (my - view.y) * f;
  view.k = nk;
  applyView();
}

stage.addEventListener('wheel', e => {
  e.preventDefault();
  const r = stage.getBoundingClientRect();
  zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
}, { passive: false });

let drag = null;
let suppressClick = false;

stage.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  drag = { sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y, moved: false };
});

window.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
  if (!drag.moved && Math.hypot(dx, dy) < 5) return;
  drag.moved = true;
  stage.classList.add('panning');
  view.x = drag.ox + dx;
  view.y = drag.oy + dy;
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

/* ---------- actions ---------- */

function show() {
  build();
  fit();
  paintStates();
  renderPanel();
  drawCrumbs();
}

function select(id) {
  selected = id;
  selectedEdge = null;
  const n = id && current().nodes[id];
  if (viewer) {
    if (n && n.path && n.state !== 'ext') { openCode(n); paintStates(); return; }
    viewer = null;
    codeEl.hidden = true;
  }
  paintStates();
  renderPanel();
}

function selectEdge(i) {
  selected = null;
  selectedEdge = i;
  if (viewer) { viewer = null; codeEl.hidden = true; }
  paintStates();
  renderPanel();
}

function open(id) {
  const n = current().nodes[id];
  if (n.state === 'ext') return;
  if (hasChild(n)) {
    trail.push(n.child);
    selected = null;
    selectedEdge = null;
    closeCode();
    show();
  } else if (n.path) {
    openCode(n);
  }
}

function goTo(i) {
  trail = trail.slice(0, i + 1);
  selected = null;
  selectedEdge = null;
  closeCode();
  show();
}

let lastClick = { id: null, time: 0 };
stage.addEventListener('click', e => {
  if (suppressClick) return;
  const edge = e.target.closest('[data-edge]');
  if (edge && edge.closest('.einfo, .hit')) { selectEdge(+edge.dataset.edge); return; }
  const g = e.target.closest('.node');
  if (!g) { select(null); return; }
  const id = g.dataset.id;
  const now = Date.now();
  if (lastClick.id === id && now - lastClick.time < 400) {
    lastClick = { id: null, time: 0 };
    open(id);
  } else {
    lastClick = { id, time: now };
    select(id);
  }
});

crumbs.addEventListener('click', e => {
  const b = e.target.closest('[data-crumb]');
  if (b) goTo(+b.dataset.crumb);
});

panel.addEventListener('click', e => {
  const fb = e.target.closest('[data-file]');
  if (fb && selected) { openCode(current().nodes[selected], fb.dataset.file); return; }
  const act = e.target.dataset && e.target.dataset.act;
  if (!act) return;
  if (act === 'close') { select(null); return; }
  const n = selected && current().nodes[selected];
  if (!n) return;
  if (act === 'zoom') open(selected);
  else if (act === 'code') openCode(n);
  else if (act === 'read') { markRead(n); paintStates(); renderPanel(); }
});

document.getElementById('zin').onclick = () => zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, 1.25);
document.getElementById('zout').onclick = () => zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, 0.8);
document.getElementById('zfit').onclick = fit;

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { viewer ? closeCode() : select(null); }
  if (e.key === '0') fit();
});

/* ---------- chargement du projet ---------- */

const errorsEl = document.getElementById('errors');

async function loadProject() {
  const r = await fetch('/api/project');
  if (!r.ok) throw new Error('serveur injoignable');
  const data = await r.json();
  CONFIG = data.config || {};
  PROJECT_DIR = data.dir;
  LEVELS = data.levels;
  LOAD_ERRORS = [...data.errors];
  linkParents();
  for (const [id, lvl] of Object.entries(LEVELS)) {
    try { layoutLevel(lvl); } catch (err) { LOAD_ERRORS.push(`${id}.json : ${err.message}`); delete LEVELS[id]; }
  }
  FILES = attachFiles(data.files);
  document.title = (CONFIG.name || 'Projet') + ' - lecteur de code';
  const root = CONFIG.root || 'root';
  if (!LEVELS[root]) LOAD_ERRORS.push(`Niveau de départ « ${root} » introuvable dans .docia/levels/`);
  trail = trail.filter(id => LEVELS[id]);
  if (!trail.length && LEVELS[root]) trail = [root];
  errorsEl.hidden = !LOAD_ERRORS.length;
  errorsEl.innerHTML = LOAD_ERRORS.map(e => `<div>${esc(e)}</div>`).join('');
}

loadProject().then(() => {
  drawTree();
  if (trail.length) show();
}).catch(err => {
  errorsEl.hidden = false;
  errorsEl.textContent = 'Impossible de charger le projet : ' + err.message;
});
