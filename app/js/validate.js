// Vérifie le format .docia (docia.json + vues) et renvoie une liste d'erreurs lisibles.
// Pur : aucun accès au DOM ni au disque, utilisable dans l'app, les tests et l'outil en ligne de commande.

const STATES = ['ok', 'warn', 'bad', 'ext'];
const SHAPES = ['cond', 'start', 'end'];
const LAYOUTS = ['file', 'drakon', 'table', 'graph'];
const VERDICTS = ['ok', 'watch'];

const isStr = v => typeof v === 'string';
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const isStrList = v => Array.isArray(v) && v.every(isStr);

// [[validateConfig]]
// Réglages du projet.
export function validateConfig(cfg) {
  const out = [];
  const err = msg => out.push(`docia.json : ${msg}`);
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) { err('doit être un objet JSON'); return out; }
  if ('name' in cfg && !isStr(cfg.name)) err('« name » doit être un texte');
  if ('root' in cfg && !isStr(cfg.root)) err('« root » doit être un id de vue');
  if ('ignore' in cfg && !isStrList(cfg.ignore)) err('« ignore » doit être une liste de chemins');
  if ('groups' in cfg && !(Array.isArray(cfg.groups) && cfg.groups.every(g => Array.isArray(g) && g.length === 2 && g.every(isStr)))) {
    err('« groups » doit être une liste de paires [nom, préfixe de chemin]');
  }
  return out;
}

// [[validateNode]]
// Un bloc : champs connus et liens vers d'autres blocs ou vues.
function validateNode(id, n, lvl, levels, err) {
  const at = `bloc « ${id} »`;
  if (!n || typeof n !== 'object') { err(`${at} doit être un objet`); return; }
  if (!isStr(n.t)) err(`${at} : titre « t » manquant`);
  if (!isStr(n.role)) err(`${at} : « role » manquant (phrase qui explique le bloc)`);
  if ('state' in n && !STATES.includes(n.state)) err(`${at} : « state » doit valoir ${STATES.join(', ')}`);
  if ('shape' in n && !SHAPES.includes(n.shape)) err(`${at} : « shape » doit valoir ${SHAPES.join(', ')}`);
  if ('path' in n && !isStr(n.path)) err(`${at} : « path » doit être un chemin`);
  if ('files' in n && !isStrList(n.files)) err(`${at} : « files » doit être une liste de chemins`);
  if ('sections' in n && !isStrList(n.sections)) err(`${at} : « sections » doit être une liste d'ids [[...]]`);
  if ('names' in n && !isStrList(n.names)) err(`${at} : « names » doit être une liste de textes`);
  if ('uses' in n && !(Array.isArray(n.uses) && n.uses.every(u => Array.isArray(u) && u.length === 2 && u.every(isStr)))) {
    err(`${at} : « uses » doit être une liste de paires [nom, explication]`);
  }
  if ('child' in n && !levels[n.child]) err(`${at} : vue enfant « ${n.child} » introuvable`);
  if ('usedBy' in n && !(isStrList(n.usedBy) && n.usedBy.every(u => lvl.nodes[u]))) err(`${at} : « usedBy » cite un bloc inconnu`);
  if (n.side && !(Array.isArray(n.usedBy) && n.usedBy.length)) err(`${at} : un bloc « side » doit avoir « usedBy »`);
  if ('col' in n && !(Number.isInteger(n.col) && n.col >= 0)) err(`${at} : « col » doit être un entier ≥ 0`);
  if ('no' in n && !lvl.nodes[n.no]) err(`${at} : « no » cite un bloc inconnu « ${n.no} »`);
  // Avis de relecture.
  if ('review' in n) {
    const r = n.review;
    if (!r || !VERDICTS.includes(r.verdict)) err(`${at} : « review.verdict » doit valoir ${VERDICTS.join(' ou ')}`);
    else if (!isStrList(r.good || []) || !isStrList(r.watch || [])) err(`${at} : « review.good » et « review.watch » sont des listes de textes`);
  }
  // Sans mise en page automatique, la position est écrite à la main.
  if (!lvl.layout && !(isNum(n.x) && isNum(n.y))) err(`${at} : x et y requis (vue sans « layout »)`);
}

// [[checkIds]]
// Liste d'ids qui doivent tous exister dans la vue.
function checkIds(lvl, key, err, { min = 0 } = {}) {
  const ids = lvl[key];
  if (!isStrList(ids)) { err(`« ${key} » doit être une liste d'ids de blocs`); return; }
  if (ids.length < min) err(`« ${key} » doit contenir au moins ${min} bloc(s)`);
  for (const id of ids) if (!lvl.nodes[id]) err(`« ${key} » cite un bloc inconnu « ${id} »`);
}

