// Surveille le projet : carte modifiée -> rechargement ; code modifié hors de l'éditeur (agent, script) -> « à relire ».
// Les enregistrements faits à la main dans VS Code ne sont pas marqués : on ne relit pas son propre travail.
import * as vscode from 'vscode';
import type { ProjectStore } from './store';

const SAVE_GRACE_MS = 1500;

export function watchProject(store: ProjectStore): vscode.Disposable {
  const saved = new Map<string, number>();
  let reloadTimer: NodeJS.Timeout | undefined;
  const pending = new Set<string>();
  let touchTimer: NodeJS.Timeout | undefined;

  // Plusieurs écritures de suite : un seul rechargement.
  const reloadSoon = (): void => {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => store.reload(), 150);
  };
  const touchSoon = (rel: string): void => {
    pending.add(rel);
    clearTimeout(touchTimer);
    touchTimer = setTimeout(() => {
      for (const f of pending) store.touched(f, 'modifié hors de l’éditeur (agent ou outil)');
      pending.clear();
    }, 200);
  };

  const onFile = (uri: vscode.Uri): void => {
    const rel = store.rel(uri.fsPath);
    if (!rel) return;
    if (rel.startsWith('.docia/')) { reloadSoon(); return; }
    if (Date.now() - (saved.get(rel) ?? 0) < SAVE_GRACE_MS) return;
    touchSoon(rel);
  };

  const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(store.dir, '**/*'));
  return vscode.Disposable.from(
    watcher,
    watcher.onDidChange(onFile),
    watcher.onDidCreate(onFile),
    watcher.onDidDelete(onFile),
    vscode.workspace.onWillSaveTextDocument(e => {
      const rel = store.rel(e.document.uri.fsPath);
      if (rel) saved.set(rel, Date.now());
    }),
    { dispose: () => { clearTimeout(reloadTimer); clearTimeout(touchTimer); } },
  );
}
