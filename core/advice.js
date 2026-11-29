// Couverture de la carte : chaque fichier et dossier du projet doit être décrit (module pur, sans disque).
// Renvoie des lignes « à compléter » ; liste vide = carte complète.
import { state } from './state.js';
import { isWide } from './layout/index.js';

export const CODE = /\.(java|kt|kts|py|js|mjs|cjs|ts|tsx|jsx|cs|go|rs|rb|php|c|cc|cpp|h|hpp|swift|dart|lua|html|vue|svelte|sh|ps1|gradle)$/i;
export const DETAIL_MIN = 15; // lignes à partir desquelles un fichier de code a sa vue de détail
const PLACEHOLDER = /à écrire|à compléter|todo/i;

const dirOf = p => p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '';
const clean = p => p.replace(/\/$/, '');

// [[described]]
// Chemins décrits : path et files de chaque bloc (hors parties de fichier), avec le bloc qui les décrit.
function described() {
  const out = new Map();
  for (const [lid, lvl] of Object.entries(state.LEVELS)) {
    for (const [id, n] of Object.entries(lvl.nodes)) {
      if (n.row || n.state === 'ext') continue;
      for (const p of [n.path, ...(n.files || [])]) if (p && !out.has(clean(p))) out.set(clean(p), { key: `${lid}:${id}`, n });
    }
  }
  return out;
}

// [[coverage]]
export function coverage(files, max = 40) {
  const out = [];
  const desc = described();
  const has = p => desc.has(p);

  // 1. Descriptions vides ou laissées « à écrire ».
  for (const [lid, lvl] of Object.entries(state.LEVELS)) {
    for (const [id, n] of Object.entries(lvl.nodes)) {
      if (!n.row && (!n.role || PLACEHOLDER.test(n.role))) out.push(`${lid}:${id} « ${n.t} » : description (role) vide ou à écrire`);
    }
  }

  // 2. Fichiers de code : un bloc chacun, et une vue de détail s'ils dépassent DETAIL_MIN lignes.
  const missingFile = [], missingDetail = [];
  for (const f of files) {
    if (!CODE.test(f.p)) continue;
    const d = desc.get(f.p);
    if (!d) missingFile.push(f.p);
    else if (f.n >= DETAIL_MIN && !hasDetail(f.p, d)) missingDetail.push(`${f.p} (${f.n} l., bloc ${d.key})`);
  }

  // 3. Dossiers qui contiennent des fichiers : décrits par un bloc (path ou files), ou tous leurs fichiers décrits.
  const byDir = new Map();
  for (const f of files) (byDir.get(dirOf(f.p)) || byDir.set(dirOf(f.p), []).get(dirOf(f.p))).push(f.p);
  const missingDir = [], missingRoot = [];
  for (const [dir, ps] of byDir) {
    if (ps.every(has)) continue;
    if (dir === '') missingRoot.push(...ps.filter(p => !has(p)));
    else if (!has(dir)) missingDir.push(`${dir}/ (${ps.length} fichier(s))`);
  }

  const list = (title, items) => { if (items.length) out.push(`${title} (${items.length}) : ${items.slice(0, max).join(', ')}${items.length > max ? ', …' : ''}`); };
  list('fichiers de code sans bloc à eux', missingFile);
  list(`fichiers de code de ${DETAIL_MIN} lignes ou plus sans vue de détail (« child » du bloc)`, missingDetail);
  list('dossiers sans bloc qui les décrit (path ou files d\'un bloc)', missingDir);
  list('fichiers à la racine non décrits (bloc, ou « ignore » de docia.json)', missingRoot);
  return out;
}

// [[hasDetail]]
// Un fichier a sa vue de détail si son bloc ouvre une vue, ou s'il est lui-même dans une vue de détail.
function hasDetail(path, d) {
  if (d.n.child && state.LEVELS[d.n.child]) return true;
  return Object.values(state.LEVELS).some(lvl => isWide(lvl) && Object.values(lvl.nodes).some(n => n.path === path));
}

// [[undescribedDirs]]
// Dossiers que la carte doit encore décrire (mêmes règles que « coverage ») : sert à les repérer dans l'explorateur.
export function undescribedDirs(files) {
  const desc = described();
  const byDir = new Map();
  for (const f of files) (byDir.get(dirOf(f.p)) || byDir.set(dirOf(f.p), []).get(dirOf(f.p))).push(f.p);
  const out = new Set();
  for (const [dir, ps] of byDir) if (dir !== '' && !ps.every(p => desc.has(p)) && !desc.has(dir)) out.add(dir);
  return out;
}
