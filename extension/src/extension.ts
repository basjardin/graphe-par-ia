// Entrée de l'extension : projet ouvert, surveillance, panneau Schéma, liste « À relire »,
// modifications de l'IA surlignées dans l'éditeur, commandes.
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
import { registerChangeCommands } from './ui/changeCommands';
import { MapButtons } from './ui/statusBar';
import { registerTestCommands, type TestApi } from './ui/testCommands';
import { registerCreateTests } from './tests/commands';

// Renvoie de quoi lancer les tests depuis les tests automatiques de l'extension.
export function activate(context: vscode.ExtensionContext): TestApi | undefined {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) {
    context.subscriptions.push(vscode.commands.registerCommand('docia.openSchema',
      () => vscode.window.showInformationMessage('Doc IA : ouvrez d’abord le dossier d’un projet.')));
    return;
  }

  const store = new ProjectStore(folder.uri.fsPath);
  const decorations = new ReviewDecorations(store);
  const todo = new TodoView(store);
  const buttons = new MapButtons(store);
  const off = store.onChange(() => { decorations.refresh(); todo.refresh(); buttons.refresh(); });
  const isBlock = (a: unknown): a is BlockRef => typeof a === 'object' && a !== null && 'view' in a && 'id' in a;
  const changes = registerChangeCommands(context, store);
  const tests = registerTestCommands(context, store);

  context.subscriptions.push(
    { dispose: off }, decorations, todo, buttons, ...changes.subs, ...tests.subs, ...registerCreateTests(context, store, tests.api),
    watchProject(store),
    vscode.window.registerFileDecorationProvider(decorations),
    vscode.window.registerTreeDataProvider('docia.todo', todo),
    vscode.commands.registerCommand('docia.openSchema', () => SchemaPanel.show(context, store)),
    vscode.commands.registerCommand('docia.reveal', (b: unknown) => { if (isBlock(b)) SchemaPanel.show(context, store, b); }),
    vscode.commands.registerCommand('docia.openCode', (b: unknown) => isBlock(b) ? openCode(store, b.view, b.id) : undefined),
    vscode.commands.registerCommand('docia.markRead', (b: unknown) => {
      const p = store.checked?.project;
      if (!p || !isBlock(b)) return;
      const keys = readKeys(p, b.view, b.id);
      // Bloc relu : ses fichiers modifiés deviennent la version acceptée.
      changes.tracker.acceptSnapshots(keys.flatMap(k => p.review.nodes[k]?.files ?? []));
      store.updateReview(r => markRead(r, keys));
    }),
    ...registerMapCommands(context, store),
    ...registerAgentCommands(context, store),
  );
  return tests.api;
}

export function deactivate(): void {}
