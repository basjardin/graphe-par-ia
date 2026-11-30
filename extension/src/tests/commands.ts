// Commande « Créer des tests (IA) » : Claude Code écrit des tests de fiabilité, l'extension les lance.
import * as vscode from 'vscode';
import { findClaude } from '../carte/claudeBin';
import type { ProjectStore } from '../project/store';
import type { TestApi } from '../ui/testCommands';
import { createTests } from './create';

const isBlock = (a: unknown): a is { view: string; id: string } => typeof a === 'object' && a !== null && 'view' in a && 'id' in a;

export function registerCreateTests(context: vscode.ExtensionContext, store: ProjectStore, api: TestApi): vscode.Disposable[] {
  let running = false;

  const create = async (arg: unknown): Promise<void> => {
    if (!store.checked?.project) { void vscode.window.showInformationMessage('Doc IA : créez d’abord le schéma, les tests s’appuient dessus.'); return; }
    if (running) { void vscode.window.showInformationMessage('Doc IA : des tests sont déjà en cours de création.'); return; }
    const bin = findClaude();
    if (!bin) {
      void vscode.window.showErrorMessage('Doc IA : Claude Code introuvable. Installez-le, ou donnez son chemin dans la variable CLAUDE_BIN.');
      return;
    }
    running = true;
    const ctl = new AbortController();
    try {
      const result = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: 'Doc IA : création des tests', cancellable: true },
        (progress, token) => {
          token.onCancellationRequested(() => ctl.abort());
          return createTests(context.extensionPath, {
            dir: store.dir, bin, signal: ctl.signal, ...(isBlock(arg) ? { block: arg } : {}),
            onStep: text => progress.report({ message: text }),
            run: defs => api.runDefs(defs),
          });
        });
      store.reload();
      void (result.ok ? vscode.window.showInformationMessage(`Doc IA : ${result.message}`) : vscode.window.showWarningMessage(`Doc IA : ${result.message}`));
    } finally { running = false; }
  };

  return [vscode.commands.registerCommand('docia.createTests', create)];
}
