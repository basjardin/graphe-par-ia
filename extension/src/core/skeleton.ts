// Squelette du projet pour l'IA : texte compact fait par un script (fichiers, symboles, liens entre dossiers).
// L'IA le lit à la place des fichiers : peu de tokens, et la liste des fichiers est exacte.
import { indexFiles, resolveImport } from './links';
import type { Outline } from './outline';

export interface Entry { path: string; outline: Outline }
interface Node { path: string; o: Outline; deps: string[]; usedBy: number }

const DEPTH = 2;
const TEST = /(^|\/)(tests?|spec|__tests__)\/|\.(test|spec)\.|_test\./i;
const groupOf = (p: string): string => p.split('/').slice(0, -1).slice(0, DEPTH).join('/') || '.';
const baseOf = (p: string): string => p.slice(p.lastIndexOf('/') + 1);
const extOf = (p: string): string => (baseOf(p).includes('.') ? baseOf(p).slice(baseOf(p).lastIndexOf('.')) : baseOf(p));
const quiet = (n: Node): boolean => TEST.test(n.path) || (!n.o.symbols.length && !n.o.doc);

function link(entries: Entry[]): Node[] {
  const ix = indexFiles(entries.map(e => e.path));
  const nodes: Node[] = entries.map(e => ({ path: e.path, o: e.outline, deps: [], usedBy: 0 }));
  // Même phrase dans plusieurs fichiers (licence, en-tête type) : inutile, on l'enlève.
  const seen = new Map<string, number>();
  for (const n of nodes) if (n.o.doc) seen.set(n.o.doc, (seen.get(n.o.doc) ?? 0) + 1);
  for (const n of nodes) if ((seen.get(n.o.doc) ?? 0) >= 3) n.o = { ...n.o, doc: '' };
  const by = new Map(nodes.map(n => [n.path, n]));
  for (const n of nodes) {
    const set = new Set<string>();
    for (const spec of n.o.imports) {
      const t = resolveImport(n.path, spec, ix, n.o.classPerFile);
      if (t) set.add(t);
    }
    n.deps = [...set];
    for (const t of n.deps) { const x = by.get(t); if (x) x.usedBy++; }
  }
  return nodes;
}

// « Dossier A → dossier B : n imports », sans les tests (ils importent tout et noient le reste).
function folderLinks(nodes: Node[]): string[] {
  const count = new Map<string, number>();
  for (const n of nodes) {
    if (TEST.test(n.path)) continue;
    for (const d of n.deps) {
      const a = groupOf(n.path);
      const b = groupOf(d);
      if (a !== b) count.set(`${a} → ${b}`, (count.get(`${a} → ${b}`) ?? 0) + 1);
    }
  }
  return [...count].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 80).map(([k, v]) => `${k} : ${v}`);
}

function exts(list: Node[]): string {
  const c = new Map<string, number>();
  for (const n of list) c.set(extOf(n.path), (c.get(extOf(n.path)) ?? 0) + 1);
  return [...c].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([e, k]) => `${e}×${k}`).join(' ');
}

function symbols(n: Node, max: number): string {
  const order = { type: 0, fn: 1, val: 2 };
  const list = [...n.o.symbols].sort((a, b) => order[a.kind] - order[b.kind]);
  const shown = list.slice(0, max).map(s => (s.kind === 'fn' ? `${s.name}()` : s.name));
  return shown.join(', ') + (list.length > max ? ` +${list.length - max}` : '');
}

function fileLine(n: Node, rel: string, full: boolean): string {
  const doc = n.o.doc ? ` — ${n.o.doc.slice(0, full ? 110 : 60)}` : '';
  const syms = symbols(n, full ? 10 : 3);
  const used = n.usedBy >= 3 ? ` ← ${n.usedBy}` : '';
  const uses = full && n.deps.length ? ` → ${n.deps.slice(0, 6).map(baseOf).join(', ')}` : '';
  return `${rel} (${n.o.lines} l)${doc}${syms ? ` | ${syms}` : ''}${used}${uses}`;
}

