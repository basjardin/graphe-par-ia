// Règles sur les tests : ceux d'un bloc, leur état, le résumé affiché sur le schéma.
import type { Project, TestDef, TestKind } from './format';
import { nodeKey } from './model';

export type TestState = 'pass' | 'fail' | 'error' | 'none';
export interface TestSummary { total: number; pass: number; bad: number; none: number }

export const KIND_LABEL: Record<TestKind, string> = {
  fiabilite: 'Fiabilité', securite: 'Sécurité', accessibilite: 'Accessibilité', performance: 'Performance',
};

export const stateOfTest = (p: Project, id: string): TestState => p.results.results[id]?.state ?? 'none';

// Tests écrits pour ce bloc.
export const testsOf = (p: Project, view: string, id: string): TestDef[] => p.tests.filter(t => t.block === nodeKey(view, id));

// Résumé d'un bloc ; pour un groupe (bloc qui ouvre une vue), on ajoute les tests de tous ses blocs.
export function summaryOf(p: Project, view: string, id: string, seen = new Set<string>()): TestSummary {
  const sum: TestSummary = { total: 0, pass: 0, bad: 0, none: 0 };
  const add = (s: TestSummary): void => { sum.total += s.total; sum.pass += s.pass; sum.bad += s.bad; sum.none += s.none; };
  for (const t of testsOf(p, view, id)) {
    const s = stateOfTest(p, t.id);
    sum.total++;
    if (s === 'pass') sum.pass++; else if (s === 'none') sum.none++; else sum.bad++;
  }
  const child = p.views[view]?.nodes[id]?.child;
  if (child && !seen.has(child)) {
    seen.add(child);
    for (const cid of Object.keys(p.views[child]?.nodes ?? {})) add(summaryOf(p, child, cid, seen));
  }
  return sum;
}

// Tests à lancer : ceux d'un bloc (et de sa vue enfant), ou tous.
export function testsToRun(p: Project, block?: { view: string; id: string }): TestDef[] {
  if (!block) return p.tests;
  const keys = new Set<string>();
  const walk = (view: string, id: string, seen: Set<string>): void => {
    keys.add(nodeKey(view, id));
    const child = p.views[view]?.nodes[id]?.child;
    if (!child || seen.has(child)) return;
    seen.add(child);
    for (const cid of Object.keys(p.views[child]?.nodes ?? {})) walk(child, cid, seen);
  };
  walk(block.view, block.id, new Set());
  return p.tests.filter(t => keys.has(t.block));
}
