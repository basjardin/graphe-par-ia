// Ouvre le code d'un bloc dans l'éditeur : son fichier, à la ligne de sa section s'il en a une.
import * as vscode from 'vscode';
import { sectionLine } from '../core/files';
import { isFolder } from '../core/model';
import type { ProjectStore } from '../project/store';

export async function openCode(store: ProjectStore, view: string, id: string): Promise<void> {
  const n = store.checked?.project.views[view]?.nodes[id];
  if (!n?.path) return;
  const uri = vscode.Uri.joinPath(vscode.Uri.file(store.dir), n.path);
  // Dossier : on le montre dans l'explorateur.
  if (isFolder(n.path)) {
    await vscode.commands.executeCommand('revealInExplorer', uri);
    return;
  }
  try {
    const doc = await vscode.workspace.openTextDocument(uri);
    const line = n.sections?.length ? Math.max(0, sectionLine(doc.getText(), n.sections[0] ?? '')) : 0;
    const pos = new vscode.Position(line, 0);
    await vscode.window.showTextDocument(doc, {
      viewColumn: vscode.ViewColumn.Beside, preserveFocus: false,
      selection: new vscode.Range(pos, pos),
    });
  } catch {
    void vscode.window.showWarningMessage(`Doc IA : fichier introuvable « ${n.path} ».`);
  }
}
