// Panneau « Schéma » : un seul onglet webview, réutilisé s'il est déjà ouvert ; suit le projet en direct.
import { randomBytes } from 'node:crypto';
import * as vscode from 'vscode';
import type { FromWebview, ToWebview } from '../core/messages';
import type { ProjectStore } from '../project/store';
import { openCode } from './openCode';

export class SchemaPanel {
  private static current: SchemaPanel | undefined;
  private readonly subs: vscode.Disposable[] = [];
  private ready = false;
  private pendingReveal: { view: string; id: string } | null = null;

  private constructor(private readonly panel: vscode.WebviewPanel, private readonly store: ProjectStore, root: vscode.Uri) {
    panel.webview.html = page(panel.webview, root);
    const off = store.onChange(() => this.sendSnapshot());
    this.subs.push(
      { dispose: off },
      panel.webview.onDidReceiveMessage((m: FromWebview) => { void this.onMessage(m); }),
      vscode.window.onDidChangeActiveTextEditor(e => this.sendFocus(e)),
    );
    panel.onDidDispose(() => {
      SchemaPanel.current = undefined;
      for (const s of this.subs) s.dispose();
    });
  }

  static show(context: vscode.ExtensionContext, store: ProjectStore, reveal?: { view: string; id: string }): void {
    if (!SchemaPanel.current) {
      const panel = vscode.window.createWebviewPanel('docia.schema', 'Schéma', vscode.ViewColumn.Active, {
        enableScripts: true, retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'dist')],
      });
      SchemaPanel.current = new SchemaPanel(panel, store, context.extensionUri);
    } else {
      SchemaPanel.current.panel.reveal();
    }
    if (reveal) SchemaPanel.current.reveal(reveal);
  }

  private reveal(r: { view: string; id: string }): void {
    if (this.ready) this.post({ type: 'reveal', ...r });
    else this.pendingReveal = r;
  }

  private post(msg: ToWebview): void { void this.panel.webview.postMessage(msg); }

  private sendSnapshot(): void { if (this.ready) this.post({ type: 'snapshot', snapshot: this.store.snapshot() }); }

  // Fichier ouvert dans l'éditeur : ses blocs s'allument sur le schéma.
  private sendFocus(e: vscode.TextEditor | undefined): void {
    if (!e) return; // le schéma lui-même a pris le focus : on garde le dernier fichier
    this.post({ type: 'focus', file: this.store.rel(e.document.uri.fsPath) });
  }

  private async onMessage(m: FromWebview): Promise<void> {
    switch (m.type) {
      case 'ready':
        this.ready = true;
        this.sendSnapshot();
        this.sendFocus(vscode.window.activeTextEditor);
        if (this.pendingReveal) { this.post({ type: 'reveal', ...this.pendingReveal }); this.pendingReveal = null; }
        break;
      case 'open': await openCode(this.store, m.view, m.id); break;
      case 'markRead': await vscode.commands.executeCommand('docia.markRead', { view: m.view, id: m.id }); break;
      case 'ask': await vscode.commands.executeCommand('docia.askAgent', { view: m.view, id: m.id }); break;
      case 'runTests': await vscode.commands.executeCommand('docia.runTests', m.view && m.id ? { view: m.view, id: m.id } : undefined); break;
      case 'createTests': await vscode.commands.executeCommand('docia.createTests', { view: m.view, id: m.id }); break;
      case 'createMap': await vscode.commands.executeCommand('docia.createMap'); break;
      case 'fixMap': await vscode.commands.executeCommand('docia.fixMap'); break;
    }
  }
}

// Page du panneau : script et styles compilés (dist/webview.*), sécurité stricte (nonce).
function page(webview: vscode.Webview, root: vscode.Uri): string {
  const nonce = randomBytes(16).toString('base64');
  const asset = (name: string): vscode.Uri => webview.asWebviewUri(vscode.Uri.joinPath(root, 'dist', name));
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data:; style-src ${webview.cspSource} 'unsafe-inline'; font-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="${asset('webview.css').toString()}">
<title>Schéma</title>
</head>
<body><div id="root"></div><script nonce="${nonce}" src="${asset('webview.js').toString()}"></script></body>
</html>`;
}
