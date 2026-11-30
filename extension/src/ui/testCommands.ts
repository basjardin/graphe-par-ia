// Commande « Lancer les tests » : lance les commandes de .docia/tests.json et note vert / rouge sur le schéma.
// Ces commandes sont écrites par une IA : on demande avant de lancer toute commande nouvelle, jamais dans un dossier non fiable.
import * as vscode from 'vscode';
import type { TestDef, TestResult } from '../core/format';
import { testsToRun } from '../core/tests';
import { runTests } from '../project/runTests';
import type { ProjectStore } from '../project/store';

interface BlockRef { view: string; id: string }
type Confirm = (commands: string[]) => Promise<boolean>;
export interface TestApi {
  runTests(block?: BlockRef, confirm?: Confirm): Promise<{ pass: number; bad: number } | null>;
  // Lance des tests précis (pour « Créer des tests ») ; null : refusé ou impossible.
  runDefs(defs: TestDef[], confirm?: Confirm): Promise<Record<string, TestResult> | null>;
}

const APPROVED = 'docia.approvedCommands';
const isBlock = (a: unknown): a is BlockRef => typeof a === 'object' && a !== null && 'view' in a && 'id' in a;

const askUser: Confirm = async commands => {
  const shown = commands.slice(0, 8).map(c => `• ${c}`).join('\n') + (commands.length > 8 ? `\n… et ${commands.length - 8} autre(s)` : '');
  const ok = await vscode.window.showWarningMessage(`Doc IA va lancer ${commands.length} commande(s) écrite(s) par une IA dans .docia/tests.json.`,
    { modal: true, detail: `${shown}\n\nVérifiez-les avant de continuer.` }, 'Lancer');
  return ok === 'Lancer';
};

export function registerTestCommands(context: vscode.ExtensionContext, store: ProjectStore): { subs: vscode.Disposable[]; api: TestApi } {
  let running = false;

  const runDefs: TestApi['runDefs'] = async (defs, confirm = askUser) => {
    if (running) { void vscode.window.showInformationMessage('Doc IA : des tests sont déjà en cours.'); return null; }
    if (!vscode.workspace.isTrusted) {
      void vscode.window.showErrorMessage('Doc IA : dossier non fiable, les tests ne sont pas lancés. Faites-lui confiance d’abord (Gérer la confiance du dossier).');
      return null;
    }
    const approved = context.workspaceState.get<string[]>(APPROVED, []);
    const fresh = [...new Set(defs.map(d => d.run))].filter(c => !approved.includes(c));
    if (fresh.length) {
      if (!await confirm(fresh)) return null;
      await context.workspaceState.update(APPROVED, [...approved, ...fresh]);
    }
    running = true;
    try {
      return await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: 'Doc IA : tests', cancellable: true },
        (progress, token) => {
          const ctl = new AbortController();
          token.onCancellationRequested(() => ctl.abort());
          return runTests(store.dir, defs, {
            signal: ctl.signal,
            onStart: (t, i, n) => progress.report({ message: `${i + 1}/${n} : ${t.title}` }),
            onDone: () => store.reload(),
          });
        });
    } finally { running = false; }
  };

  const run: TestApi['runTests'] = async (block, confirm) => {
    const p = store.checked?.project;
    if (!p) return null;
    const defs = testsToRun(p, block);
    if (!defs.length) { void vscode.window.showInformationMessage('Doc IA : aucun test ici. Demandez à l’IA d’en créer.'); return null; }
    const done = await runDefs(defs, confirm);
    if (!done) return null;
    const all = Object.values(done);
    const pass = all.filter(r => r.state === 'pass').length;
    const bad = all.length - pass;
    void (bad ? vscode.window.showWarningMessage(`Doc IA : ${bad} test(s) en échec sur ${all.length}.`)
      : vscode.window.showInformationMessage(`Doc IA : ${pass} test(s) réussi(s).`));
    return { pass, bad };
  };

  const subs = [vscode.commands.registerCommand('docia.runTests', (b: unknown) => run(isBlock(b) ? b : undefined))];
  return { subs, api: { runTests: run, runDefs } };
}
