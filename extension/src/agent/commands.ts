// « Demander à l'agent… » sur un bloc : Claude Code s'ouvre dans un terminal avec le contexte du bloc.
// La demande est écrite dans .docia/demande.md (pas de souci de guillemets dans le terminal).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as vscode from 'vscode';
import type { ProjectStore } from '../project/store';
import { findClaude } from '../carte/claudeBin';
import { blockPrompt } from './prompt';

const isBlock = (a: unknown): a is { view: string; id: string } =>
  typeof a === 'object' && a !== null && 'view' in a && 'id' in a;

export function registerAgentCommands(context: vscode.ExtensionContext, store: ProjectStore): vscode.Disposable[] {
  const ask = async (arg: unknown): Promise<void> => {
    const p = store.checked?.project;
    if (!p || !isBlock(arg)) return;
    const title = p.views[arg.view]?.nodes[arg.id]?.t ?? arg.id;
    const request = await vscode.window.showInputBox({
      title: `Demander à l'agent : « ${title} »`,
      prompt: 'Que doit-il faire ? (corriger, ajouter, expliquer…)',
      ignoreFocusOut: true,
    });
    if (!request?.trim()) return;
    const bin = findClaude();
    if (!bin) {
      void vscode.window.showErrorMessage('Doc IA : Claude Code introuvable. Installez-le, ou donnez son chemin dans la variable CLAUDE_BIN.');
      return;
    }
    const text = blockPrompt(context.extensionPath, p, arg.view, arg.id, request.trim());
    if (!text) return;
    writeFileSync(join(store.dir, '.docia', 'demande.md'), text);
    const term = vscode.window.createTerminal({
      name: `Agent · ${title}`, cwd: store.dir, shellPath: bin,
      shellArgs: ['Lis .docia/demande.md et fais ce qui est demandé.'],
      iconPath: new vscode.ThemeIcon('sparkle'),
    });
    term.show();
  };

  return [vscode.commands.registerCommand('docia.askAgent', ask)];
}
