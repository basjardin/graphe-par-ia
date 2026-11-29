// Liste « À relire » dans la barre latérale : un élément par bloc modifié ; clic = le montrer sur le schéma.
import * as vscode from 'vscode';
import { todoList, type Todo } from '../core/model';
import type { ProjectStore } from '../project/store';

export interface BlockRef { view: string; id: string }

export class TodoView implements vscode.TreeDataProvider<Todo> {
  private readonly changed = new vscode.EventEmitter<undefined>();
  readonly onDidChangeTreeData = this.changed.event;

  constructor(private readonly store: ProjectStore) {}

  refresh(): void { this.changed.fire(undefined); }

  getChildren(): Todo[] {
    const p = this.store.checked?.project;
    return p ? todoList(p) : [];
  }

  getTreeItem(t: Todo): vscode.TreeItem {
    const item = new vscode.TreeItem(t.title);
    item.description = t.state === 'bad' ? 'problème' : t.files.join(', ');
    item.tooltip = t.why || undefined;
    item.iconPath = new vscode.ThemeIcon(t.state === 'bad' ? 'error' : 'circle-filled',
      new vscode.ThemeColor(t.state === 'bad' ? 'editorError.foreground' : 'editorWarning.foreground'));
    item.contextValue = 'docia.todo';
    const ref: BlockRef = { view: t.view, id: t.id };
    item.command = { command: 'docia.reveal', title: 'Montrer sur le schéma', arguments: [ref] };
    return item;
  }

  dispose(): void { this.changed.dispose(); }
}
