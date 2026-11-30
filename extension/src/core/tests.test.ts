import { describe, expect, it } from 'vitest';
import type { Project } from './format';
import { checkProject } from './validate';
import { stateOfTest, summaryOf, testsToRun } from './tests';

const view = { title: 'V', nodes: { a: { t: 'A', role: 'r', path: 'a.js', child: 'sub' }, b: { t: 'B', role: 'r', path: 'b.js' } } };
const sub = { title: 'S', nodes: { c: { t: 'C', role: 'r', path: 'c.js' } } };
const test = (id: string, block: string): object => ({ id, block, kind: 'fiabilite', title: id, run: 'npm test' });
const load = (tests: unknown, results?: unknown) => checkProject({ config: {}, views: { root: view, sub }, tests, results });

describe('tests.json', () => {
  it('accepte un test sur un bloc qui existe', () => {
    const c = load({ tests: [test('t1', 'root:b')] });
    expect(c.errors).toEqual([]);
    expect(c.project.tests).toHaveLength(1);
  });
  it('signale bloc inconnu, id en double, id invalide, commande vide', () => {
    const c = load({ tests: [test('t1', 'root:zzz'), test('t2', 'root:b'), test('t2', 'root:b'), test('mauvais id', 'root:b'), { ...test('t3', 'root:b'), run: ' ' }] });
    expect(c.errors).toEqual([
      'tests.json : test « t1 » : bloc inconnu « root:zzz » (écrire vue:bloc)',
      'tests.json : test « t2 » : « id » déjà utilisé par un autre test',
      'tests.json : test « mauvais id » : « id » ne doit contenir que lettres, chiffres, points, tirets',
      'tests.json : test « t3 » : « run » est vide',
    ]);
    expect(c.project.tests.map(t => t.id)).toEqual(['t2']);
  });
  it('fichier mal formé : erreur, la carte reste affichée', () => {
    const c = load({ tests: [{ id: 'x' }] });
    expect(c.errors.length).toBeGreaterThan(0);
    expect(c.project.views.root).toBeDefined();
  });
  it('results.json cassé : simple avertissement ; résultats d’un test inconnu : écartés', () => {
    expect(load({ tests: [] }, { results: 5 }).warnings).toContain('results.json ignoré');
    const ok = { state: 'pass', at: '2026-01-01', ms: 5 };
    expect(Object.keys(load({ tests: [test('t1', 'root:b')] }, { results: { t1: ok, fantome: ok } }).project.results.results)).toEqual(['t1']);
  });
});

describe('résumé et lancement', () => {
  const p = (): Project => load({ tests: [test('t1', 'root:b'), test('t2', 'sub:c'), test('t3', 'sub:c')] },
    { results: { t1: { state: 'pass', at: 'x', ms: 1 }, t2: { state: 'fail', at: 'x', ms: 1 } } }).project;
  it('un groupe compte les tests de sa vue enfant', () => {
    expect(summaryOf(p(), 'root', 'a')).toEqual({ total: 2, pass: 0, bad: 1, none: 1 });
    expect(summaryOf(p(), 'root', 'b')).toEqual({ total: 1, pass: 1, bad: 0, none: 0 });
    expect(stateOfTest(p(), 't3')).toBe('none');
  });
  it('à lancer : un bloc avec sa vue enfant, ou tout', () => {
    expect(testsToRun(p(), { view: 'root', id: 'a' }).map(t => t.id)).toEqual(['t2', 't3']);
    expect(testsToRun(p()).map(t => t.id)).toEqual(['t1', 't2', 't3']);
  });
});
