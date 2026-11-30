// Détail d'un bloc : ses tests (vert / rouge / pas lancé), la fin de la sortie d'un test en échec, bouton « Lancer ».
import type { Project } from '../src/core/format';
import { KIND_LABEL, stateOfTest, testsOf } from '../src/core/tests';

const ICON = { pass: ['✓', 't-pass'], fail: ['✗', 't-bad'], error: ['!', 't-bad'], none: ['○', 't-none'] } as const;

interface Props { project: Project; view: string; id: string; onRun: () => void }

export function TestsSection({ project, view, id, onRun }: Props) {
  const tests = testsOf(project, view, id);
  if (!tests.length) return null;
  return (
    <section data-section="tests">
      <h3>Tests</h3>
      {tests.map(t => {
        const state = stateOfTest(project, t.id);
        const [icon, cls] = ICON[state];
        const out = project.results.results[t.id]?.output;
        return (
          <div key={t.id}>
            <div className="test-row"><span className={`t-ico ${cls}`}>{icon}</span><span>{t.title} <span className="kind">{KIND_LABEL[t.kind]}</span></span></div>
            {state !== 'pass' && state !== 'none' && out && <pre className="test-out mono">{out}</pre>}
          </div>
        );
      })}
      <div className="actions"><button type="button" className="secondary" onClick={onRun}>Lancer les tests</button></div>
    </section>
  );
}
