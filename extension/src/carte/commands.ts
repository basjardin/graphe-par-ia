// Commandes « Créer le schéma » et « Corriger / refaire le schéma » : Claude Code travaille, le panneau se remplit en direct.
import * as vscode from 'vscode';
import type { ProjectStore } from '../project/store';
import { SchemaPanel } from '../ui/panel';
import { buildMap, type BuildOptions } from './build';
import { findClaude } from './claudeBin';

type Job = Pick<BuildOptions, 'request' | 'redo'>;

export function registerMapCommands(context: vscode.ExtensionContext, store: ProjectStore): vscode.Disposable[] {
  let running = false;

  const run = async (title: string, job: Job): Promise<void> => {
    if (running) { void vscode.window.showInformationMessage('Doc IA : le schéma est déjà en construction.'); return; }
    const bin = findClaude();
    if (!bin) {
      void vscode.window.showErrorMessage('Doc IA : Claude Code introuvable. Installez-le, ou donnez son chemin dans la variable CLAUDE_BIN.');
      return;
    }
    running = true;
    SchemaPanel.show(context, store);
    const ctl = new AbortController();
    try {
      const result = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title, cancellable: true },
        async (progress, token) => {
          token.onCancellationRequested(() => ctl.abort());
          const onStep = (text: string): void => { progress.report({ message: text }); store.setBuilding(text); };
          return buildMap(context.extensionPath, { dir: store.dir, bin, onStep, signal: ctl.signal, ...job });
        },
      );
      store.reload();
      if (result.ok) void vscode.window.showInformationMessage(`Doc IA : ${result.message}`);
      else void vscode.window.showWarningMessage(`Doc IA : ${result.message}`);
    } finally {
      running = false;
      store.setBuilding(null);
    }
  };

  // Schéma existant : on demande quoi corriger ; réponse vide = tout refaire (après confirmation).
  const fix = async (): Promise<void> => {
    if (!store.checked?.project) { await run('Doc IA : création du schéma', {}); return; }
    const request = await vscode.window.showInputBox({
      title: 'Corriger le schéma',
      prompt: 'Qu’est-ce qui ne va pas ? (ex. « sépare la base de données de l’API »). Laissez vide pour tout refaire.',
      ignoreFocusOut: true,
    });
    if (request === undefined) return;
    if (request.trim()) { await run('Doc IA : correction du schéma', { request: request.trim() }); return; }
    const ok = await vscode.window.showWarningMessage('Refaire tout le schéma ? L’ancien est effacé.', { modal: true }, 'Tout refaire');
    if (ok) await run('Doc IA : le schéma est refait', { redo: true });
  };

  return [
    vscode.commands.registerCommand('docia.createMap', () => run('Doc IA : création du schéma', {})),
    vscode.commands.registerCommand('docia.fixMap', fix),
  ];
}
