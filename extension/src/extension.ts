// Entrée de l'extension : projet ouvert, surveillance, panneau Schéma, liste « À relire », commandes.
import * as vscode from 'vscode';
import { readKeys } from './core/model';
import { markRead } from './core/review';
import { ProjectStore } from './project/store';
import { watchProject } from './project/watch';
import { ReviewDecorations } from './ui/decorations';
import { openCode } from './ui/openCode';
import { SchemaPanel } from './ui/panel';
import { TodoView, type BlockRef } from './ui/todoView';
import { registerMapCommands } from './carte/commands';
import { registerAgentCommands } from './agent/commands';

export function activate(context: vscode.ExtensionContext): void {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) {
    context.subscriptions.push(vscode.commands.registerCommand('docia.openSchema',
      () => vscode.window.showInformationMessage('Doc IA : ouvrez d’abord le dossier d’un projet.')));
    return;
  }

  const store = new ProjectStore(folder.uri.fsPath);
  const decorations = new ReviewDecorations(store);
  const todo = new TodoView(store);
  const off = store.onChange(() => { decorations.refresh(); todo.refresh(); });
  const isBlock = (a: unknown): a is BlockRef => typeof a === 'object' && a !== null && 'view' in a && 'id' in a;

  context.subscriptions.push(
    { dispose: off }, decorations, todo,
    watchProject(store),
    vscode.window.registerFileDecorationProvider(decorations),
    vscode.window.registerTreeDataProvider('docia.todo', todo),
    vscode.commands.registerCommand('docia.openSchema', () => SchemaPanel.show(context, store)),
    vscode.commands.registerCommand('docia.reveal', (b: unknown) => { if (isBlock(b)) SchemaPanel.show(context, store, b); }),
    vscode.commands.registerCommand('docia.openCode', (b: unknown) => isBlock(b) ? openCode(store, b.view, b.id) : undefined),
    vscode.commands.registerCommand('docia.markRead', (b: unknown) => {
      const p = store.checked?.project;
      if (p && isBlock(b)) store.updateReview(r => markRead(r, readKeys(p, b.view, b.id)));
    }),
    ...registerMapCommands(context, store),
    ...registerAgentCommands(context, store),
  );
}

export function deactivate(): void {}
