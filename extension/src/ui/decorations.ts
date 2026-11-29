// Pastille dans l'explorateur de fichiers : fichiers modifiés à relire (●) ou avec un problème (!).
import * as vscode from 'vscode';
import type { ProjectStore } from '../project/store';

export class ReviewDecorations implements vscode.FileDecorationProvider {
  private readonly changed = new vscode.EventEmitter<undefined>();
  readonly onDidChangeFileDecorations = this.changed.event;

  constructor(private readonly store: ProjectStore) {}

  refresh(): void { this.changed.fire(undefined); }

  provideFileDecoration(uri: vscode.Uri): vscode.FileDecoration | undefined {
    const rel = this.store.rel(uri.fsPath);
    const entries = Object.values(this.store.checked?.project.review.nodes ?? {});
    if (!rel) return undefined;
    const hits = entries.filter(e => e.state !== 'ok' && (e.files ?? []).includes(rel));
    if (!hits.length) return undefined;
    const bad = hits.some(e => e.state === 'bad');
    return new vscode.FileDecoration(bad ? '!' : '●', bad ? 'Problème signalé (Doc IA)' : 'Modifié, à relire (Doc IA)',
      new vscode.ThemeColor(bad ? 'editorError.foreground' : 'editorWarning.foreground'));
  }

  dispose(): void { this.changed.dispose(); }
}
