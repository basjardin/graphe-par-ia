// Valide tests.json (écrit par l'IA) et results.json (écrit par l'extension). Pur : aucun accès au disque.
import { describe } from './describe';
import { resultsSchema, testsSchema, type Results, type TestDef, type View } from './format';

export interface TestsChecked { tests: TestDef[]; results: Results; errors: string[]; warnings: string[] }

const ID = /^[A-Za-z0-9._-]+$/;

export function checkTests(rawTests: unknown, rawResults: unknown, views: Record<string, View>): TestsChecked {
  const out: TestsChecked = { tests: [], results: { results: {} }, errors: [], warnings: [] };
  if (rawTests !== undefined) {
    const parsed = testsSchema.safeParse(rawTests);
    if (!parsed.success) out.errors.push(...describe('tests.json', parsed.error));
    else {
      const seen = new Set<string>();
      for (const t of parsed.data.tests) {
        const [view, id = ''] = t.block.split(':');
        const bad = (why: string): void => { out.errors.push(`tests.json : test « ${t.id} » : ${why}`); };
        if (!ID.test(t.id)) bad('« id » ne doit contenir que lettres, chiffres, points, tirets');
        else if (seen.has(t.id)) bad('« id » déjà utilisé par un autre test');
        else if (!t.run.trim()) bad('« run » est vide');
        else if (!(view && id in (views[view]?.nodes ?? {}))) bad(`bloc inconnu « ${t.block} » (écrire vue:bloc)`);
        else { seen.add(t.id); out.tests.push(t); }
      }
    }
  }
  if (rawResults !== undefined) {
    const r = resultsSchema.safeParse(rawResults);
    if (r.success) {
      const known = new Set(out.tests.map(t => t.id));
      out.results = { results: Object.fromEntries(Object.entries(r.data.results).filter(([id]) => known.has(id))) };
    } else out.warnings.push(...describe('results.json', r.error), 'results.json ignoré');
  }
  return out;
}
