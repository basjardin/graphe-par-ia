// Commande « Créer le schéma » : Claude Code construit la carte, le panneau se remplit en direct.
import * as vscode from 'vscode';
import type { ProjectStore } from '../project/store';
import { SchemaPanel } from '../ui/panel';
import { buildMap } from './build';
import { findClaude } from './claudeBin';

export function registerMapCommands(context: vscode.ExtensionContext, store: ProjectStore): vscode.Disposable[] {
  let running = false;

  const create = async (): Promise<void> => {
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
        { location: vscode.ProgressLocation.Notification, title: 'Doc IA : création du schéma', cancellable: true },
        async (progress, token) => {
          token.onCancellationRequested(() => ctl.abort());
          const onStep = (text: string): void => { progress.report({ message: text }); store.setBuilding(text); };
          return buildMap(context.extensionPath, { dir: store.dir, bin, onStep, signal: ctl.signal });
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

  return [vscode.commands.registerCommand('docia.createMap', create)];
}