export interface Skeleton { index: string; parts: Map<string, string> } // parts : nom de fichier -> texte détaillé d'un dossier
const slug = (g: string): string => `${g === '.' ? '_racine' : g.replaceAll('/', '__')}.md`;
const relOf = (g: string, n: Node): string => (g === '.' ? n.path : n.path.slice(g.length + 1));
const NL = '\n';
// Les plus utilisés d'abord : ce sont les fichiers centraux du dossier.
const central = (list: Node[]): Node[] => list.filter(n => !quiet(n)).sort((a, b) => b.usedBy - a.usedBy || b.o.lines - a.o.lines);

// Liens d'un dossier vers les autres et inversement.
function linksOf(g: string, nodes: Node[]): string[] {
  const out = new Map<string, number>();
  const inn = new Map<string, number>();
  for (const n of nodes) {
    if (TEST.test(n.path)) continue;
    for (const d of n.deps) {
      const a = groupOf(n.path);
      const b = groupOf(d);
      if (a === b) continue;
      if (a === g) out.set(b, (out.get(b) ?? 0) + 1);
      if (b === g) inn.set(a, (inn.get(a) ?? 0) + 1);
    }
  }
  const fmt = (m: Map<string, number>): string => [...m].sort((x, y) => y[1] - x[1]).slice(0, 15).map(([k, v]) => `${k} (${v})`).join(', ') || 'aucun';
  return [`utilise : ${fmt(out)}`, `utilisé par : ${fmt(inn)}`];
}

// Texte détaillé d'un dossier : tous ses fichiers, avec déclarations et liens.
function part(g: string, list: Node[], nodes: Node[]): string {
  const rest = list.filter(quiet);
  const lines = [`# ${g} (${list.length} fichiers)`, '', ...central(list).map(n => fileLine(n, relOf(g, n), true))];
  if (rest.length) lines.push(`+ ${rest.length} autres (${exts(rest)})`);
  return [...lines, '', '## Liens de ce dossier', ...linksOf(g, nodes)].join(NL) + NL;
}

const NOTE = 'Notation : `nom()` = fonction, `← n` = utilisé par n fichiers, « autres » = tests ou fichiers sans déclaration. '
  + 'Les liens sont trouvés par script : ils peuvent en oublier.';

// L'index tient en peu de tokens ; les détails d'un dossier sont dans son propre fichier, lus seulement au besoin.
export function buildSkeleton(entries: Entry[], budget = 60_000): Skeleton {
  const nodes = link(entries);
  const langs = new Map<string, number>();
  for (const n of nodes) if (n.o.lang) langs.set(n.o.lang, (langs.get(n.o.lang) ?? 0) + 1);
  const groups = new Map<string, Node[]>();
  for (const n of nodes) groups.set(groupOf(n.path), [...(groups.get(groupOf(n.path)) ?? []), n]);
  const sorted = [...groups].sort((a, b) => a[0].localeCompare(b[0]));
  const langText = [...langs].sort((a, b) => b[1] - a[1]).map(([l, k]) => `${l} ${k}`).join(', ') || 'aucun reconnu';
  const head = [
    '# Squelette du projet (fait par un script, pas par l\'IA)', '',
    `${nodes.length} fichiers. Langages : ${langText}.`,
    'Chaque dossier a un fichier de détails (tous ses fichiers, déclarations, liens) : ouvre-le seulement si tu en as besoin.',
    NOTE, '', '## Liens entre dossiers (imports)', folderLinks(nodes).join(NL) || '(aucun trouvé)', '', '## Dossiers',
  ].join(NL);
  const parts = new Map(sorted.map(([g, list]) => [slug(g), part(g, list, nodes)]));
  // Fichiers centraux par dossier : de moins en moins tant que l'index dépasse le budget.
  let index = '';
  for (const top of [6, 3, 1, 0]) {
    const body = sorted.map(([g, list]) => {
      const c = central(list).slice(0, top).map(n => fileLine(n, relOf(g, n), false));
      return [`${NL}### ${g} (${list.length} fichiers, ${exts(list)}) → squelette/${slug(g)}`, ...c].join(NL);
    });
    index = `${head}${body.join(NL)}${NL}`;
    if (index.length <= budget) break;
  }
  return { index, parts };
}
