// « Créer des tests » : Claude écrit les tests et les déclare, l'extension les lance elle-même
// (Claude n'a pas de shell), puis Claude corrige les tests mal écrits. Trois tours au plus.
import { testsToRun } from '../core/tests';
import type { TestDef, TestResult } from '../core/format';
import { runClaude, type RunOptions } from '../carte/run';
import { fill } from '../carte/templates';
import { prepare, type BuildResult } from '../carte/build';
import { checkAll } from '../project/checkAll';
import { readProject } from '../project/read';

const ROUNDS = 3;
const isBug = (t: TestDef): boolean => t.title.startsWith('BUG');

export interface CreateOptions extends RunOptions {
  block?: { view: string; id: string };
  // Lance les tests (avec confirmation de l'humain) ; null : refusé, rien n'a été lancé.
  run: (defs: TestDef[]) => Promise<Record<string, TestResult> | null>;
}

const fixPrompt = (items: string[]): string => `Il reste des problèmes avec les tests :\n${items.map(i => `- ${i}`).join('\n')}\n\n`
  + 'Corrige les tests mal écrits (commande `run` fausse, import manquant, mauvaise attente…). '
  + 'Si un test échoue parce que le code du projet a un vrai défaut, ne touche pas au code : écris `BUG : ` au début de son `title`. '
  + 'Garde le format de `.docia/tests.json`.';

export async function createTests(extPath: string, o: CreateOptions): Promise<BuildResult> {
  prepare(o.dir, extPath);
  const focus = o.block ? `Seulement pour le bloc \`${o.block.view}:${o.block.id}\` (et ses sous-vues).` : 'Pour tout le projet : commence par les blocs les plus importants.';
  let prompt = fill(extPath, 'tests-fiabilite.md', { focus });
  let left: string[] = [];
  for (let round = 1; round <= ROUNDS; round++) {
    o.onStep(round === 1 ? 'L’IA écrit les tests…' : `Tour ${round} : ${left.length} test(s) à corriger`);
    const r = await runClaude(prompt, o);
    if (!r.ok) return { ok: false, message: r.error === 'annulé' ? 'Création des tests annulée.' : `Échec : ${r.error ?? ''}`, left };
    const rep = checkAll(o.dir);
    left = rep.errors.map(e => `ERREUR ${e}`);
    const project = readProject(o.dir)?.project;
    const defs = project && !left.length ? testsToRun(project, o.block) : [];
    if (!left.length && !defs.length) left = ['Aucun test n’est déclaré dans .docia/tests.json'];
    if (left.length) { prompt = fixPrompt(left); continue; }
    o.onStep(`Lancement de ${defs.length} test(s)…`);
    const results = await o.run(defs);
    if (!results) return { ok: false, message: `${defs.length} test(s) écrit(s), pas lancés (refus).`, left: [] };
    // Test cassé = ni réussi ni « BUG » : l'IA doit le corriger.
    const broken = defs.filter(d => results[d.id]?.state !== 'pass' && !isBug(d));
    const bugs = defs.filter(d => results[d.id]?.state !== 'pass' && isBug(d)).length;
    left = broken.map(d => `test « ${d.id} » (${d.title}) : ${results[d.id]?.state ?? 'pas lancé'}\n${results[d.id]?.output ?? ''}`.trim());
    if (!left.length) return { ok: true, message: `${defs.length} test(s) : ${defs.length - bugs} réussi(s), ${bugs} défaut(s) trouvé(s) dans le code.`, left };
    prompt = fixPrompt(left);
  }
  return { ok: false, message: `${left.length} test(s) ne passent pas encore après ${ROUNDS} tours.`, left };
}
