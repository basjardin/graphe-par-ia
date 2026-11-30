// Branche le suivi des modifications de l'IA : boutons dans l'éditeur, vue avant/après, commandes d'acceptation.
import * as vscode from 'vscode';
import type { Hunk } from '../core/diff';
import { Baselines } from '../project/baseline';
import type { ProjectStore } from '../project/store';
import { BEFORE_SCHEME, ChangeTracker } from './changes';

const isHunk = (h: unknown): h is Hunk => typeof h === 'object' && h !== null && 'newStart' in h && 'oldStart' in h;

export function registerChangeCommands(context: vscode.ExtensionContext, store: ProjectStore): { tracker: ChangeTracker; subs: vscode.Disposable[] } {
  const storage = (context.storageUri ?? context.globalStorageUri).fsPath;
  const tracker = new ChangeTracker(store, new Baselines(store.dir, `${storage}/acceptes`));
  let timer: NodeJS.Timeout | undefined;
  // Plusieurs frappes ou écritures de suite : un seul recalcul.
  const soon = (): void => { clearTimeout(timer); timer = setTimeout(() => { void tracker.refresh(); }, 250); };
  const off = store.onChange(soon);
  soon();

  const subs: vscode.Disposable[] = [
    tracker,
    { dispose: () => { off(); clearTimeout(timer); } },
    vscode.languages.registerCodeLensProvider({ scheme: 'file' }, tracker),
    vscode.workspace.registerTextDocumentContentProvider(BEFORE_SCHEME, tracker),
    vscode.window.onDidChangeVisibleTextEditors(soon),
    vscode.workspace.onDidChangeTextDocument(e => { if (e.document.uri.scheme === 'file') soon(); }),
    vscode.commands.registerCommand('docia.acceptFile', (rel: unknown) => typeof rel === 'string' ? tracker.acceptFile(rel) : undefined),
    vscode.commands.registerCommand('docia.acceptHunk', (rel: unknown, h: unknown) =>
      typeof rel === 'string' && isHunk(h) ? tracker.acceptHunk(rel, h) : undefined),
    vscode.commands.registerCommand('docia.showDiff', (rel: unknown) => typeof rel === 'string' ? tracker.showDiff(rel) : undefined),
  ];
  return { tracker, subs };
}
