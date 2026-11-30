// Modifications de l'IA dans l'éditeur : lignes surlignées, « Accepter » par morceau ou pour tout le fichier,
// vue avant/après. Un fichier est suivi tant qu'il est dans une note « à relire » (review.json).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as vscode from 'vscode';
import { acceptHunk, diffLines, type Hunk } from '../core/diff';
import { acceptFile } from '../core/review';
import type { Baselines } from '../project/baseline';
import type { ProjectStore } from '../project/store';

export const BEFORE_SCHEME = 'docia-avant';

interface FileDiff { hunks: Hunk[] }

export class ChangeTracker implements vscode.CodeLensProvider, vscode.TextDocumentContentProvider {
  private readonly lensChanged = new vscode.EventEmitter<void>();
  readonly onDidChangeCodeLenses = this.lensChanged.event;
  private readonly cache = new Map<string, FileDiff>();
  private readonly added = vscode.window.createTextEditorDecorationType({
    isWholeLine: true,
    backgroundColor: new vscode.ThemeColor('diffEditor.insertedLineBackground'),
    borderStyle: 'solid', borderWidth: '0 0 0 3px', borderColor: new vscode.ThemeColor('editorGutter.addedBackground'),
    overviewRulerColor: new vscode.ThemeColor('editorOverviewRuler.addedForeground'),
    overviewRulerLane: vscode.OverviewRulerLane.Left,
  });
  private readonly removed = vscode.window.createTextEditorDecorationType({
    isWholeLine: true,
    borderStyle: 'dashed', borderWidth: '1px 0 0 0', borderColor: new vscode.ThemeColor('editorGutter.deletedBackground'),
    overviewRulerColor: new vscode.ThemeColor('editorOverviewRuler.deletedForeground'),
    overviewRulerLane: vscode.OverviewRulerLane.Left,
  });

  constructor(private readonly store: ProjectStore, private readonly base: Baselines) {}

  // Fichiers modifiés par l'IA que l'humain n'a pas encore acceptés.
  private pending(): Set<string> {
    const out = new Set<string>();
    for (const e of Object.values(this.store.checked?.project.review.nodes ?? {})) {
      if (e.state !== 'ok') for (const f of e.files ?? []) out.add(f);
    }
    return out;
  }

  private text(rel: string): string {
    const open = vscode.workspace.textDocuments.find(d => this.store.rel(d.uri.fsPath) === rel);
    if (open) return open.getText();
    try { return readFileSync(join(this.store.dir, rel), 'utf8'); } catch { return ''; }
  }

  // Morceaux à vérifier dans un fichier (null : rien à montrer).
  private async compute(rel: string): Promise<FileDiff | null> {
    if (!this.pending().has(rel)) { this.cache.delete(rel); return null; }
    const hunks = diffLines(await this.base.before(rel), this.text(rel));
    // L'IA est revenue en arrière : plus rien à vérifier.
    if (!hunks.length) { this.cache.delete(rel); this.store.updateReview(r => acceptFile(r, rel)); return null; }
    const d = { hunks };
    this.cache.set(rel, d);
    return d;
  }

  // Redessine les éditeurs visibles et les boutons.
  async refresh(): Promise<void> {
    for (const ed of vscode.window.visibleTextEditors) await this.decorate(ed);
    this.lensChanged.fire();
  }

  async decorate(ed: vscode.TextEditor): Promise<void> {
    const rel = this.store.rel(ed.document.uri.fsPath);
    const d = rel ? await this.compute(rel) : null;
    const last = Math.max(0, ed.document.lineCount - 1);
    const added = (d?.hunks ?? []).filter(h => h.newCount > 0)
      .map(h => new vscode.Range(h.newStart, 0, Math.min(last, h.newStart + h.newCount - 1), 0));
    // Lignes supprimées : trait pointillé au-dessus de l'endroit où elles étaient.
    const removed = (d?.hunks ?? []).filter(h => h.newCount === 0).map(h => ({
      range: new vscode.Range(Math.min(last, h.newStart), 0, Math.min(last, h.newStart), 0),
      hoverMessage: `${h.oldCount} ligne(s) supprimée(s) par l'IA`,
    }));
    ed.setDecorations(this.added, added);
    ed.setDecorations(this.removed, removed);
  }

  async provideCodeLenses(doc: vscode.TextDocument): Promise<vscode.CodeLens[]> {
    const rel = this.store.rel(doc.uri.fsPath);
    const d = rel ? this.cache.get(rel) ?? await this.compute(rel) : null;
    if (!rel || !d) return [];
    const top = new vscode.Range(0, 0, 0, 0);
    const n = d.hunks.length;
    const lenses = [
      new vscode.CodeLens(top, { title: `$(sparkle) ${n} modification(s) de l'IA à vérifier`, command: 'docia.showDiff', arguments: [rel] }),
      new vscode.CodeLens(top, { title: '$(check-all) Tout accepter', command: 'docia.acceptFile', arguments: [rel] }),
      new vscode.CodeLens(top, { title: '$(diff) Avant / après', command: 'docia.showDiff', arguments: [rel] }),
    ];
    for (const h of d.hunks) {
      const line = new vscode.Range(Math.min(h.newStart, doc.lineCount - 1), 0, Math.min(h.newStart, doc.lineCount - 1), 0);
      const what = h.newCount === 0 ? `${h.oldCount} ligne(s) supprimée(s)` : h.oldCount === 0 ? `${h.newCount} ligne(s) ajoutée(s)` : `${h.newCount} ligne(s) modifiée(s)`;
      lenses.push(new vscode.CodeLens(line, { title: `$(check) Accepter (${what})`, command: 'docia.acceptHunk', arguments: [rel, h] }));
    }
    return lenses;
  }

  // Contenu « avant » pour la vue avant/après.
  provideTextDocumentContent(uri: vscode.Uri): Promise<string> { return this.base.before(uri.path.replace(/^\//, '')); }

  async acceptFile(rel: string): Promise<void> {
    this.base.accept(rel, this.text(rel));
    this.cache.delete(rel);
    this.store.updateReview(r => acceptFile(r, rel));
    await this.refresh();
  }

  async acceptHunk(rel: string, h: Hunk): Promise<void> {
    const now = this.text(rel);
    const next = acceptHunk(await this.base.before(rel), now, h);
    this.base.accept(rel, next);
    if (!diffLines(next, now).length) this.store.updateReview(r => acceptFile(r, rel));
    this.cache.delete(rel);
    await this.refresh();
  }

  // « Marquer relu » sur un bloc : ses fichiers deviennent la référence.
  acceptSnapshots(rels: string[]): void {
    for (const rel of rels) { this.base.accept(rel, this.text(rel)); this.cache.delete(rel); }
  }

  async showDiff(rel: string): Promise<void> {
    const name = rel.split('/').pop() ?? rel;
    await vscode.commands.executeCommand('vscode.diff', vscode.Uri.from({ scheme: BEFORE_SCHEME, path: `/${rel}` }),
      vscode.Uri.file(join(this.store.dir, rel)), `${name} : avant ↔ après l'IA`);
  }

  dispose(): void { this.added.dispose(); this.removed.dispose(); this.lensChanged.dispose(); }
}
