// Règles sur les blocs : type, état de relecture (review.json prime), liste « à relire ».
import type { DocNode, Project } from './format';

export type Kind = 'file' | 'folder' | 'part' | 'ext';
export type State = 'ok' | 'warn' | 'bad' | 'ext';
const RANK: Record<State, number> = { ext: -1, ok: 0, warn: 1, bad: 2 };

export const nodeKey = (view: string, id: string): string => `${view}:${id}`;
export const isFolder = (path: string): boolean => path.endsWith('/') || !/\.[^/]+$/.test(path);

export function kindOf(n: DocNode): Kind {
  if (n.state === 'ext') return 'ext';
  if (!n.path || n.sections) return 'part';
  return isFolder(n.path) ? 'folder' : 'file';
}

// État propre d'un bloc : celui de review.json, sinon celui écrit dans la vue.
export function ownState(p: Project, view: string, id: string): State {
  const n = p.views[view]?.nodes[id];
  if (!n || n.state === 'ext') return n ? 'ext' : 'ok';
  return p.review.nodes[nodeKey(view, id)]?.state ?? n.state ?? 'ok';
}

// État affiché : pour un groupe (bloc qui ouvre une vue), le pire entre le sien et ceux de sa vue.
export function stateOf(p: Project, view: string, id: string, seen = new Set<string>()): State {
  let worst = ownState(p, view, id);
  const child = p.views[view]?.nodes[id]?.child;
  if (worst === 'ext' || !child || seen.has(child)) return worst;
  seen.add(child);
  for (const cid of Object.keys(p.views[child]?.nodes ?? {})) {
    const s = stateOf(p, child, cid, seen);
    if (RANK[s] > RANK[worst]) worst = s;
  }
  return worst;
}

// Clés à marquer « relu » : le bloc, et tous les blocs de sa vue enfant.
export function readKeys(p: Project, view: string, id: string, seen = new Set<string>()): string[] {
  const out = [nodeKey(view, id)];
  const child = p.views[view]?.nodes[id]?.child;
  if (!child || seen.has(child)) return out;
  seen.add(child);
  for (const [cid, c] of Object.entries(p.views[child]?.nodes ?? {})) {
    if (c.state !== 'ext') out.push(...readKeys(p, child, cid, seen));
  }
  return out;
}

export interface Todo { view: string; id: string; title: string; state: 'warn' | 'bad'; why: string; files: string[] }

// Blocs à relire dans tout le projet (état propre, pas celui hérité des enfants).
export function todoList(p: Project): Todo[] {
  const out: Todo[] = [];
  for (const [view, v] of Object.entries(p.views)) {
    for (const [id, n] of Object.entries(v.nodes)) {
      const s = ownState(p, view, id);
      if (s !== 'warn' && s !== 'bad') continue;
      const r = p.review.nodes[nodeKey(view, id)];
      out.push({ view, id, title: n.t, state: s, why: r?.why ?? '', files: r?.files ?? [] });
    }
  }
  return out;
}

// Chemin de vues depuis la vue de départ jusqu'à « view » (pour le fil d'Ariane).
export function trailTo(p: Project, view: string): string[] {
  const walk = (at: string, path: string[]): string[] | null => {
    if (at === view) return [...path, at];
    for (const n of Object.values(p.views[at]?.nodes ?? {})) {
      if (n.child && !path.includes(n.child)) {
        const found = walk(n.child, [...path, at]);
        if (found) return found;
      }
    }
    return null;
  };
  return walk(p.root, []) ?? [p.root];
}