// [[validateLayout]]
// Champs propres à chaque mise en page.
function validateLayout(lvl, err) {
  if (lvl.layout === 'file' || lvl.layout === 'drakon') {
    if (!isNum(lvl.flowW)) err('« flowW » (largeur de la colonne) requis');
    if (!isNum(lvl.sideW)) err('« sideW » (largeur de la colonne « utilisé plusieurs fois ») requis');
    checkIds(lvl, 'flow', err, { min: 1 });
  }
  if (lvl.layout === 'drakon') {
    checkIds(lvl, 'head', err);
    if (!isStr(lvl.exit) || !lvl.nodes[lvl.exit]) err('« exit » doit citer le bloc de sortie');
    for (const id of lvl.flow || []) {
      const n = lvl.nodes[id];
      if (n && n.shape === 'cond' && !n.no) err(`condition « ${id} » sans « no » (où va la réponse « non »)`);
    }
  }
  if (lvl.layout === 'graph') validateGraph(lvl, err);
  if (lvl.layout === 'table') {
    checkIds(lvl, 'above', err, { min: 1 });
    checkIds(lvl, 'below', err, { min: 1 });
    const first = lvl.nodes[(lvl.above || [])[0]];
    if (first && !isStr(first.path)) err('le premier bloc de « above » doit avoir « path » (le fichier du tableau)');
    if (!(Array.isArray(lvl.cols) && lvl.cols.length && lvl.cols.every(c => isStr(c.k) && isStr(c.label) && isNum(c.w)))) {
      err('« cols » doit être une liste de { k, label, w }');
    }
    if (!(Array.isArray(lvl.rows) && lvl.rows.every(r => r && isStr(r.name)))) err('« rows » doit être une liste d\'objets avec « name »');
  }
}

// [[validateGraph]]
// Vue « graph » : liens entre blocs et zones listant leurs blocs (aucune coordonnée).
function validateGraph(lvl, err) {
  if ('edges' in lvl) err('vue « graph » : écrire « links » (from/to), pas « edges »');
  if ('links' in lvl && !Array.isArray(lvl.links)) { err('« links » doit être une liste'); return; }
  (lvl.links || []).forEach((l, i) => {
    const at = `lien n°${i + 1}`;
    for (const k of ['from', 'to']) if (!l || !lvl.nodes[l[k]]) err(`${at} : « ${k} » doit citer un bloc existant`);
    if (l && l.from === l.to) err(`${at} : un bloc ne peut pas pointer sur lui-même`);
  });
  const seen = new Set();
  (lvl.zones || []).forEach((z, i) => {
    if (!z || !isStr(z.label) || !isStrList(z.nodes)) { err(`zone n°${i + 1} : « label » et « nodes » (ids) requis`); return; }
    for (const id of z.nodes) {
      if (!lvl.nodes[id]) err(`zone « ${z.label} » : bloc inconnu « ${id} »`);
      if (seen.has(id)) err(`bloc « ${id} » dans deux zones`);
      seen.add(id);
    }
  });
}

// [[validateEdgesZones]]
// Flèches et zones d'une vue sans mise en page.
function validateEdgesZones(lvl, err) {
  if ('edges' in lvl && !Array.isArray(lvl.edges)) { err('« edges » doit être une liste'); return; }
  (lvl.edges || []).forEach((e, i) => {
    const at = `flèche n°${i + 1}`;
    if (!['x1', 'y1', 'x2', 'y2'].every(k => isNum(e[k]))) err(`${at} : x1, y1, x2, y2 requis`);
    for (const k of ['from', 'to']) if (k in e && !lvl.nodes[e[k]]) err(`${at} : « ${k} » cite un bloc inconnu « ${e[k]} »`);
    if (e.how && !(e.from && e.to)) err(`${at} : « how » demande « from » et « to »`);
  });
  (lvl.zones || []).forEach((z, i) => {
    if (!['x', 'y', 'w', 'h'].every(k => isNum(z[k])) || !isStr(z.label)) err(`zone n°${i + 1} : x, y, w, h et label requis`);
  });
}

// [[validateLevel]]
// Une vue entière.
export function validateLevel(id, lvl, levels) {
  const out = [];
  const err = msg => out.push(`${id}.json : ${msg}`);
  if (!lvl || typeof lvl !== 'object') { err('doit être un objet JSON'); return out; }
  if (!isStr(lvl.title)) err('« title » manquant');
  if (!lvl.nodes || typeof lvl.nodes !== 'object' || !Object.keys(lvl.nodes).length) { err('« nodes » doit contenir au moins un bloc'); return out; }
  if ('layout' in lvl && !LAYOUTS.includes(lvl.layout)) { err(`« layout » doit valoir ${LAYOUTS.join(', ')}`); return out; }
  for (const [nid, n] of Object.entries(lvl.nodes)) validateNode(nid, n, lvl, levels, err);
  if (lvl.layout) validateLayout(lvl, err);
  else validateEdgesZones(lvl, err);
  return out;
}

// [[validateProject]]
// Tout le projet : réglages, chaque vue, vue de départ, boucles entre vues.
export function validateProject(cfg, levels) {
  const out = validateConfig(cfg);
  for (const [id, lvl] of Object.entries(levels)) out.push(...validateLevel(id, lvl, levels));
  const root = (cfg && cfg.root) || 'root';
  if (!levels[root]) out.push(`Vue de départ « ${root} » introuvable dans .docia/levels/`);
  for (const c of findCycles(levels)) out.push(`Boucle entre vues : ${c.path.join(' → ')} (bloc « ${c.node} » de ${c.level}.json)`);
  return out;
}

// [[findCycles]]
// Liens « child » qui referment une boucle de vues (une vue qui s'ouvre elle-même, même indirectement).
export function findCycles(levels) {
  const found = [], seen = new Set();
  const walk = (lid, stack) => {
    if (seen.has(lid) || !levels[lid] || !levels[lid].nodes) return;
    seen.add(lid);
    for (const [nid, n] of Object.entries(levels[lid].nodes)) {
      if (!n || !n.child) continue;
      if ([...stack, lid].includes(n.child)) found.push({ level: lid, node: nid, path: [...stack, lid, n.child] });
      else walk(n.child, [...stack, lid]);
    }
  };
  for (const lid of Object.keys(levels)) walk(lid, []);
  return found;
}
