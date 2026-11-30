// Boutons toujours visibles dans la barre d'état : plus besoin de la palette de commandes.
import * as vscode from 'vscode';
import { stateOfTest } from '../core/tests';
import type { ProjectStore } from '../project/store';

export class MapButtons implements vscode.Disposable {
  private readonly main = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  private readonly fix = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 99);
  private readonly tests = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 98);

  constructor(private readonly store: ProjectStore) {
    this.fix.text = '$(tools) Corriger le schéma';
    this.fix.tooltip = 'Demander à l’IA de corriger ou de refaire le schéma';
    this.fix.command = 'docia.fixMap';
    this.refresh();
  }

  // Sans test : « Créer des tests ». Avec des tests : résumé vert / rouge / pas lancé, un clic les lance.
  private refreshTests(): void {
    const p = this.store.checked?.project;
    if (!p || this.store.building) { this.tests.hide(); return; }
    if (!p.tests.length) {
      this.tests.text = '$(beaker) Créer des tests';
      this.tests.tooltip = 'Demander à l’IA d’écrire des tests de fiabilité';
      this.tests.command = 'docia.createTests';
    } else {
      const s = p.tests.map(t => stateOfTest(p, t.id));
      const pass = s.filter(x => x === 'pass').length;
      const none = s.filter(x => x === 'none').length;
      this.tests.text = `$(beaker) Tests ✓${pass} ✗${s.length - pass - none} ○${none}`;
      this.tests.tooltip = 'Lancer les tests';
      this.tests.command = 'docia.runTests';
    }
    this.tests.show();
  }

  refresh(): void {
    const hasMap = !!this.store.checked?.project;
    void vscode.commands.executeCommand('setContext', 'docia.hasMap', hasMap);
    if (this.store.building) {
      this.main.text = '$(sync~spin) Schéma en construction…';
      this.main.tooltip = this.store.building;
      this.main.command = 'docia.openSchema';
      this.fix.hide();
    } else if (hasMap) {
      this.main.text = '$(type-hierarchy) Schéma';
      this.main.tooltip = 'Ouvrir le schéma du projet';
      this.main.command = 'docia.openSchema';
      this.fix.show();
    } else {
      this.main.text = '$(sparkle) Créer le schéma';
      this.main.tooltip = 'Une IA dessine le fonctionnement du projet';
      this.main.command = 'docia.createMap';
      this.fix.hide();
    }
    this.main.show();
    this.refreshTests();
  }

  dispose(): void { this.main.dispose(); this.fix.dispose(); this.tests.dispose(); }
}
